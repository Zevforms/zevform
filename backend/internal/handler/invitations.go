package handler

import (
	"crypto/rand"
	"encoding/hex"
	"net/http"
	"strings"
	"time"

	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/model"
	"github.com/Zevform/zevform/backend/internal/store"
	"github.com/google/uuid"
)

type InvitationHandler struct {
	store *store.Store
}

func NewInvitationHandler(store *store.Store) *InvitationHandler {
	return &InvitationHandler{store: store}
}

// Create sends a team invitation
func (h *InvitationHandler) Create(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		Email       string `json:"email"`
		Role        string `json:"role"`
		WorkspaceID string `json:"workspaceId"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	if req.Email == "" || req.WorkspaceID == "" {
		writeError(w, http.StatusBadRequest, "email and workspaceId are required")
		return
	}

	role := strings.ToLower(req.Role)
	if role == "" {
		role = "member"
	}

	// Check permission
	memberRole, err := h.store.GetMemberRole(r.Context(), req.WorkspaceID, claims.UserID)
	if err != nil || (memberRole != "owner" && memberRole != "admin") {
		writeError(w, http.StatusForbidden, "you do not have permission to invite members")
		return
	}

	// Check if already a member
	existing, _ := h.store.GetUserByEmail(r.Context(), strings.ToLower(req.Email))
	if existing != nil {
		existingRole, _ := h.store.GetMemberRole(r.Context(), req.WorkspaceID, existing.ID)
		if existingRole != "" {
			writeError(w, http.StatusBadRequest, "user is already a member of this workspace")
			return
		}
	}

	// Check pending invitation
	pending, _ := h.store.GetPendingInvitation(r.Context(), strings.ToLower(req.Email), req.WorkspaceID)
	if pending != nil {
		writeError(w, http.StatusBadRequest, "an invitation has already been sent to this email")
		return
	}

	tokenBytes := make([]byte, 16)
	if _, err := rand.Read(tokenBytes); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to generate invitation token")
		return
	}
	token := hex.EncodeToString(tokenBytes)

	expiresAt := time.Now().Add(7 * 24 * time.Hour)

	inv := &model.TeamInvitation{
		Email:       strings.ToLower(req.Email),
		InviterID:   claims.UserID,
		WorkspaceID: req.WorkspaceID,
		Role:        role,
		Token:       token,
		Status:      "pending",
		ExpiresAt:   expiresAt,
	}

	if err := h.store.CreateInvitation(r.Context(), inv); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create invitation")
		return
	}

	// TODO: send invitation email

	writeJSON(w, http.StatusCreated, inv)
}

// ListByWorkspace lists invitations for a workspace
func (h *InvitationHandler) ListByWorkspace(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")

	if _, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID); err != nil {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	invitations, err := h.store.GetInvitationsByWorkspace(r.Context(), workspaceID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch invitations")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"invitations": invitations})
}

// Accept accepts an invitation by token
func (h *InvitationHandler) Accept(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	token := r.PathValue("token")

	inv, err := h.store.GetInvitationByToken(r.Context(), token)
	if err != nil {
		writeError(w, http.StatusNotFound, "invitation not found")
		return
	}

	if inv.Status != "pending" {
		writeError(w, http.StatusBadRequest, "invitation is no longer pending")
		return
	}

	if time.Now().After(inv.ExpiresAt) {
		h.store.UpdateInvitationStatus(r.Context(), inv.ID, "expired", "")
		writeError(w, http.StatusBadRequest, "invitation has expired")
		return
	}

	// Add user to workspace
	member := &model.WorkspaceMember{
		ID:          uuid.New().String(),
		WorkspaceID: inv.WorkspaceID,
		UserID:      claims.UserID,
		Role:        inv.Role,
	}
	if err := h.store.AddWorkspaceMember(r.Context(), member); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to add to workspace")
		return
	}

	h.store.UpdateInvitationStatus(r.Context(), inv.ID, "accepted", claims.UserID)

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Decline declines an invitation by token
func (h *InvitationHandler) Decline(w http.ResponseWriter, r *http.Request) {
	token := r.PathValue("token")

	inv, err := h.store.GetInvitationByToken(r.Context(), token)
	if err != nil {
		writeError(w, http.StatusNotFound, "invitation not found")
		return
	}

	h.store.UpdateInvitationStatus(r.Context(), inv.ID, "declined", "")

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Delete deletes an invitation
func (h *InvitationHandler) Delete(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")
	invitationID := r.PathValue("invitationId")

	role, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID)
	if err != nil || (role != "owner" && role != "admin") {
		writeError(w, http.StatusForbidden, "admin access required")
		return
	}

	if err := h.store.DeleteInvitation(r.Context(), invitationID); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to delete invitation")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// GetByToken returns invitation details by token (for the invite page)
func (h *InvitationHandler) GetByToken(w http.ResponseWriter, r *http.Request) {
	token := r.PathValue("token")

	inv, err := h.store.GetInvitationByToken(r.Context(), token)
	if err != nil {
		writeError(w, http.StatusNotFound, "invitation not found")
		return
	}

	if inv.Status != "pending" {
		writeError(w, http.StatusBadRequest, "invitation is no longer pending")
		return
	}

	if time.Now().After(inv.ExpiresAt) {
		h.store.UpdateInvitationStatus(r.Context(), inv.ID, "expired", "")
		writeError(w, http.StatusBadRequest, "invitation has expired")
		return
	}

	// Get workspace name for display
	ws, _ := h.store.GetWorkspaceByID(r.Context(), inv.WorkspaceID)
	wsName := ""
	if ws != nil {
		wsName = ws.Name
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"id":             inv.ID,
		"email":          inv.Email,
		"role":           inv.Role,
		"workspace_id":   inv.WorkspaceID,
		"workspace_name": wsName,
		"expires_at":     inv.ExpiresAt,
	})
}

// CreateForWorkspace handles POST /api/workspaces/{workspaceId}/invitations
func (h *InvitationHandler) CreateForWorkspace(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")

	var req struct {
		Email string `json:"email"`
		Role  string `json:"role"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	if req.Email == "" {
		writeError(w, http.StatusBadRequest, "email is required")
		return
	}

	role := strings.ToLower(req.Role)
	if role == "" {
		role = "member"
	}

	memberRole, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID)
	if err != nil || (memberRole != "owner" && memberRole != "admin") {
		writeError(w, http.StatusForbidden, "you do not have permission to invite members")
		return
	}

	existing, _ := h.store.GetUserByEmail(r.Context(), strings.ToLower(req.Email))
	if existing != nil {
		existingRole, _ := h.store.GetMemberRole(r.Context(), workspaceID, existing.ID)
		if existingRole != "" {
			writeError(w, http.StatusBadRequest, "user is already a member of this workspace")
			return
		}
	}

	pending, _ := h.store.GetPendingInvitation(r.Context(), strings.ToLower(req.Email), workspaceID)
	if pending != nil {
		writeError(w, http.StatusBadRequest, "an invitation has already been sent to this email")
		return
	}

	tokenBytes := make([]byte, 16)
	if _, err := rand.Read(tokenBytes); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to generate invitation token")
		return
	}
	token := hex.EncodeToString(tokenBytes)

	expiresAt := time.Now().Add(7 * 24 * time.Hour)

	inv := &model.TeamInvitation{
		Email:       strings.ToLower(req.Email),
		InviterID:   claims.UserID,
		WorkspaceID: workspaceID,
		Role:        role,
		Token:       token,
		Status:      "pending",
		ExpiresAt:   expiresAt,
	}

	if err := h.store.CreateInvitation(r.Context(), inv); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create invitation")
		return
	}

	writeJSON(w, http.StatusCreated, inv)
}
