package handler

import (
	"crypto/rand"
	"encoding/hex"
	"net/http"
	"strings"

	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/model"
	"github.com/Zevform/zevform/backend/internal/store"
)

type APIKeyHandler struct {
	store *store.Store
}

func NewAPIKeyHandler(store *store.Store) *APIKeyHandler {
	return &APIKeyHandler{store: store}
}

func (h *APIKeyHandler) List(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")

	role, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID)
	if err != nil {
		writeError(w, http.StatusForbidden, "not a member of this workspace")
		return
	}
	_ = role

	keys, err := h.store.GetAPIKeysByWorkspace(r.Context(), workspaceID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch API keys")
		return
	}

	type keyResponse struct {
		ID        string  `json:"id"`
		Name      string  `json:"name"`
		Key       string  `json:"key"`
		CreatedAt string  `json:"created_at"`
		LastUsed  *string `json:"last_used"`
	}

	result := make([]keyResponse, len(keys))
	for i, k := range keys {
		var lastUsed *string
		if k.LastUsedAt != nil {
			s := k.LastUsedAt.Format("2006-01-02T15:04:05Z07:00")
			lastUsed = &s
		}
		result[i] = keyResponse{
			ID:        k.ID,
			Name:      k.Name,
			Key:       k.KeyPrefix + strings.Repeat("•", 32),
			CreatedAt: k.CreatedAt.Format("2006-01-02T15:04:05Z07:00"),
			LastUsed:  lastUsed,
		}
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"apiKeys": result})
}

func (h *APIKeyHandler) Create(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")

	role, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID)
	if err != nil || (role != "owner" && role != "admin") {
		writeError(w, http.StatusForbidden, "only admins can create API keys")
		return
	}

	var req struct {
		Name string `json:"name"`
	}
	if err := readJSON(r, &req); err != nil || req.Name == "" {
		writeError(w, http.StatusBadRequest, "name is required")
		return
	}

	// Generate secure API key
	keyBytes := make([]byte, 32)
	if _, err := rand.Read(keyBytes); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to generate key")
		return
	}
	rawKey := "zev_" + hex.EncodeToString(keyBytes)
	keyPrefix := rawKey[:12]
	keyHash := store.HashAPIKey(rawKey)

	key := &model.APIKey{
		WorkspaceID: workspaceID,
		Name:        req.Name,
		KeyHash:     keyHash,
		KeyPrefix:   keyPrefix,
		CreatedBy:   claims.UserID,
	}

	if err := h.store.CreateAPIKeyReturning(r.Context(), key); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create API key")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]interface{}{
		"id":   key.ID,
		"name": key.Name,
		"key":  rawKey,
	})
}

func (h *APIKeyHandler) Delete(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")
	keyID := r.PathValue("keyId")

	role, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID)
	if err != nil || (role != "owner" && role != "admin") {
		writeError(w, http.StatusForbidden, "only admins can delete API keys")
		return
	}

	if err := h.store.DeleteAPIKey(r.Context(), keyID, workspaceID); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to delete API key")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}
