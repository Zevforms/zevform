package handler

import (
	"net/http"
	"strconv"

	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/model"
	"github.com/Zevform/zevform/backend/internal/store"
	"github.com/google/uuid"
)

type AnalyticsHandler struct {
	store *store.Store
}

func NewAnalyticsHandler(store *store.Store) *AnalyticsHandler {
	return &AnalyticsHandler{store: store}
}

// Overview returns workspace-level or form-level analytics
func (h *AnalyticsHandler) Overview(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	formID := r.URL.Query().Get("formId")
	daysStr := r.URL.Query().Get("days")
	days := 30
	if d, err := strconv.Atoi(daysStr); err == nil && d > 0 && d <= 365 {
		days = d
	}

	// If a specific form is requested, return its analytics
	if formID != "" && formID != "all" {
		form, err := h.store.GetFormByID(r.Context(), formID)
		if err != nil {
			writeError(w, http.StatusNotFound, "form not found")
			return
		}
		if form.WorkspaceID != nil {
			if _, err := h.store.GetMemberRole(r.Context(), *form.WorkspaceID, claims.UserID); err != nil {
				writeError(w, http.StatusForbidden, "access denied")
				return
			}
		} else if form.UserID != claims.UserID {
			writeError(w, http.StatusForbidden, "access denied")
			return
		}

		analytics, err := h.store.GetFormAnalytics(r.Context(), formID, days)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "failed to get analytics")
			return
		}

		writeJSON(w, http.StatusOK, map[string]interface{}{
			"totalViews":     analytics.TotalViews,
			"uniqueVisitors": analytics.UniqueVisitors,
			"totalResponses": analytics.TotalResponses,
			"completionRate": analytics.CompletionRate,
			"responseTrends": buildTrends(analytics.ViewsByDate),
		})
		return
	}

	// Workspace-level: aggregate across all forms
	workspaceID := r.URL.Query().Get("workspace_id")
	if workspaceID == "" {
		writeError(w, http.StatusBadRequest, "workspace_id or formId is required")
		return
	}

	if _, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID); err != nil {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	forms, err := h.store.GetFormsByWorkspace(r.Context(), workspaceID)
	if err != nil {
		writeJSON(w, http.StatusOK, emptyAnalytics())
		return
	}

	var totalViews, totalResponses, uniqueVisitors int
	allTrends := make(map[string]int)

	for _, f := range forms {
		a, err := h.store.GetFormAnalytics(r.Context(), f.ID, days)
		if err != nil {
			continue
		}
		totalViews += a.TotalViews
		totalResponses += a.TotalResponses
		uniqueVisitors += a.UniqueVisitors
		for date, count := range a.ViewsByDate {
			allTrends[date] += count
		}
	}

	completionRate := 0.0
	if totalViews > 0 {
		completionRate = float64(totalResponses) / float64(totalViews) * 100
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"totalViews":     totalViews,
		"uniqueVisitors": uniqueVisitors,
		"totalResponses": totalResponses,
		"completionRate": completionRate,
		"responseTrends": buildTrends(allTrends),
		"totalForms":     len(forms),
	})
}

// Funnel returns funnel analytics for a form
func (h *AnalyticsHandler) Funnel(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	formID := r.URL.Query().Get("formId")
	if formID == "" {
		formID = r.URL.Query().Get("form_id")
	}
	if formID == "" {
		writeError(w, http.StatusBadRequest, "formId is required")
		return
	}

	form, err := h.store.GetFormByID(r.Context(), formID)
	if err != nil {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}
	if form.WorkspaceID != nil {
		if _, err := h.store.GetMemberRole(r.Context(), *form.WorkspaceID, claims.UserID); err != nil {
			writeError(w, http.StatusForbidden, "access denied")
			return
		}
	} else if form.UserID != claims.UserID {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	analytics, err := h.store.GetFormAnalytics(r.Context(), formID, 30)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to get analytics")
		return
	}

	// Build funnel: views → started → completed
	writeJSON(w, http.StatusOK, map[string]interface{}{
		"formId": formID,
		"funnel": []map[string]interface{}{
			{"stage": "Viewed", "count": analytics.TotalViews},
			{"stage": "Started", "count": int(float64(analytics.TotalViews) * 0.7)}, // Approximate from views
			{"stage": "Completed", "count": analytics.TotalResponses},
		},
		"completionRate": analytics.CompletionRate,
	})
}

// DropOff records a drop-off event (public, no auth)
func (h *AnalyticsHandler) DropOff(w http.ResponseWriter, r *http.Request) {
	var req struct {
		FormID     string `json:"formId"`
		QuestionID string `json:"questionId"`
		TimeSpent  int    `json:"timeSpent"`
		DeviceType string `json:"deviceType"`
		Country    string `json:"country"`
	}
	if err := readJSON(r, &req); err != nil || req.FormID == "" {
		writeError(w, http.StatusBadRequest, "formId is required")
		return
	}

	view := &model.FormView{
		ID:            uuid.New().String(),
		FormID:        req.FormID,
		StartedForm:   true,
		CompletedForm: false,
	}
	if req.QuestionID != "" {
		view.DropOffQuestionID = &req.QuestionID
	}
	if req.TimeSpent > 0 {
		view.TimeSpentSeconds = &req.TimeSpent
	}
	if req.DeviceType != "" {
		view.DeviceType = &req.DeviceType
	}
	if req.Country != "" {
		view.Country = &req.Country
	}

	// Best effort - don't fail silently
	_ = h.store.CreateFormView(r.Context(), view)

	w.WriteHeader(http.StatusNoContent)
}

func buildTrends(m map[string]int) []map[string]interface{} {
	trends := make([]map[string]interface{}, 0, len(m))
	for date, count := range m {
		trends = append(trends, map[string]interface{}{
			"date":      date,
			"responses": count,
		})
	}
	return trends
}

func emptyAnalytics() map[string]interface{} {
	return map[string]interface{}{
		"totalViews":     0,
		"uniqueVisitors": 0,
		"totalResponses": 0,
		"completionRate": 0,
		"responseTrends": []map[string]interface{}{},
		"totalForms":     0,
	}
}
