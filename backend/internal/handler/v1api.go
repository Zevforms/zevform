package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"net/http"
	"strconv"
	"time"

	"github.com/Zevform/zevform/backend/internal/config"
	"github.com/Zevform/zevform/backend/internal/email"
	mw "github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/model"
	"github.com/Zevform/zevform/backend/internal/store"
	"github.com/google/uuid"
)

type V1APIHandler struct {
	store    *store.Store
	cfg      *config.Config
	emailSvc *email.Service
}

func NewV1APIHandler(store *store.Store, cfg *config.Config, emailSvc *email.Service) *V1APIHandler {
	return &V1APIHandler{store: store, cfg: cfg, emailSvc: emailSvc}
}

// ── Forms ──

func (h *V1APIHandler) ListForms(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)

	forms, err := h.store.GetFormsByWorkspace(r.Context(), wsID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to list forms")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"forms": forms,
		"total": len(forms),
	})
}

func (h *V1APIHandler) CreateForm(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)

	var req struct {
		Title       string          `json:"title"`
		Description *string         `json:"description"`
		Questions   json.RawMessage `json:"questions"`
		Settings    json.RawMessage `json:"settings"`
		Published   *bool           `json:"is_published"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	if req.Title == "" {
		writeError(w, http.StatusBadRequest, "title is required")
		return
	}

	// Get workspace owner for user_id
	ws, err := h.store.GetWorkspaceByID(r.Context(), wsID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "workspace not found")
		return
	}

	form := &model.Form{
		ID:          uuid.New().String(),
		UserID:      ws.OwnerID,
		WorkspaceID: &wsID,
		Title:       req.Title,
		Description: req.Description,
		Questions:   req.Questions,
		Settings:    req.Settings,
	}

	if form.Questions == nil {
		form.Questions = json.RawMessage(`[]`)
	}
	if form.Settings == nil {
		form.Settings = json.RawMessage(`{}`)
	}
	if req.Published != nil {
		form.IsPublished = *req.Published
	}

	if err := h.store.CreateForm(r.Context(), form); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create form")
		return
	}

	writeJSON(w, http.StatusCreated, form)
}

func (h *V1APIHandler) GetForm(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)
	formID := r.PathValue("formId")

	form, err := h.store.GetFormByID(r.Context(), formID)
	if err != nil {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	if form.WorkspaceID == nil || *form.WorkspaceID != wsID {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	writeJSON(w, http.StatusOK, form)
}

func (h *V1APIHandler) UpdateForm(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)
	formID := r.PathValue("formId")

	form, err := h.store.GetFormByID(r.Context(), formID)
	if err != nil {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	if form.WorkspaceID == nil || *form.WorkspaceID != wsID {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	var req struct {
		Title       *string         `json:"title"`
		Description *string         `json:"description"`
		Questions   json.RawMessage `json:"questions"`
		Settings    json.RawMessage `json:"settings"`
		Published   *bool           `json:"is_published"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	if req.Title != nil {
		form.Title = *req.Title
	}
	if req.Description != nil {
		form.Description = req.Description
	}
	if req.Questions != nil {
		form.Questions = req.Questions
	}
	if req.Settings != nil {
		form.Settings = req.Settings
	}
	if req.Published != nil {
		form.IsPublished = *req.Published
	}

	if err := h.store.UpdateForm(r.Context(), form); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to update form")
		return
	}

	writeJSON(w, http.StatusOK, form)
}

