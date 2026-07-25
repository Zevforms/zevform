package handler

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"

	"github.com/Zevform/zevform/backend/internal/config"
	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/store"
)

type BillingHandler struct {
	store *store.Store
	cfg   *config.Config
}

func NewBillingHandler(store *store.Store, cfg *config.Config) *BillingHandler {
	return &BillingHandler{store: store, cfg: cfg}
}

func (h *BillingHandler) dodoBaseURL() string {
	if h.cfg.Dodo.Environment == "live_mode" {
		return "https://live.dodopayments.com"
	}
	return "https://test.dodopayments.com"
}

func (h *BillingHandler) dodoProductID(plan, cycle string) string {
	if plan == "pro" {
		if cycle == "monthly" {
			return h.cfg.Dodo.ProductProMonthly
		}
		if cycle == "yearly" {
			return h.cfg.Dodo.ProductProYearly
		}
	}
	return ""
}

// GetSubscription returns subscription info for a workspace
func (h *BillingHandler) GetSubscription(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.URL.Query().Get("workspace_id")
	if workspaceID == "" {
		writeError(w, http.StatusBadRequest, "workspace_id is required")
		return
	}

	if _, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID); err != nil {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	sub, err := h.store.GetSubscriptionByWorkspace(r.Context(), workspaceID)
	if err != nil {
		writeJSON(w, http.StatusOK, map[string]interface{}{
			"subscription":      nil,
			"needsSubscription": true,
		})
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"subscription": map[string]interface{}{
			"id":                   sub.ID,
			"plan":                 sub.Plan,
			"status":               sub.Status,
			"billing_cycle":        sub.BillingCycle,
			"current_period_start": sub.CurrentPeriodStart,
			"current_period_end":   sub.CurrentPeriodEnd,
			"cancelled_at":         sub.CancelledAt,
			"has_customer":         sub.DodoCustomerID != "",
		},
		"needsSubscription": false,
	})
}

