package handler

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"strings"
	"time"

	"github.com/Zevform/zevform/backend/internal/config"
	"github.com/Zevform/zevform/backend/internal/email"
	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/model"
	"github.com/Zevform/zevform/backend/internal/store"
)

// ssrfSafeClient blocks requests that resolve to private, loopback, or
// link-local addresses so user-supplied webhook URLs cannot reach internal
// services (e.g. cloud metadata endpoints).
var ssrfSafeClient = &http.Client{
	Timeout: 10 * time.Second,
	Transport: &http.Transport{
		DialContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
			host, port, err := net.SplitHostPort(addr)
			if err != nil {
				return nil, err
			}
			ips, err := net.DefaultResolver.LookupIP(ctx, "ip", host)
			if err != nil {
				return nil, err
			}
			for _, ip := range ips {
				if ip.IsLoopback() || ip.IsPrivate() || ip.IsLinkLocalUnicast() ||
					ip.IsLinkLocalMulticast() || ip.IsUnspecified() {
					return nil, fmt.Errorf("webhook URL resolves to a disallowed address")
				}
			}
			d := net.Dialer{Timeout: 10 * time.Second}
			return d.DialContext(ctx, network, net.JoinHostPort(ips[0].String(), port))
		},
	},
}

type MiscHandler struct {
	store    *store.Store
	cfg      *config.Config
	emailSvc *email.Service
}

func NewMiscHandler(store *store.Store, cfg *config.Config, emailSvc *email.Service) *MiscHandler {
	return &MiscHandler{store: store, cfg: cfg, emailSvc: emailSvc}
}

// ── Contact ──

func (h *MiscHandler) Contact(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Name    string `json:"name"`
		Email   string `json:"email"`
		Subject string `json:"subject"`
		Message string `json:"message"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	if req.Name == "" || req.Email == "" || req.Message == "" {
		writeError(w, http.StatusBadRequest, "name, email, and message are required")
		return
	}

	if req.Subject == "" {
		req.Subject = "Contact Form Submission"
	}

	err := h.emailSvc.Send(email.Message{
		To:      []string{h.cfg.ContactEmail},
		Subject: fmt.Sprintf("[Zevform Contact] %s", req.Subject),
		HTML:    email.ContactFormNotification(req.Name, req.Email, req.Subject, req.Message),
		ReplyTo: req.Email,
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to send message")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// ── Waitlist ──

func (h *MiscHandler) WaitlistCount(w http.ResponseWriter, r *http.Request) {
	count, err := h.store.GetWaitlistCount(r.Context())
	if err != nil {
		count = 0
	}
	writeJSON(w, http.StatusOK, map[string]int{"count": count})
}

func (h *MiscHandler) WaitlistJoin(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email string `json:"email"`
		Name  string `json:"name"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	if req.Email == "" {
		writeError(w, http.StatusBadRequest, "email is required")
		return
	}

	req.Email = strings.ToLower(strings.TrimSpace(req.Email))

	// Check if already on waitlist
	exists, _ := h.store.WaitlistEmailExists(r.Context(), req.Email)
	if exists {
		writeJSON(w, http.StatusOK, map[string]interface{}{
			"success":       true,
			"alreadyJoined": true,
		})
		return
	}

	entry := &model.WaitlistEntry{
		Email: req.Email,
		Name:  req.Name,
	}
	if err := h.store.CreateWaitlistEntry(r.Context(), entry); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to join waitlist")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"success": true,
	})
}

// ── Credits ──

