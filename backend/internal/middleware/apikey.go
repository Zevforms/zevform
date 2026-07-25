package middleware

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"strings"

	"github.com/Zevform/zevform/backend/internal/store"
)

type apiKeyContextKey string

const APIKeyWorkspaceKey apiKeyContextKey = "api_workspace_id"

type APIKeyMiddleware struct {
	store *store.Store
}

func NewAPIKeyMiddleware(store *store.Store) *APIKeyMiddleware {
	return &APIKeyMiddleware{store: store}
}

func (m *APIKeyMiddleware) RequireAPIKey(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		header := r.Header.Get("Authorization")
		if header == "" {
			http.Error(w, `{"error":"API key required"}`, http.StatusUnauthorized)
			return
		}

		parts := strings.SplitN(header, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "bearer") {
			http.Error(w, `{"error":"invalid authorization format"}`, http.StatusUnauthorized)
			return
		}

		apiKey := parts[1]

		// Validate prefix
		if !strings.HasPrefix(apiKey, "zev_") && !strings.HasPrefix(apiKey, "tf_") {
			http.Error(w, `{"error":"invalid API key format"}`, http.StatusUnauthorized)
			return
		}

		// Hash and lookup
		hash := sha256.Sum256([]byte(apiKey))
		keyHash := hex.EncodeToString(hash[:])

		key, err := m.store.GetAPIKeyByHash(r.Context(), keyHash)
		if err != nil {
			http.Error(w, `{"error":"invalid API key"}`, http.StatusUnauthorized)
			return
		}

		ctx := context.WithValue(r.Context(), APIKeyWorkspaceKey, key.WorkspaceID)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func GetAPIKeyWorkspaceID(r *http.Request) string {
	wsID, _ := r.Context().Value(APIKeyWorkspaceKey).(string)
	return wsID
}
