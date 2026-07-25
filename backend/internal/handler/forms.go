package handler

import (
	cryptorand "crypto/rand"
	"encoding/json"
	"fmt"
	"math/big"
	"net/http"
	"strconv"

	"github.com/Zevform/zevform/backend/internal/config"
	"github.com/Zevform/zevform/backend/internal/email"
	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/model"
	"github.com/Zevform/zevform/backend/internal/store"
	"github.com/google/uuid"
)

const slugAlphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz"

func generateSlug(length int) string {
	b := make([]byte, length)
	for i := range b {
		n, _ := cryptorand.Int(cryptorand.Reader, big.NewInt(int64(len(slugAlphabet))))
		b[i] = slugAlphabet[n.Int64()]
	}
	return string(b)
}

type FormHandler struct {
	store    *store.Store
	cfg      *config.Config
	emailSvc *email.Service
}

func NewFormHandler(store *store.Store, cfg *config.Config, emailSvc *email.Service) *FormHandler {
	return &FormHandler{store: store, cfg: cfg, emailSvc: emailSvc}
}

func (h *FormHandler) List(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	wsID := r.URL.Query().Get("workspace_id")
	if wsID == "" {
		writeError(w, http.StatusBadRequest, "workspace_id is required")
		return
	}

	// Verify membership
	_, err := h.store.GetMemberRole(r.Context(), wsID, claims.UserID)
	if err != nil {
		writeError(w, http.StatusForbidden, "not a member of this workspace")
		return
	}

	forms, err := h.store.GetFormsByWorkspace(r.Context(), wsID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to list forms")
		return
	}
	if forms == nil {
		forms = []model.Form{}
	}

	// Build response with response counts
	type formWithCount struct {
		model.Form
		ResponseCount int `json:"response_count"`
	}
	result := make([]formWithCount, len(forms))
	for i, f := range forms {
		count, _ := h.store.GetResponseCount(r.Context(), f.ID)
		result[i] = formWithCount{Form: f, ResponseCount: count}
	}
	writeJSON(w, http.StatusOK, result)
}

func (h *FormHandler) Get(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("formId")

	// Try by UUID first, then by slug
	form, err := h.store.GetFormByID(r.Context(), id)
	if err != nil {
		form, err = h.store.GetFormBySlug(r.Context(), id)
		if err != nil {
			writeError(w, http.StatusNotFound, "form not found")
			return
		}
	}

	// If form is published, anyone can view. Otherwise check membership.
	if !form.IsPublished {
		claims := middleware.GetUserClaims(r)
		if claims == nil {
			writeError(w, http.StatusUnauthorized, "unauthorized")
			return
		}
		if form.WorkspaceID != nil {
			_, err := h.store.GetMemberRole(r.Context(), *form.WorkspaceID, claims.UserID)
			if err != nil {
				writeError(w, http.StatusForbidden, "access denied")
				return
			}
		} else if form.UserID != claims.UserID {
			writeError(w, http.StatusForbidden, "access denied")
			return
		}
	}

	writeJSON(w, http.StatusOK, form)
}

func (h *FormHandler) Create(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		WorkspaceID *string         `json:"workspace_id"`
		Title       string          `json:"title"`
		Description *string         `json:"description"`
		Questions   json.RawMessage `json:"questions"`
		Settings    json.RawMessage `json:"settings"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if req.WorkspaceID != nil {
		_, err := h.store.GetMemberRole(r.Context(), *req.WorkspaceID, claims.UserID)
		if err != nil {
			writeError(w, http.StatusForbidden, "not a member of this workspace")
			return
		}
	}

	form := &model.Form{
		ID:          uuid.New().String(),
		UserID:      claims.UserID,
		WorkspaceID: req.WorkspaceID,
		Title:       req.Title,
		Slug:        generateSlug(7),
		Description: req.Description,
		Questions:   req.Questions,
		Settings:    req.Settings,
	}
	if form.Title == "" {
		form.Title = "Untitled Form"
	}
	if form.Questions == nil {
		form.Questions = []byte("[]")
	}
	if form.Settings == nil {
		form.Settings = []byte("{}")
	}

	if err := h.store.CreateForm(r.Context(), form); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create form")
		return
	}

	writeJSON(w, http.StatusCreated, form)
}

func (h *FormHandler) Update(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("formId")
	claims := middleware.GetUserClaims(r)

	form, err := h.store.GetFormByID(r.Context(), id)
	if err != nil {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	// Check ownership
	if form.WorkspaceID != nil {
		role, err := h.store.GetMemberRole(r.Context(), *form.WorkspaceID, claims.UserID)
		if err != nil || role == "viewer" {
			writeError(w, http.StatusForbidden, "insufficient permissions")
			return
		}
	} else if form.UserID != claims.UserID {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	var req struct {
		Title       *string         `json:"title"`
		Description *string         `json:"description"`
		Questions   json.RawMessage `json:"questions"`
		Settings    json.RawMessage `json:"settings"`
		IsPublished *bool           `json:"is_published"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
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
	if req.IsPublished != nil {
		form.IsPublished = *req.IsPublished
	}

	if err := h.store.UpdateForm(r.Context(), form); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to update form")
		return
	}

	writeJSON(w, http.StatusOK, form)
}

