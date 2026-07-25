package handler

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/Zevform/zevform/backend/internal/config"
	"github.com/Zevform/zevform/backend/internal/model"
	"github.com/Zevform/zevform/backend/internal/store"
)

type WebhookHandler struct {
	store *store.Store
	cfg   *config.Config
}

func NewWebhookHandler(store *store.Store, cfg *config.Config) *WebhookHandler {
	return &WebhookHandler{store: store, cfg: cfg}
}

// DodoPayments handles Dodo Payments webhook events (Svix format)
func (h *WebhookHandler) DodoPayments(w http.ResponseWriter, r *http.Request) {
	body, err := io.ReadAll(r.Body)
	if err != nil {
		writeError(w, http.StatusBadRequest, "failed to read body")
		return
	}

	// Verify signature
	msgID := r.Header.Get("webhook-id")
	signature := r.Header.Get("webhook-signature")
	timestamp := r.Header.Get("webhook-timestamp")

	if !h.verifyWebhookSignature(string(body), msgID, signature, timestamp) {
		writeError(w, http.StatusUnauthorized, "invalid signature")
		return
	}

	var payload struct {
		Type string                 `json:"type"`
		Data map[string]interface{} `json:"data"`
	}
	if err := json.Unmarshal(body, &payload); err != nil {
		writeError(w, http.StatusBadRequest, "invalid payload")
		return
	}

	log.Printf("webhook event: %s", payload.Type)

	switch payload.Type {
	case "subscription.active":
		h.handleSubscriptionActive(r, payload.Data)
	case "subscription.renewed":
		h.handleSubscriptionRenewed(r, payload.Data)
	case "subscription.on_hold":
		h.handleSubscriptionOnHold(r, payload.Data)
	case "subscription.failed":
		h.handleSubscriptionFailed(r, payload.Data)
	case "subscription.cancelled":
		h.handleSubscriptionCancelled(r, payload.Data)
	case "payment.succeeded":
		h.handlePaymentSucceeded(r, payload.Data)
	case "payment.failed":
		h.handlePaymentFailed(r, payload.Data)
	case "refund.succeeded":
		h.handleRefundSucceeded(r, payload.Data)
	}

	writeJSON(w, http.StatusOK, map[string]bool{"received": true})
}

func (h *WebhookHandler) verifyWebhookSignature(payload, msgID, signature, timestamp string) bool {
	secret := h.cfg.Dodo.WebhookSecret
	if secret == "" {
		return false
	}

	secretBytes, err := base64.StdEncoding.DecodeString(strings.TrimPrefix(secret, "whsec_"))
	if err != nil {
		return false
	}

	signedContent := fmt.Sprintf("%s.%s.%s", msgID, timestamp, payload)
	mac := hmac.New(sha256.New, secretBytes)
	mac.Write([]byte(signedContent))
	expected := base64.StdEncoding.EncodeToString(mac.Sum(nil))

	for _, sig := range strings.Split(signature, " ") {
		sigValue := strings.TrimPrefix(sig, "v1,")
		if hmac.Equal([]byte(sigValue), []byte(expected)) {
			return true
		}
	}
	return false
}

func (h *WebhookHandler) getMetadata(data map[string]interface{}) map[string]string {
	result := map[string]string{}
	if meta, ok := data["metadata"].(map[string]interface{}); ok {
		for k, v := range meta {
			if s, ok := v.(string); ok {
				result[k] = s
			}
		}
	}
	return result
}

func (h *WebhookHandler) handleSubscriptionActive(r *http.Request, data map[string]interface{}) {
	meta := h.getMetadata(data)
	workspaceID := meta["workspace_id"]
	if workspaceID == "" {
		return
	}

	subID, _ := data["subscription_id"].(string)
	if subID == "" {
		subID, _ = data["id"].(string)
	}

	customerID := ""
	if customer, ok := data["customer"].(map[string]interface{}); ok {
		customerID, _ = customer["customer_id"].(string)
	}

	plan := meta["plan"]
	if plan == "" {
		plan = "pro"
	}
	cycle := meta["billing_cycle"]

	sub := &model.Subscription{
		WorkspaceID:        workspaceID,
		DodoCustomerID:     customerID,
		DodoSubscriptionID: subID,
		Plan:               plan,
		BillingCycle:       cycle,
		Status:             "active",
	}

	if start, ok := data["current_period_start"].(string); ok {
		t, _ := time.Parse(time.RFC3339, start)
		sub.CurrentPeriodStart = &t
	}
	if end, ok := data["current_period_end"].(string); ok {
		t, _ := time.Parse(time.RFC3339, end)
		sub.CurrentPeriodEnd = &t
	}

	existing, _ := h.store.GetSubscriptionByWorkspace(r.Context(), workspaceID)
	if existing != nil {
		sub.ID = existing.ID
		h.store.UpdateSubscription(r.Context(), sub)
	} else {
		h.store.CreateSubscription(r.Context(), sub)
	}
}

