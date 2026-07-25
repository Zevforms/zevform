package handler

import (
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"

	"github.com/Zevform/zevform/backend/internal/auth"
	"github.com/Zevform/zevform/backend/internal/config"
	"github.com/Zevform/zevform/backend/internal/email"
	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/model"
	"github.com/Zevform/zevform/backend/internal/store"
	"github.com/google/uuid"
)

type AuthHandler struct {
	store       *store.Store
	authService *auth.Service
	cfg         *config.Config
	emailSvc    *email.Service
}

func NewAuthHandler(store *store.Store, authService *auth.Service, cfg *config.Config, emailSvc *email.Service) *AuthHandler {
	return &AuthHandler{store: store, authService: authService, cfg: cfg, emailSvc: emailSvc}
}

func (h *AuthHandler) Signup(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email    string `json:"email"`
		Password string `json:"password"`
		FullName string `json:"full_name"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if req.Email == "" || req.Password == "" {
		writeError(w, http.StatusBadRequest, "email and password are required")
		return
	}
	if len(req.Password) < 6 {
		writeError(w, http.StatusBadRequest, "password must be at least 6 characters")
		return
	}

	// Check if user already exists
	existing, _ := h.store.GetUserByEmail(r.Context(), req.Email)
	if existing != nil {
		writeError(w, http.StatusConflict, "an account with this email already exists")
		return
	}

	hash, err := auth.HashPassword(req.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "internal error")
		return
	}

	user := &model.User{
		ID:           uuid.New().String(),
		Email:        strings.ToLower(strings.TrimSpace(req.Email)),
		PasswordHash: hash,
		FullName:     req.FullName,
		Provider:     "email",
	}

	if err := h.store.CreateUser(r.Context(), user); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create account")
		return
	}

	// Create default workspace
	ws := &model.Workspace{
		ID:      uuid.New().String(),
		Name:    user.FullName + "'s Workspace",
		Slug:    user.ID,
		Icon:    "📁",
		OwnerID: user.ID,
	}
	if ws.Name == "'s Workspace" {
		ws.Name = "My Workspace"
	}
	if err := h.store.CreateWorkspace(r.Context(), ws); err == nil {
		member := &model.WorkspaceMember{
			ID:          uuid.New().String(),
			WorkspaceID: ws.ID,
			UserID:      user.ID,
			Role:        "owner",
		}
		h.store.AddWorkspaceMember(r.Context(), member)
	}

	tokens, err := h.authService.GenerateTokenPair(user.ID, user.Email)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to generate tokens")
		return
	}

	// Send confirmation email (non-blocking)
	go func() {
		confirmURL := h.cfg.AppURL + "/login?confirmed=true"
		_ = h.emailSvc.Send(email.Message{
			To:      []string{user.Email},
			Subject: "Confirm your email — Zevform",
			HTML:    email.ConfirmEmail(confirmURL),
		})
	}()

	writeJSON(w, http.StatusCreated, map[string]interface{}{
		"user":          userResponse(user),
		"access_token":  tokens.AccessToken,
		"refresh_token": tokens.RefreshToken,
		"expires_at":    tokens.ExpiresAt,
	})
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	user, err := h.store.GetUserByEmail(r.Context(), strings.ToLower(strings.TrimSpace(req.Email)))
	if err != nil || !auth.CheckPassword(user.PasswordHash, req.Password) {
		writeError(w, http.StatusUnauthorized, "invalid email or password")
		return
	}

	tokens, err := h.authService.GenerateTokenPair(user.ID, user.Email)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to generate tokens")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"user":          userResponse(user),
		"access_token":  tokens.AccessToken,
		"refresh_token": tokens.RefreshToken,
		"expires_at":    tokens.ExpiresAt,
	})
}

func (h *AuthHandler) RefreshToken(w http.ResponseWriter, r *http.Request) {
	var req struct {
		RefreshToken string `json:"refresh_token"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	claims, err := h.authService.ValidateToken(req.RefreshToken)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "invalid or expired refresh token")
		return
	}

	tokens, err := h.authService.GenerateTokenPair(claims.UserID, claims.Email)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to generate tokens")
		return
	}

	writeJSON(w, http.StatusOK, tokens)
}

