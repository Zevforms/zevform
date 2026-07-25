package handler

import (
	"net/http"

	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/model"
	"github.com/Zevform/zevform/backend/internal/store"
	"github.com/google/uuid"
)

type WorkspaceHandler struct {
	store *store.Store
}

func NewWorkspaceHandler(store *store.Store) *WorkspaceHandler {
	return &WorkspaceHandler{store: store}
}

func (h *WorkspaceHandler) List(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaces, err := h.store.GetWorkspacesByUserID(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to list workspaces")
		return
	}
	if workspaces == nil {
		workspaces = []model.Workspace{}
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{"workspaces": workspaces})
}

func (h *WorkspaceHandler) Get(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("workspaceId")
	claims := middleware.GetUserClaims(r)

	// Check membership
	_, err := h.store.GetMemberRole(r.Context(), id, claims.UserID)
	if err != nil {
		writeError(w, http.StatusForbidden, "not a member of this workspace")
		return
	}

	ws, err := h.store.GetWorkspaceByID(r.Context(), id)
	if err != nil {
		writeError(w, http.StatusNotFound, "workspace not found")
		return
	}
	writeJSON(w, http.StatusOK, ws)
}

func (h *WorkspaceHandler) Create(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		Name string `json:"name"`
		Icon string `json:"icon"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.Name == "" {
		writeError(w, http.StatusBadRequest, "name is required")
		return
	}

	ws := &model.Workspace{
		ID:      uuid.New().String(),
		Name:    req.Name,
		Slug:    uuid.New().String()[:8],
		Icon:    req.Icon,
		OwnerID: claims.UserID,
	}
	if ws.Icon == "" {
		ws.Icon = "📁"
	}

	if err := h.store.CreateWorkspace(r.Context(), ws); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create workspace")
		return
	}

	member := &model.WorkspaceMember{
		ID:          uuid.New().String(),
		WorkspaceID: ws.ID,
		UserID:      claims.UserID,
		Role:        "owner",
	}
	h.store.AddWorkspaceMember(r.Context(), member)

	writeJSON(w, http.StatusCreated, map[string]interface{}{"workspace": ws})
}

func (h *WorkspaceHandler) Update(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("workspaceId")
	claims := middleware.GetUserClaims(r)

	role, err := h.store.GetMemberRole(r.Context(), id, claims.UserID)
	if err != nil || (role != "owner" && role != "admin") {
		writeError(w, http.StatusForbidden, "insufficient permissions")
		return
	}

	ws, err := h.store.GetWorkspaceByID(r.Context(), id)
	if err != nil {
		writeError(w, http.StatusNotFound, "workspace not found")
		return
	}

	var req struct {
		Name *string `json:"name"`
		Icon *string `json:"icon"`
		Slug *string `json:"slug"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if req.Name != nil {
		ws.Name = *req.Name
	}
	if req.Icon != nil {
		ws.Icon = *req.Icon
	}
	if req.Slug != nil {
		ws.Slug = *req.Slug
	}

	if err := h.store.UpdateWorkspace(r.Context(), ws); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to update workspace")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"workspace": ws})
}

func (h *WorkspaceHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("workspaceId")
	claims := middleware.GetUserClaims(r)

	role, err := h.store.GetMemberRole(r.Context(), id, claims.UserID)
	if err != nil || role != "owner" {
		writeError(w, http.StatusForbidden, "only the owner can delete a workspace")
		return
	}

	if err := h.store.DeleteWorkspace(r.Context(), id); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to delete workspace")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

// Members

func (h *WorkspaceHandler) ListMembers(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("workspaceId")
	claims := middleware.GetUserClaims(r)

	_, err := h.store.GetMemberRole(r.Context(), id, claims.UserID)
	if err != nil {
		writeError(w, http.StatusForbidden, "not a member of this workspace")
		return
	}

	members, err := h.store.GetWorkspaceMembers(r.Context(), id)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to list members")
		return
	}
	if members == nil {
		members = []model.WorkspaceMember{}
	}
	writeJSON(w, http.StatusOK, members)
}

func (h *WorkspaceHandler) RemoveMember(w http.ResponseWriter, r *http.Request) {
	wsID := r.PathValue("workspaceId")
	memberID := r.PathValue("memberId")
	claims := middleware.GetUserClaims(r)

	role, err := h.store.GetMemberRole(r.Context(), wsID, claims.UserID)
	if err != nil || (role != "owner" && role != "admin") {
		writeError(w, http.StatusForbidden, "insufficient permissions")
		return
	}

	if err := h.store.RemoveWorkspaceMember(r.Context(), wsID, memberID); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to remove member")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *WorkspaceHandler) UpdateMemberRole(w http.ResponseWriter, r *http.Request) {
	wsID := r.PathValue("workspaceId")
	memberID := r.PathValue("memberId")
	claims := middleware.GetUserClaims(r)

	role, err := h.store.GetMemberRole(r.Context(), wsID, claims.UserID)
	if err != nil || role != "owner" {
		writeError(w, http.StatusForbidden, "only the owner can change roles")
		return
	}

	var req struct {
		Role string `json:"role"`
	}
	if err := readJSON(r, &req); err != nil || req.Role == "" {
		writeError(w, http.StatusBadRequest, "role is required")
		return
	}

	if err := h.store.UpdateMemberRole(r.Context(), wsID, memberID, req.Role); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to update role")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
