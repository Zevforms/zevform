package handler

import (
	"net/http"

	"github.com/Zevform/zevform/backend/internal/auth"
	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/store"
)

type AccountHandler struct {
	store *store.Store
}

func NewAccountHandler(store *store.Store) *AccountHandler {
	return &AccountHandler{store: store}
}

// UpdateProfile updates the user's profile (full_name, avatar_url, email)
func (h *AccountHandler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		FullName  *string `json:"full_name"`
		AvatarURL *string `json:"avatar_url"`
		Email     *string `json:"email"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	user, err := h.store.GetUserByID(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusNotFound, "user not found")
		return
	}

	if req.FullName != nil {
		user.FullName = *req.FullName
	}
	if req.AvatarURL != nil {
		user.AvatarURL = *req.AvatarURL
	}

	if err := h.store.UpdateUser(r.Context(), user); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to update profile")
		return
	}

	if req.Email != nil && *req.Email != user.Email {
		if err := h.store.UpdateUserEmail(r.Context(), user.ID, *req.Email); err != nil {
			writeError(w, http.StatusInternalServerError, "failed to update email")
			return
		}
		user.Email = *req.Email
	}

	writeJSON(w, http.StatusOK, userResponse(user))
}

// UpdatePassword changes the user's password
func (h *AccountHandler) UpdatePassword(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		CurrentPassword string `json:"current_password"`
		NewPassword     string `json:"new_password"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if req.NewPassword == "" || len(req.NewPassword) < 6 {
		writeError(w, http.StatusBadRequest, "new password must be at least 6 characters")
		return
	}

	user, err := h.store.GetUserByID(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusNotFound, "user not found")
		return
	}

	// If user has a password, verify the current one
	if user.PasswordHash != "" {
		if !auth.CheckPassword(user.PasswordHash, req.CurrentPassword) {
			writeError(w, http.StatusUnauthorized, "current password is incorrect")
			return
		}
	}

	hash, err := auth.HashPassword(req.NewPassword)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to hash password")
		return
	}

	if err := h.store.UpdateUserPassword(r.Context(), claims.UserID, hash); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to update password")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Delete removes the user account and all associated data
func (h *AccountHandler) Delete(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	// Delete workspace memberships
	workspaces, _ := h.store.GetWorkspacesByUserID(r.Context(), claims.UserID)
	for _, ws := range workspaces {
		if ws.OwnerID == claims.UserID {
			h.store.DeleteWorkspace(r.Context(), ws.ID)
		} else {
			h.store.RemoveWorkspaceMember(r.Context(), ws.ID, claims.UserID)
		}
	}

	// Delete user
	if err := h.store.DeleteUser(r.Context(), claims.UserID); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to delete account")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// OAuthStatus returns which integrations the user has connected
func (h *AccountHandler) OAuthStatus(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	status, err := h.store.GetOAuthStatusByUser(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch OAuth status")
		return
	}

	writeJSON(w, http.StatusOK, status)
}

// WebhookLogs returns webhook logs for a form
func (h *AccountHandler) WebhookLogs(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	formID := r.PathValue("formId")

	// Verify form access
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

	logs, total, err := h.store.GetWebhookLogsByForm(r.Context(), formID, 50, 0)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch webhook logs")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"logs":  logs,
		"total": total,
	})
}