func (h *V1APIHandler) DeleteForm(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)
	formID := r.PathValue("formId")

	form, err := h.store.GetFormByID(r.Context(), formID)
	if err != nil {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}
	if form.WorkspaceID == nil || *form.WorkspaceID != wsID {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	if err := h.store.DeleteForm(r.Context(), formID); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to delete form")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// ── Responses ──

func (h *V1APIHandler) ListResponses(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)
	formID := r.PathValue("formId")

	form, err := h.store.GetFormByID(r.Context(), formID)
	if err != nil || form.WorkspaceID == nil || *form.WorkspaceID != wsID {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	offset, _ := strconv.Atoi(r.URL.Query().Get("offset"))
	if limit <= 0 {
		limit = 50
	}
	if limit > 100 {
		limit = 100
	}

	responses, total, err := h.store.GetResponsesByForm(r.Context(), formID, limit, offset)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to get responses")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"responses": responses,
		"total":     total,
		"limit":     limit,
		"offset":    offset,
	})
}

// ── Submissions ──

func (h *V1APIHandler) CreateSubmission(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)
	formID := r.PathValue("formId")

	form, err := h.store.GetFormByID(r.Context(), formID)
	if err != nil || form.WorkspaceID == nil || *form.WorkspaceID != wsID {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	var req struct {
		Answers  json.RawMessage `json:"answers"`
		Metadata json.RawMessage `json:"metadata"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	resp := &model.Response{
		ID:       uuid.New().String(),
		FormID:   formID,
		Answers:  req.Answers,
		Metadata: req.Metadata,
	}

	if err := h.store.CreateResponse(r.Context(), resp); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create submission")
		return
	}

	// Fire webhooks in background
	go h.fireWebhooks(formID, resp)

	writeJSON(w, http.StatusCreated, resp)
}

func (h *V1APIHandler) fireWebhooks(formID string, resp *model.Response) {
	// Get form settings for webhook URLs
	form, err := h.store.GetFormByID(context.Background(), formID)
	if err != nil {
		return
	}

	var settings map[string]interface{}
	if err := json.Unmarshal(form.Settings, &settings); err != nil {
		return
	}

	webhooksRaw, ok := settings["webhooks"]
	if !ok {
		return
	}

	webhooksJSON, _ := json.Marshal(webhooksRaw)
	var webhooks []struct {
		ID     string `json:"id"`
		URL    string `json:"url"`
		Active bool   `json:"active"`
	}
	if err := json.Unmarshal(webhooksJSON, &webhooks); err != nil {
		return
	}

	payload, _ := json.Marshal(map[string]interface{}{
		"event":      "form.submission",
		"form_id":    formID,
		"form_title": form.Title,
		"response":   resp,
		"timestamp":  time.Now().UTC(),
	})

	for _, wh := range webhooks {
		if !wh.Active || wh.URL == "" {
			continue
		}

		start := time.Now()
		httpResp, err := http.Post(wh.URL, "application/json", bytes.NewReader(payload))
		duration := time.Since(start)

		log := &model.WebhookLog{
			FormID:      formID,
			ResponseID:  resp.ID,
			WebhookID:   wh.ID,
			WebhookURL:  wh.URL,
			EventType:   "form.submission",
			RequestBody: payload,
			DurationMs:  int(duration.Milliseconds()),
		}

		if err != nil {
			log.Status = "failed"
			log.ErrorMessage = err.Error()
		} else {
			body, _ := io.ReadAll(httpResp.Body)
			httpResp.Body.Close()
			log.StatusCode = httpResp.StatusCode
			log.ResponseBody = string(body)
			if httpResp.StatusCode >= 200 && httpResp.StatusCode < 300 {
				log.Status = "success"
			} else {
				log.Status = "failed"
			}
		}

		h.store.CreateWebhookLog(context.Background(), log)
	}
}

// ── Analytics ──

func (h *V1APIHandler) FormAnalytics(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)
	formID := r.PathValue("formId")

	form, err := h.store.GetFormByID(r.Context(), formID)
	if err != nil || form.WorkspaceID == nil || *form.WorkspaceID != wsID {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	days, _ := strconv.Atoi(r.URL.Query().Get("days"))
	if days <= 0 {
		days = 30
	}

	analytics, err := h.store.GetFormAnalytics(r.Context(), formID, days)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to get analytics")
		return
	}

	writeJSON(w, http.StatusOK, analytics)
}

// ── Webhook Logs ──

func (h *V1APIHandler) WebhookLogs(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)
	formID := r.PathValue("formId")

	form, err := h.store.GetFormByID(r.Context(), formID)
	if err != nil || form.WorkspaceID == nil || *form.WorkspaceID != wsID {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	logs, total, err := h.store.GetWebhookLogsByForm(r.Context(), formID, 50, 0)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to get webhook logs")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"logs":  logs,
		"total": total,
	})
}

// ── Workspace ──

func (h *V1APIHandler) GetWorkspace(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)

	ws, err := h.store.GetWorkspaceByID(r.Context(), wsID)
	if err != nil {
		writeError(w, http.StatusNotFound, "workspace not found")
		return
	}

	writeJSON(w, http.StatusOK, ws)
}

func (h *V1APIHandler) UpdateWorkspace(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)

	ws, err := h.store.GetWorkspaceByID(r.Context(), wsID)
	if err != nil {
		writeError(w, http.StatusNotFound, "workspace not found")
		return
	}

	var req struct {
		Name *string `json:"name"`
		Icon *string `json:"icon"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	if req.Name != nil {
		ws.Name = *req.Name
	}
	if req.Icon != nil {
		ws.Icon = *req.Icon
	}

	if err := h.store.UpdateWorkspace(r.Context(), ws); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to update workspace")
		return
	}

	writeJSON(w, http.StatusOK, ws)
}