func (h *AuthHandler) GetMe(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	if claims == nil {
		writeError(w, http.StatusUnauthorized, "unauthorized")
		return
	}

	user, err := h.store.GetUserByID(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusNotFound, "user not found")
		return
	}

	writeJSON(w, http.StatusOK, userResponse(user))
}

// ── Google OAuth Login ──

func (h *AuthHandler) GoogleLogin(w http.ResponseWriter, r *http.Request) {
	redirectURL := r.URL.Query().Get("redirect")
	if redirectURL == "" {
		redirectURL = h.cfg.AppURL + "/auth/callback"
	}

	// Generate state with the redirect URL encoded
	stateBytes := make([]byte, 16)
	rand.Read(stateBytes)
	state := base64.URLEncoding.EncodeToString(stateBytes) + "|" + redirectURL

	params := url.Values{
		"client_id":     {h.cfg.Google.ClientID},
		"redirect_uri":  {h.cfg.APIURL + "/api/auth/google/callback"},
		"response_type": {"code"},
		"scope":         {"openid email profile"},
		"state":         {state},
		"access_type":   {"offline"},
		"prompt":        {"select_account"},
	}

	http.Redirect(w, r, "https://accounts.google.com/o/oauth2/v2/auth?"+params.Encode(), http.StatusTemporaryRedirect)
}

func (h *AuthHandler) GoogleCallback(w http.ResponseWriter, r *http.Request) {
	code := r.URL.Query().Get("code")
	state := r.URL.Query().Get("state")

	if code == "" {
		http.Redirect(w, r, h.cfg.AppURL+"/login?error=google_auth_failed", http.StatusTemporaryRedirect)
		return
	}

	// Extract redirect URL from state — only allow same-origin targets to
	// prevent open redirects that would leak tokens to attacker domains.
	frontendRedirect := h.cfg.AppURL + "/auth/callback"
	if parts := strings.SplitN(state, "|", 2); len(parts) == 2 {
		if candidate, err := url.Parse(parts[1]); err == nil {
			if app, err := url.Parse(h.cfg.AppURL); err == nil &&
				candidate.Scheme == app.Scheme && candidate.Host == app.Host {
				frontendRedirect = parts[1]
			}
		}
	}

	// Exchange code for tokens
	tokenResp, err := http.PostForm("https://oauth2.googleapis.com/token", url.Values{
		"code":          {code},
		"client_id":     {h.cfg.Google.ClientID},
		"client_secret": {h.cfg.Google.ClientSecret},
		"redirect_uri":  {h.cfg.APIURL + "/api/auth/google/callback"},
		"grant_type":    {"authorization_code"},
	})
	if err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/login?error=google_token_failed", http.StatusTemporaryRedirect)
		return
	}
	defer tokenResp.Body.Close()

	body, _ := io.ReadAll(tokenResp.Body)
	var tokenData struct {
		AccessToken string `json:"access_token"`
		IDToken     string `json:"id_token"`
	}
	json.Unmarshal(body, &tokenData)

	if tokenData.AccessToken == "" {
		http.Redirect(w, r, h.cfg.AppURL+"/login?error=google_no_token", http.StatusTemporaryRedirect)
		return
	}

	// Get user info from Google
	req, _ := http.NewRequest("GET", "https://www.googleapis.com/oauth2/v2/userinfo", nil)
	req.Header.Set("Authorization", "Bearer "+tokenData.AccessToken)
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/login?error=google_userinfo_failed", http.StatusTemporaryRedirect)
		return
	}
	defer resp.Body.Close()

	body, _ = io.ReadAll(resp.Body)
	var googleUser struct {
		ID      string `json:"id"`
		Email   string `json:"email"`
		Name    string `json:"name"`
		Picture string `json:"picture"`
	}
	json.Unmarshal(body, &googleUser)

	if googleUser.Email == "" {
		http.Redirect(w, r, h.cfg.AppURL+"/login?error=google_no_email", http.StatusTemporaryRedirect)
		return
	}

	// Find or create user
	user, err := h.store.GetUserByEmail(r.Context(), strings.ToLower(googleUser.Email))
	isNewUser := false

	if err != nil || user == nil {
		// Create new user
		isNewUser = true
		user = &model.User{
			ID:        uuid.New().String(),
			Email:     strings.ToLower(googleUser.Email),
			FullName:  googleUser.Name,
			AvatarURL: googleUser.Picture,
			Provider:  "google",
		}
		if err := h.store.CreateUser(r.Context(), user); err != nil {
			http.Redirect(w, r, h.cfg.AppURL+"/login?error=signup_failed", http.StatusTemporaryRedirect)
			return
		}

		// Create default workspace
		ws := &model.Workspace{
			ID:      uuid.New().String(),
			Name:    user.FullName + "'s Workspace",
			Slug:    user.ID,
			Icon:    "📁",
			OwnerID: user.ID,
		}
		if ws.Name == "'s Workspace" {
			ws.Name = "My Workspace"
		}
		if err := h.store.CreateWorkspace(r.Context(), ws); err == nil {
			h.store.AddWorkspaceMember(r.Context(), &model.WorkspaceMember{
				ID:          uuid.New().String(),
				WorkspaceID: ws.ID,
				UserID:      user.ID,
				Role:        "owner",
			})
		}
	} else if user.AvatarURL == "" && googleUser.Picture != "" {
		// Update avatar if missing
		user.AvatarURL = googleUser.Picture
		h.store.UpdateUser(r.Context(), user)
	}

	// Generate JWT tokens
	tokens, err := h.authService.GenerateTokenPair(user.ID, user.Email)
	if err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/login?error=token_failed", http.StatusTemporaryRedirect)
		return
	}

	// Send welcome email for new Google users (non-blocking)
	if isNewUser {
		go func() {
			loginURL := h.cfg.AppURL + "/login"
			_ = h.emailSvc.Send(email.Message{
				To:      []string{user.Email},
				Subject: "Welcome to Zevform!",
				HTML:    email.WelcomeEmail(user.FullName, loginURL),
			})
		}()
	}

	// Redirect to frontend with tokens
	redirectParams := url.Values{
		"access_token":  {tokens.AccessToken},
		"refresh_token": {tokens.RefreshToken},
	}
	if isNewUser {
		redirectParams.Set("new_user", "true")
	}

	separator := "?"
	if strings.Contains(frontendRedirect, "?") {
		separator = "&"
	}

	http.Redirect(w, r, frontendRedirect+separator+redirectParams.Encode(), http.StatusTemporaryRedirect)
}