func (h *FormHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("formId")
	claims := middleware.GetUserClaims(r)

	form, err := h.store.GetFormByID(r.Context(), id)
	if err != nil {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	if form.WorkspaceID != nil {
		role, err := h.store.GetMemberRole(r.Context(), *form.WorkspaceID, claims.UserID)
		if err != nil || (role != "owner" && role != "admin") {
			writeError(w, http.StatusForbidden, "insufficient permissions")
			return
		}
	} else if form.UserID != claims.UserID {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	if err := h.store.DeleteForm(r.Context(), id); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to delete form")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

// Public form submission
func (h *FormHandler) Submit(w http.ResponseWriter, r *http.Request) {
	formID := r.PathValue("formId")

	form, err := h.store.GetFormByID(r.Context(), formID)
	if err != nil {
		form, err = h.store.GetFormBySlug(r.Context(), formID)
	}
	if err != nil || !form.IsPublished {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}
	formID = form.ID

	var req struct {
		Answers  json.RawMessage `json:"answers"`
		Metadata json.RawMessage `json:"metadata"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	resp := &model.Response{
		ID:       uuid.New().String(),
		FormID:   formID,
		Answers:  req.Answers,
		Metadata: req.Metadata,
	}

	if err := h.store.CreateResponse(r.Context(), resp); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to submit response")
		return
	}

	// Send email notification to form owner (non-blocking)
	go func() {
		owner, err := h.store.GetUserByID(r.Context(), form.UserID)
		if err != nil || owner == nil {
			return
		}
		count, _ := h.store.GetResponseCount(r.Context(), formID)
		viewURL := fmt.Sprintf("%s/forms/%s/responses", h.cfg.AppURL, formID)
		_ = h.emailSvc.Send(email.Message{
			To:      []string{owner.Email},
			Subject: fmt.Sprintf("New response on %s", form.Title),
			HTML:    email.FormSubmission(form.Title, viewURL, count),
		})
	}()

	writeJSON(w, http.StatusCreated, resp)
}

// List responses
func (h *FormHandler) ListResponses(w http.ResponseWriter, r *http.Request) {
	formID := r.PathValue("formId")
	claims := middleware.GetUserClaims(r)

	form, err := h.store.GetFormByID(r.Context(), formID)
	if err != nil {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	if form.WorkspaceID != nil {
		_, err := h.store.GetMemberRole(r.Context(), *form.WorkspaceID, claims.UserID)
		if err != nil {
			writeError(w, http.StatusForbidden, "access denied")
			return
		}
	} else if form.UserID != claims.UserID {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	offset, _ := strconv.Atoi(r.URL.Query().Get("offset"))
	if limit <= 0 || limit > 100 {
		limit = 50
	}

	responses, total, err := h.store.GetResponsesByForm(r.Context(), formID, limit, offset)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to list responses")
		return
	}
	if responses == nil {
		responses = []model.Response{}
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"responses": responses,
		"total":     total,
		"limit":     limit,
		"offset":    offset,
	})
}

// Analytics
func (h *FormHandler) Analytics(w http.ResponseWriter, r *http.Request) {
	formID := r.PathValue("formId")
	claims := middleware.GetUserClaims(r)

	form, err := h.store.GetFormByID(r.Context(), formID)
	if err != nil {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	if form.WorkspaceID != nil {
		_, err := h.store.GetMemberRole(r.Context(), *form.WorkspaceID, claims.UserID)
		if err != nil {
			writeError(w, http.StatusForbidden, "access denied")
			return
		}
	} else if form.UserID != claims.UserID {
		writeError(w, http.StatusForbidden, "access denied")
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

// Record form view
func (h *FormHandler) RecordView(w http.ResponseWriter, r *http.Request) {
	formID := r.PathValue("formId")

	var req struct {
		VisitorID         *string `json:"visitor_id"`
		Referrer          *string `json:"referrer"`
		DeviceType        *string `json:"device_type"`
		StartedForm       bool    `json:"started_form"`
		CompletedForm     bool    `json:"completed_form"`
		DropOffQuestionID *string `json:"drop_off_question_id"`
		TimeSpentSeconds  *int    `json:"time_spent_seconds"`
	}
	readJSON(r, &req)

	ip := r.Header.Get("X-Forwarded-For")
	if ip == "" {
		ip = r.RemoteAddr
	}
	ua := r.Header.Get("User-Agent")

	view := &model.FormView{
		ID:                uuid.New().String(),
		FormID:            formID,
		VisitorID:         req.VisitorID,
		IPAddress:         &ip,
		UserAgent:         &ua,
		Referrer:          req.Referrer,
		DeviceType:        req.DeviceType,
		StartedForm:       req.StartedForm,
		CompletedForm:     req.CompletedForm,
		DropOffQuestionID: req.DropOffQuestionID,
		TimeSpentSeconds:  req.TimeSpentSeconds,
	}

	h.store.CreateFormView(r.Context(), view)
	w.WriteHeader(http.StatusNoContent)
}

// GetPublic returns form data for public viewing (no auth required)
func (h *FormHandler) GetPublic(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("formId")
	form, err := h.store.GetFormByID(r.Context(), id)
	if err != nil {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	if !form.IsPublished {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	writeJSON(w, http.StatusOK, form)
}

// VerifyPassword checks if the provided password matches the form's password
func (h *FormHandler) VerifyPassword(w http.ResponseWriter, r *http.Request) {
	formID := r.PathValue("formId")

	form, err := h.store.GetFormByID(r.Context(), formID)
	if err != nil {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}

	var req struct {
		Password string `json:"password"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	// Check password from form settings
	var settings map[string]interface{}
	if err := json.Unmarshal(form.Settings, &settings); err != nil {
		writeError(w, http.StatusInternalServerError, "invalid form settings")
		return
	}

	formPassword, _ := settings["password"].(string)
	if formPassword == "" {
		// No password set, always valid
		writeJSON(w, http.StatusOK, map[string]bool{"valid": true})
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"valid": req.Password == formPassword})
}