// ── Members ──

func (h *V1APIHandler) ListMembers(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)

	members, err := h.store.GetWorkspaceMembers(r.Context(), wsID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to list members")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"members": members,
		"total":   len(members),
	})
}

// ── Domains ──

func (h *V1APIHandler) ListDomains(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)

	domains, err := h.store.GetDomainsByWorkspace(r.Context(), wsID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to list domains")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"domains": domains,
		"total":   len(domains),
	})
}

func (h *V1APIHandler) CreateDomain(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)

	var req struct {
		Domain string `json:"domain"`
	}
	if err := readJSON(r, &req); err != nil || req.Domain == "" {
		writeError(w, http.StatusBadRequest, "domain is required")
		return
	}

	domain := &model.WorkspaceDomain{
		ID:                uuid.New().String(),
		WorkspaceID:       wsID,
		Domain:            req.Domain,
		VerificationToken: uuid.New().String(),
		Status:            "pending",
	}

	if err := h.store.CreateDomain(r.Context(), domain); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create domain")
		return
	}

	writeJSON(w, http.StatusCreated, domain)
}

func (h *V1APIHandler) GetDomain(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)
	domainID := r.PathValue("domainId")

	domain, err := h.store.GetDomainByID(r.Context(), domainID)
	if err != nil || domain.WorkspaceID != wsID {
		writeError(w, http.StatusNotFound, "domain not found")
		return
	}

	writeJSON(w, http.StatusOK, domain)
}

func (h *V1APIHandler) DeleteDomain(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)
	domainID := r.PathValue("domainId")

	domain, err := h.store.GetDomainByID(r.Context(), domainID)
	if err != nil || domain.WorkspaceID != wsID {
		writeError(w, http.StatusNotFound, "domain not found")
		return
	}

	if err := h.store.DeleteDomain(r.Context(), domainID); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to delete domain")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// ── Domain URLs ──

func (h *V1APIHandler) ListDomainURLs(w http.ResponseWriter, r *http.Request) {
	wsID := mw.GetAPIKeyWorkspaceID(r)
	domainID := r.PathValue("domainId")

	domain, err := h.store.GetDomainByID(r.Context(), domainID)
	if err != nil || domain.WorkspaceID != wsID {
		writeError(w, http.StatusNotFound, "domain not found")
		return
	}

	urls, err := h.store.GetDomainURLsByDomain(r.Context(), domainID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to list URLs")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"urls":  urls,
		"total": len(urls),
	})
}