func (h *MiscHandler) CreditsPurchase(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		Pack        string `json:"pack"` // pack_50, pack_200, pack_500, pack_1000
		WorkspaceID string `json:"workspaceId"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	if req.Pack == "" || req.WorkspaceID == "" {
		writeError(w, http.StatusBadRequest, "pack and workspaceId are required")
		return
	}

	// Map pack to product ID
	var productID string
	switch req.Pack {
	case "pack_50":
		productID = h.cfg.Credits.Pack50
	case "pack_200":
		productID = h.cfg.Credits.Pack200
	case "pack_500":
		productID = h.cfg.Credits.Pack500
	case "pack_1000":
		productID = h.cfg.Credits.Pack1000
	default:
		writeError(w, http.StatusBadRequest, "invalid pack")
		return
	}

	if productID == "" {
		writeError(w, http.StatusNotImplemented, "credit pack not configured")
		return
	}

	user, err := h.store.GetUserByID(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to get user")
		return
	}

	returnURL := fmt.Sprintf("%s/billing?credits=success", h.cfg.AppURL)
	body := fmt.Sprintf(`{
		"product_cart": [{"product_id": "%s", "quantity": 1}],
		"billing": {"city": "", "country": "US", "state": "", "street": "", "zipcode": ""},
		"customer": {"email": "%s", "name": "%s"},
		"payment_link": true,
		"return_url": "%s",
		"allowed_payment_method_types": ["credit", "debit", "upi_collect", "upi_intent", "apple_pay", "google_pay", "paypal", "bancontact_card", "ideal", "eps", "giropay", "sofort", "sepa", "klarna", "amazon_pay", "cashapp", "pix", "boleto", "affirm"],
		"metadata": {"workspace_id": "%s", "user_id": "%s", "type": "credits", "pack": "%s"}
	}`, productID, user.Email, user.FullName, returnURL, req.WorkspaceID, claims.UserID, req.Pack)

	dodoURL := "https://live.dodopayments.com"
	if h.cfg.Dodo.Environment != "live_mode" {
		dodoURL = "https://test.dodopayments.com"
	}

	httpReq, _ := http.NewRequest("POST", dodoURL+"/payments", strings.NewReader(body))
	httpReq.Header.Set("Authorization", "Bearer "+h.cfg.Dodo.APIKey)
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := http.DefaultClient.Do(httpReq)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create checkout")
		return
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 400 {
		fmt.Printf("[credits] Dodo payments error (status %d): %s\n", resp.StatusCode, string(respBody))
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
		fmt.Printf("[credits] Dodo response missing payment_link: %s\n", string(respBody))
		writeError(w, http.StatusInternalServerError, "no payment link returned")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"url": paymentLink,
	})
}

func (h *MiscHandler) CreditsHistory(w http.ResponseWriter, r *http.Request) {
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

	purchases, total, err := h.store.GetCreditPurchasesByWorkspace(r.Context(), workspaceID, 50, 0)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to get credit history")
		return
	}

	totalCredits, _ := h.store.GetTotalCreditsByWorkspace(r.Context(), workspaceID)

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"purchases":    purchases,
		"total":        total,
		"totalCredits": totalCredits,
	})
}

// ── Notifications ──

func (h *MiscHandler) GetNotificationPreferences(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	prefs, err := h.store.GetNotificationPreference(r.Context(), claims.UserID)
	if err != nil {
		// Return defaults
		writeJSON(w, http.StatusOK, map[string]interface{}{
			"email_new_response":    true,
			"email_weekly_digest":   true,
			"email_product_updates": true,
			"email_marketing":       false,
		})
		return
	}

	writeJSON(w, http.StatusOK, prefs)
}

func (h *MiscHandler) UpdateNotificationPreferences(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		EmailNewResponse    *bool `json:"email_new_response"`
		EmailWeeklyDigest   *bool `json:"email_weekly_digest"`
		EmailProductUpdates *bool `json:"email_product_updates"`
		EmailMarketing      *bool `json:"email_marketing"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	// Get existing or create defaults
	prefs, _ := h.store.GetNotificationPreference(r.Context(), claims.UserID)
	if prefs == nil {
		prefs = &model.NotificationPreference{
			UserID:              claims.UserID,
			EmailNewResponse:    true,
			EmailWeeklyDigest:   true,
			EmailProductUpdates: true,
			EmailMarketing:      false,
		}
	}

	if req.EmailNewResponse != nil {
		prefs.EmailNewResponse = *req.EmailNewResponse
	}
	if req.EmailWeeklyDigest != nil {
		prefs.EmailWeeklyDigest = *req.EmailWeeklyDigest
	}
	if req.EmailProductUpdates != nil {
		prefs.EmailProductUpdates = *req.EmailProductUpdates
	}
	if req.EmailMarketing != nil {
		prefs.EmailMarketing = *req.EmailMarketing
	}

	if err := h.store.UpsertNotificationPreference(r.Context(), prefs); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to update preferences")
		return
	}

	writeJSON(w, http.StatusOK, prefs)
}

// ── Webhook Test ──

func (h *MiscHandler) WebhookTest(w http.ResponseWriter, r *http.Request) {
	_ = middleware.GetUserClaims(r)

	var req struct {
		Webhook struct {
			URL     string            `json:"url"`
			Headers map[string]string `json:"headers"`
		} `json:"webhook"`
		FormID    string `json:"formId"`
		FormTitle string `json:"formTitle"`
	}
	if err := readJSON(r, &req); err != nil || req.Webhook.URL == "" {
		writeError(w, http.StatusBadRequest, "webhook URL is required")
		return
	}

	if !strings.HasPrefix(req.Webhook.URL, "https://") && !strings.HasPrefix(req.Webhook.URL, "http://") {
		writeError(w, http.StatusBadRequest, "invalid webhook URL")
		return
	}

	payloadBytes, _ := json.Marshal(map[string]interface{}{
		"event":      "test",
		"form_id":    req.FormID,
		"form_title": req.FormTitle,
		"test":       true,
		"message":    "This is a test webhook from Zevform",
	})

	httpReq, err := http.NewRequest("POST", req.Webhook.URL, strings.NewReader(string(payloadBytes)))
	if err != nil {
		writeJSON(w, http.StatusOK, map[string]interface{}{"success": false, "error": "invalid URL"})
		return
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("User-Agent", "Zevform-Webhook/1.0")
	for k, v := range req.Webhook.Headers {
		httpReq.Header.Set(k, v)
	}

	resp, err := ssrfSafeClient.Do(httpReq)
	if err != nil {
		writeJSON(w, http.StatusOK, map[string]interface{}{"success": false, "error": err.Error()})
		return
	}
	defer resp.Body.Close()
	io.ReadAll(resp.Body)

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"success":    resp.StatusCode >= 200 && resp.StatusCode < 300,
		"statusCode": resp.StatusCode,
	})
}