// Checkout creates a Dodo Payments checkout session
func (h *BillingHandler) Checkout(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		Plan         string `json:"plan"`
		BillingCycle string `json:"billingCycle"`
		WorkspaceID  string `json:"workspaceId"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	if req.Plan != "pro" {
		writeError(w, http.StatusBadRequest, "invalid plan")
		return
	}
	if req.BillingCycle != "monthly" && req.BillingCycle != "yearly" {
		writeError(w, http.StatusBadRequest, "invalid billing cycle")
		return
	}
	if req.WorkspaceID == "" {
		writeError(w, http.StatusBadRequest, "workspaceId is required")
		return
	}

	if h.cfg.Dodo.APIKey == "" {
		writeError(w, http.StatusNotImplemented, "payment provider not configured")
		return
	}

	productID := h.dodoProductID(req.Plan, req.BillingCycle)
	if productID == "" {
		writeError(w, http.StatusNotImplemented, "product not configured")
		return
	}

	user, err := h.store.GetUserByID(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to get user")
		return
	}

	returnURL := fmt.Sprintf("%s/billing?checkout=success", h.cfg.AppURL)

	body := fmt.Sprintf(`{
		"product_id": "%s",
		"quantity": 1,
		"billing": {"city": "", "country": "US", "state": "", "street": "", "zipcode": ""},
		"customer": {"email": "%s", "name": "%s"},
		"payment_link": true,
		"return_url": "%s",
		"allowed_payment_method_types": ["credit", "debit", "upi_collect", "upi_intent", "apple_pay", "google_pay", "paypal", "bancontact_card", "ideal", "eps", "giropay", "sofort", "sepa", "klarna", "amazon_pay", "cashapp", "pix", "boleto", "affirm"],
		"metadata": {"workspace_id": "%s", "user_id": "%s", "plan": "%s", "billing_cycle": "%s"}
	}`, productID, user.Email, user.FullName, returnURL, req.WorkspaceID, claims.UserID, req.Plan, req.BillingCycle)

	resp, err := h.dodoRequest("POST", "/subscriptions", body)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create checkout")
		return
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 400 {
		fmt.Printf("[billing] Dodo subscriptions error (status %d): %s\n", resp.StatusCode, string(respBody))
		writeError(w, http.StatusInternalServerError, fmt.Sprintf("payment provider error: %s", string(respBody)))
		return
	}

	var dodoResp map[string]interface{}
	if err := json.Unmarshal(respBody, &dodoResp); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to parse payment response")
		return
	}

	paymentLink, _ := dodoResp["payment_link"].(string)
	if paymentLink == "" {
		fmt.Printf("[billing] Dodo response missing payment_link: %s\n", string(respBody))
		writeError(w, http.StatusInternalServerError, "no payment link returned")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"url": paymentLink,
	})
}

// Cancel cancels a subscription
func (h *BillingHandler) Cancel(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		WorkspaceID string `json:"workspaceId"`
	}
	if err := readJSON(r, &req); err != nil || req.WorkspaceID == "" {
		writeError(w, http.StatusBadRequest, "workspaceId is required")
		return
	}

	if h.cfg.Dodo.APIKey == "" {
		writeError(w, http.StatusNotImplemented, "payment provider not configured")
		return
	}

	_ = claims // auth already validated

	sub, err := h.store.GetSubscriptionByWorkspace(r.Context(), req.WorkspaceID)
	if err != nil || sub == nil {
		writeError(w, http.StatusNotFound, "no subscription found")
		return
	}
	if sub.DodoSubscriptionID == "" {
		writeError(w, http.StatusBadRequest, "no active paid subscription")
		return
	}
	if sub.Status == "cancelled" {
		writeError(w, http.StatusBadRequest, "subscription already cancelled")
		return
	}

	resp, err := h.dodoRequest("PATCH", "/subscriptions/"+sub.DodoSubscriptionID, `{"status":"cancelled"}`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to cancel subscription")
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		writeError(w, http.StatusInternalServerError, "failed to cancel subscription")
		return
	}

	sub.Status = "cancelled"
	h.store.UpdateSubscription(r.Context(), sub)

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Portal creates a customer portal session
func (h *BillingHandler) Portal(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		WorkspaceID string `json:"workspaceId"`
	}
	if err := readJSON(r, &req); err != nil || req.WorkspaceID == "" {
		writeError(w, http.StatusBadRequest, "workspaceId is required")
		return
	}

	if h.cfg.Dodo.APIKey == "" {
		writeError(w, http.StatusNotImplemented, "payment provider not configured")
		return
	}

	_ = claims

	sub, err := h.store.GetSubscriptionByWorkspace(r.Context(), req.WorkspaceID)
	if err != nil || sub == nil {
		writeError(w, http.StatusNotFound, "no subscription found")
		return
	}
	if sub.DodoCustomerID == "" {
		writeError(w, http.StatusNotFound, "no billing information found")
		return
	}

	returnURL := fmt.Sprintf("%s/billing", h.cfg.AppURL)
	body := fmt.Sprintf(`{"return_url": "%s"}`, returnURL)

	resp, err := h.dodoRequest("POST", "/customers/"+sub.DodoCustomerID+"/customer-portal/session", body)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create portal session")
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		writeError(w, http.StatusInternalServerError, "failed to create portal session")
		return
	}

	respBody, _ := io.ReadAll(resp.Body)
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	w.Write(respBody)
}

func (h *BillingHandler) dodoRequest(method, path, body string) (*http.Response, error) {
	var bodyReader io.Reader
	if body != "" {
		bodyReader = strings.NewReader(body)
	}
	req, err := http.NewRequest(method, h.dodoBaseURL()+path, bodyReader)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+h.cfg.Dodo.APIKey)
	req.Header.Set("Content-Type", "application/json")
	return http.DefaultClient.Do(req)
}
