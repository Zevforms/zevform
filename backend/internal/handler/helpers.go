package handler

import (
	"encoding/json"
	"net/http"

	"github.com/Zevform/zevform/backend/internal/model"
)

func writeJSON(w http.ResponseWriter, status int, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func readJSON(r *http.Request, v interface{}) error {
	defer r.Body.Close()
	return json.NewDecoder(r.Body).Decode(v)
}

// userResponse wraps a User model to include user_metadata for frontend compatibility
func userResponse(u *model.User) map[string]interface{} {
	return map[string]interface{}{
		"id":         u.ID,
		"email":      u.Email,
		"full_name":  u.FullName,
		"avatar_url": u.AvatarURL,
		"provider":   u.Provider,
		"created_at": u.CreatedAt,
		"updated_at": u.UpdatedAt,
		"user_metadata": map[string]string{
			"full_name":  u.FullName,
			"avatar_url": u.AvatarURL,
		},
	}
}