func (h *WebhookHandler) handleSubscriptionRenewed(r *http.Request, data map[string]interface{}) {
	subID, _ := data["subscription_id"].(string)
	if subID == "" {
		subID, _ = data["id"].(string)
	}

	sub, err := h.store.GetSubscriptionByDodoID(r.Context(), subID)
	if err != nil {
		return
	}

	sub.Status = "active"
	if start, ok := data["current_period_start"].(string); ok {
		t, _ := time.Parse(time.RFC3339, start)
		sub.CurrentPeriodStart = &t
	}
	if end, ok := data["current_period_end"].(string); ok {
		t, _ := time.Parse(time.RFC3339, end)
		sub.CurrentPeriodEnd = &t
	}

	h.store.UpdateSubscription(r.Context(), sub)
}

func (h *WebhookHandler) handleSubscriptionOnHold(r *http.Request, data map[string]interface{}) {
	subID, _ := data["subscription_id"].(string)
	if subID == "" {
		subID, _ = data["id"].(string)
	}
	sub, err := h.store.GetSubscriptionByDodoID(r.Context(), subID)
	if err != nil {
		return
	}
	sub.Status = "on_hold"
	h.store.UpdateSubscription(r.Context(), sub)
}

func (h *WebhookHandler) handleSubscriptionFailed(r *http.Request, data map[string]interface{}) {
	subID, _ := data["subscription_id"].(string)
	if subID == "" {
		subID, _ = data["id"].(string)
	}
	sub, err := h.store.GetSubscriptionByDodoID(r.Context(), subID)
	if err != nil {
		return
	}
	sub.Status = "failed"
	h.store.UpdateSubscription(r.Context(), sub)
}

func (h *WebhookHandler) handleSubscriptionCancelled(r *http.Request, data map[string]interface{}) {
	subID, _ := data["subscription_id"].(string)
	if subID == "" {
		subID, _ = data["id"].(string)
	}
	sub, err := h.store.GetSubscriptionByDodoID(r.Context(), subID)
	if err != nil {
		return
	}
	sub.Status = "cancelled"
	now := time.Now()
	sub.CancelledAt = &now
	h.store.UpdateSubscription(r.Context(), sub)
}

func (h *WebhookHandler) handlePaymentSucceeded(r *http.Request, data map[string]interface{}) {
	meta := h.getMetadata(data)
	workspaceID := meta["workspace_id"]
	if workspaceID == "" {
		return
	}

	amount := 0
	if a, ok := data["amount"].(float64); ok {
		amount = int(a)
	}
	currency, _ := data["currency"].(string)
	if currency == "" {
		currency = "USD"
	}
	paymentID, _ := data["payment_id"].(string)

	payment := &model.PaymentHistory{
		WorkspaceID:   workspaceID,
		DodoPaymentID: paymentID,
		Amount:        amount,
		Currency:      currency,
		Status:        "succeeded",
	}

	h.store.CreatePayment(r.Context(), payment)
}

func (h *WebhookHandler) handlePaymentFailed(r *http.Request, data map[string]interface{}) {
	meta := h.getMetadata(data)
	workspaceID := meta["workspace_id"]
	if workspaceID == "" {
		return
	}

	amount := 0
	if a, ok := data["amount"].(float64); ok {
		amount = int(a)
	}

	payment := &model.PaymentHistory{
		WorkspaceID: workspaceID,
		Amount:      amount,
		Currency:    "USD",
		Status:      "failed",
	}

	h.store.CreatePayment(r.Context(), payment)
}

func (h *WebhookHandler) handleRefundSucceeded(r *http.Request, data map[string]interface{}) {
	meta := h.getMetadata(data)
	workspaceID := meta["workspace_id"]
	if workspaceID == "" {
		return
	}

	amount := 0
	if a, ok := data["amount"].(float64); ok {
		amount = int(a)
	}

	payment := &model.PaymentHistory{
		WorkspaceID: workspaceID,
		Amount:      amount,
		Currency:    "USD",
		Status:      "refunded",
	}

	h.store.CreatePayment(r.Context(), payment)
}