// ForgotPassword sends a password reset email
func (h *AuthHandler) ForgotPassword(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email string `json:"email"`
	}
	if err := readJSON(r, &req); err != nil || req.Email == "" {
		writeError(w, http.StatusBadRequest, "email is required")
		return
	}

	user, err := h.store.GetUserByEmail(r.Context(), strings.ToLower(strings.TrimSpace(req.Email)))
	if err != nil || user == nil {
		// Don't reveal whether email exists
		writeJSON(w, http.StatusOK, map[string]bool{"success": true})
		return
	}

	token, err := h.authService.GenerateResetToken(user.ID, user.Email)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to generate reset token")
		return
	}

	resetURL := fmt.Sprintf("%s/reset-password?token=%s", h.cfg.AppURL, token)

	err = h.emailSvc.Send(email.Message{
		To:      []string{user.Email},
		Subject: "Reset your Zevform password",
		HTML:    email.ResetPassword(resetURL),
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to send reset email")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// ResetPassword resets password using a valid reset token
func (h *AuthHandler) ResetPassword(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Token    string `json:"token"`
		Password string `json:"password"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if req.Token == "" || req.Password == "" {
		writeError(w, http.StatusBadRequest, "token and password are required")
		return
	}
	if len(req.Password) < 6 {
		writeError(w, http.StatusBadRequest, "password must be at least 6 characters")
		return
	}

	claims, err := h.authService.ValidateResetToken(req.Token)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid or expired reset token")
		return
	}

	hash, err := auth.HashPassword(req.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "internal error")
		return
	}

	if err := h.store.UpdateUserPassword(r.Context(), claims.UserID, hash); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to update password")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}
