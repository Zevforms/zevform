package handler

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/Zevform/zevform/backend/internal/config"
	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/model"
	"github.com/Zevform/zevform/backend/internal/store"
)

type OAuthHandler struct {
	store *store.Store
	cfg   *config.Config
}

func NewOAuthHandler(store *store.Store, cfg *config.Config) *OAuthHandler {
	return &OAuthHandler{store: store, cfg: cfg}
}

type oauthState struct {
	UserID    string `json:"userId"`
	FormID    string `json:"formId,omitempty"`
	Timestamp int64  `json:"timestamp"`
	Signature string `json:"signature"`
}

func (h *OAuthHandler) createState(userID, formID string) string {
	ts := time.Now().Unix()
	payload := fmt.Sprintf("%s:%s:%d", userID, formID, ts)
	mac := hmac.New(sha256.New, []byte(h.cfg.JWTSecret))
	mac.Write([]byte(payload))
	sig := hex.EncodeToString(mac.Sum(nil))

	state := oauthState{UserID: userID, FormID: formID, Timestamp: ts, Signature: sig}
	data, _ := json.Marshal(state)
	return base64.URLEncoding.EncodeToString(data)
}

func (h *OAuthHandler) parseState(raw string) (*oauthState, error) {
	data, err := base64.URLEncoding.DecodeString(raw)
	if err != nil {
		return nil, fmt.Errorf("invalid state encoding")
	}
	var state oauthState
	if err := json.Unmarshal(data, &state); err != nil {
		return nil, fmt.Errorf("invalid state format")
	}
	// Verify expiry (15 minutes)
	if time.Now().Unix()-state.Timestamp > 900 {
		return nil, fmt.Errorf("state expired")
	}
	// Verify signature
	payload := fmt.Sprintf("%s:%s:%d", state.UserID, state.FormID, state.Timestamp)
	mac := hmac.New(sha256.New, []byte(h.cfg.JWTSecret))
	mac.Write([]byte(payload))
	expected := hex.EncodeToString(mac.Sum(nil))
	if !hmac.Equal([]byte(state.Signature), []byte(expected)) {
		return nil, fmt.Errorf("invalid state signature")
	}
	return &state, nil
}

// ── Google Sheets ──

func (h *OAuthHandler) GoogleSheetsInit(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	formID := r.URL.Query().Get("formId")
	state := h.createState(claims.UserID, formID)

	scopes := []string{
		"https://www.googleapis.com/auth/spreadsheets",
		"https://www.googleapis.com/auth/drive.readonly",
		"https://www.googleapis.com/auth/userinfo.email",
	}
	params := url.Values{
		"client_id":     {h.cfg.Google.ClientID},
		"redirect_uri":  {h.cfg.AppURL + "/api/auth/google-sheets/callback"},
		"response_type": {"code"},
		"scope":         {strings.Join(scopes, " ")},
		"access_type":   {"offline"},
		"prompt":        {"consent"},
		"state":         {state},
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"url": "https://accounts.google.com/o/oauth2/v2/auth?" + params.Encode(),
	})
}

func (h *OAuthHandler) GoogleSheetsCallback(w http.ResponseWriter, r *http.Request) {
	code := r.URL.Query().Get("code")
	stateStr := r.URL.Query().Get("state")
	errStr := r.URL.Query().Get("error")

	if errStr != "" {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=oauth_denied", http.StatusFound)
		return
	}

	state, err := h.parseState(stateStr)
	if err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=invalid_state", http.StatusFound)
		return
	}

	// Exchange code for tokens
	tokenResp, err := h.exchangeGoogleCode(code)
	if err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=token_exchange_failed", http.StatusFound)
		return
	}

	// Get user info
	userInfo, _ := h.getGoogleUserInfo(tokenResp.AccessToken)
	providerData, _ := json.Marshal(map[string]interface{}{
		"email": userInfo["email"],
		"name":  userInfo["name"],
	})

	var expiresAt *time.Time
	if tokenResp.ExpiresIn > 0 {
		t := time.Now().Add(time.Duration(tokenResp.ExpiresIn) * time.Second)
		expiresAt = &t
	}

	token := &model.OAuthToken{
		UserID:       state.UserID,
		Provider:     "google-sheets",
		AccessToken:  tokenResp.AccessToken,
		RefreshToken: tokenResp.RefreshToken,
		TokenType:    "Bearer",
		ExpiresAt:    expiresAt,
		Scope:        tokenResp.Scope,
		ProviderData: providerData,
	}
	if err := h.store.UpsertOAuthToken(r.Context(), token); err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=save_failed", http.StatusFound)
		return
	}

	redirectURL := h.cfg.AppURL + "/forms"
	if state.FormID != "" {
		redirectURL = fmt.Sprintf("%s/forms/%s/integrations?connected=google-sheets", h.cfg.AppURL, state.FormID)
	}
	http.Redirect(w, r, redirectURL, http.StatusFound)
}

// ── Notion ──

func (h *OAuthHandler) NotionInit(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	formID := r.URL.Query().Get("formId")
	state := h.createState(claims.UserID, formID)

	params := url.Values{
		"client_id":     {h.cfg.Notion.ClientID},
		"redirect_uri":  {h.cfg.AppURL + "/api/auth/notion/callback"},
		"response_type": {"code"},
		"owner":         {"user"},
		"state":         {state},
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"url": "https://api.notion.com/v1/oauth/authorize?" + params.Encode(),
	})
}

func (h *OAuthHandler) NotionCallback(w http.ResponseWriter, r *http.Request) {
	code := r.URL.Query().Get("code")
	stateStr := r.URL.Query().Get("state")
	errStr := r.URL.Query().Get("error")

	if errStr != "" {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=oauth_denied", http.StatusFound)
		return
	}

	state, err := h.parseState(stateStr)
	if err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=invalid_state", http.StatusFound)
		return
	}

	// Exchange code — Notion uses Basic auth
	creds := base64.StdEncoding.EncodeToString([]byte(h.cfg.Notion.ClientID + ":" + h.cfg.Notion.ClientSecret))
	body, _ := json.Marshal(map[string]string{
		"grant_type":   "authorization_code",
		"code":         code,
		"redirect_uri": h.cfg.AppURL + "/api/auth/notion/callback",
	})

	resp, err := http.Post("https://api.notion.com/v1/oauth/token", "application/json", strings.NewReader(string(body)))
	if err != nil || resp.StatusCode != 200 {
		if resp != nil {
			resp.Body.Close()
		}
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=token_exchange_failed", http.StatusFound)
		return
	}

	// Need to set auth header, so use custom request
	req, _ := http.NewRequest("POST", "https://api.notion.com/v1/oauth/token", strings.NewReader(string(body)))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Basic "+creds)
	resp.Body.Close()

	resp, err = http.DefaultClient.Do(req)
	if err != nil || resp.StatusCode != 200 {
		if resp != nil {
			resp.Body.Close()
		}
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=token_exchange_failed", http.StatusFound)
		return
	}
	defer resp.Body.Close()

	var notionResp struct {
		AccessToken   string `json:"access_token"`
		TokenType     string `json:"token_type"`
		BotID         string `json:"bot_id"`
		WorkspaceID   string `json:"workspace_id"`
		WorkspaceName string `json:"workspace_name"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&notionResp); err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=token_parse_failed", http.StatusFound)
		return
	}

	providerData, _ := json.Marshal(map[string]string{
		"workspace_id":   notionResp.WorkspaceID,
		"workspace_name": notionResp.WorkspaceName,
		"bot_id":         notionResp.BotID,
	})

	token := &model.OAuthToken{
		UserID:       state.UserID,
		Provider:     "notion",
		AccessToken:  notionResp.AccessToken,
		TokenType:    notionResp.TokenType,
		ProviderData: providerData,
	}
	if err := h.store.UpsertOAuthToken(r.Context(), token); err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=save_failed", http.StatusFound)
		return
	}

	redirectURL := h.cfg.AppURL + "/forms"
	if state.FormID != "" {
		redirectURL = fmt.Sprintf("%s/forms/%s/integrations?connected=notion", h.cfg.AppURL, state.FormID)
	}
	http.Redirect(w, r, redirectURL, http.StatusFound)
}

// ── Slack ──

func (h *OAuthHandler) SlackInit(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	formID := r.URL.Query().Get("formId")
	state := h.createState(claims.UserID, formID)

	scopes := []string{"incoming-webhook", "channels:read", "chat:write", "team:read"}
	params := url.Values{
		"client_id":    {h.cfg.Slack.ClientID},
		"redirect_uri": {h.cfg.AppURL + "/api/auth/slack/callback"},
		"scope":        {strings.Join(scopes, ",")},
		"state":        {state},
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"url": "https://slack.com/oauth/v2/authorize?" + params.Encode(),
	})
}

func (h *OAuthHandler) SlackCallback(w http.ResponseWriter, r *http.Request) {
	code := r.URL.Query().Get("code")
	stateStr := r.URL.Query().Get("state")
	errStr := r.URL.Query().Get("error")

	if errStr != "" {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=oauth_denied", http.StatusFound)
		return
	}

	state, err := h.parseState(stateStr)
	if err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=invalid_state", http.StatusFound)
		return
	}

	// Exchange code
	data := url.Values{
		"client_id":     {h.cfg.Slack.ClientID},
		"client_secret": {h.cfg.Slack.ClientSecret},
		"code":          {code},
		"redirect_uri":  {h.cfg.AppURL + "/api/auth/slack/callback"},
	}
	resp, err := http.PostForm("https://slack.com/api/oauth.v2.access", data)
	if err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=token_exchange_failed", http.StatusFound)
		return
	}
	defer resp.Body.Close()

	var slackResp struct {
		OK          bool   `json:"ok"`
		AccessToken string `json:"access_token"`
		Scope       string `json:"scope"`
		TokenType   string `json:"token_type"`
		Team        struct {
			ID   string `json:"id"`
			Name string `json:"name"`
		} `json:"team"`
		IncomingWebhook struct {
			Channel          string `json:"channel"`
			ChannelID        string `json:"channel_id"`
			ConfigurationURL string `json:"configuration_url"`
			URL              string `json:"url"`
		} `json:"incoming_webhook"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&slackResp); err != nil || !slackResp.OK {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=token_exchange_failed", http.StatusFound)
		return
	}

	providerData, _ := json.Marshal(map[string]interface{}{
		"team_id":     slackResp.Team.ID,
		"team_name":   slackResp.Team.Name,
		"channel":     slackResp.IncomingWebhook.Channel,
		"channel_id":  slackResp.IncomingWebhook.ChannelID,
		"webhook_url": slackResp.IncomingWebhook.URL,
	})

	token := &model.OAuthToken{
		UserID:       state.UserID,
		Provider:     "slack",
		AccessToken:  slackResp.AccessToken,
		TokenType:    slackResp.TokenType,
		Scope:        slackResp.Scope,
		ProviderData: providerData,
	}
	if err := h.store.UpsertOAuthToken(r.Context(), token); err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=save_failed", http.StatusFound)
		return
	}

	redirectURL := h.cfg.AppURL + "/forms"
	if state.FormID != "" {
		redirectURL = fmt.Sprintf("%s/forms/%s/integrations?connected=slack", h.cfg.AppURL, state.FormID)
	}
	http.Redirect(w, r, redirectURL, http.StatusFound)
}

// ── Discord ──

func (h *OAuthHandler) DiscordInit(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	formID := r.URL.Query().Get("formId")
	state := h.createState(claims.UserID, formID)

	scopes := []string{"webhook.incoming", "identify", "guilds"}
	params := url.Values{
		"client_id":     {h.cfg.Discord.ClientID},
		"redirect_uri":  {h.cfg.AppURL + "/api/auth/discord/callback"},
		"response_type": {"code"},
		"scope":         {strings.Join(scopes, " ")},
		"state":         {state},
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"url": "https://discord.com/api/oauth2/authorize?" + params.Encode(),
	})
}

func (h *OAuthHandler) DiscordCallback(w http.ResponseWriter, r *http.Request) {
	code := r.URL.Query().Get("code")
	stateStr := r.URL.Query().Get("state")
	errStr := r.URL.Query().Get("error")

	if errStr != "" {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=oauth_denied", http.StatusFound)
		return
	}

	state, err := h.parseState(stateStr)
	if err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=invalid_state", http.StatusFound)
		return
	}

	// Exchange code
	data := url.Values{
		"client_id":     {h.cfg.Discord.ClientID},
		"client_secret": {h.cfg.Discord.ClientSecret},
		"code":          {code},
		"grant_type":    {"authorization_code"},
		"redirect_uri":  {h.cfg.AppURL + "/api/auth/discord/callback"},
	}
	resp, err := http.PostForm("https://discord.com/api/oauth2/token", data)
	if err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=token_exchange_failed", http.StatusFound)
		return
	}
	defer resp.Body.Close()

	var discordResp struct {
		AccessToken  string `json:"access_token"`
		RefreshToken string `json:"refresh_token"`
		ExpiresIn    int    `json:"expires_in"`
		Scope        string `json:"scope"`
		TokenType    string `json:"token_type"`
		Webhook      struct {
			ID        string `json:"id"`
			Token     string `json:"token"`
			Name      string `json:"name"`
			ChannelID string `json:"channel_id"`
			GuildID   string `json:"guild_id"`
			URL       string `json:"url"`
		} `json:"webhook"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&discordResp); err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=token_exchange_failed", http.StatusFound)
		return
	}

	providerData, _ := json.Marshal(map[string]interface{}{
		"webhook_id":  discordResp.Webhook.ID,
		"webhook_url": discordResp.Webhook.URL,
		"guild_id":    discordResp.Webhook.GuildID,
		"channel_id":  discordResp.Webhook.ChannelID,
	})

	var expiresAt *time.Time
	if discordResp.ExpiresIn > 0 {
		t := time.Now().Add(time.Duration(discordResp.ExpiresIn) * time.Second)
		expiresAt = &t
	}

	token := &model.OAuthToken{
		UserID:       state.UserID,
		Provider:     "discord",
		AccessToken:  discordResp.AccessToken,
		RefreshToken: discordResp.RefreshToken,
		TokenType:    discordResp.TokenType,
		ExpiresAt:    expiresAt,
		Scope:        discordResp.Scope,
		ProviderData: providerData,
	}
	if err := h.store.UpsertOAuthToken(r.Context(), token); err != nil {
		http.Redirect(w, r, h.cfg.AppURL+"/forms?error=save_failed", http.StatusFound)
		return
	}

	redirectURL := h.cfg.AppURL + "/forms"
	if state.FormID != "" {
		redirectURL = fmt.Sprintf("%s/forms/%s/integrations?connected=discord", h.cfg.AppURL, state.FormID)
	}
	http.Redirect(w, r, redirectURL, http.StatusFound)
}

// ── Disconnect ──

func (h *OAuthHandler) Disconnect(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	provider := r.PathValue("provider")

	validProviders := map[string]bool{
		"google-sheets": true, "notion": true, "slack": true, "discord": true,
	}
	if !validProviders[provider] {
		writeError(w, http.StatusBadRequest, "invalid provider")
		return
	}

	if err := h.store.DeleteOAuthToken(r.Context(), claims.UserID, provider); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to disconnect")
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// ── Integration Test ──

func (h *OAuthHandler) TestIntegration(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		Provider string `json:"provider"`
		FormID   string `json:"formId"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	token, err := h.store.GetOAuthToken(r.Context(), claims.UserID, req.Provider)
	if err != nil {
		writeError(w, http.StatusNotFound, "integration not connected")
		return
	}

	switch req.Provider {
	case "slack":
		var pd map[string]string
		json.Unmarshal(token.ProviderData, &pd)
		webhookURL := pd["webhook_url"]
		if webhookURL == "" {
			writeError(w, http.StatusBadRequest, "no Slack webhook URL")
			return
		}
		payload, _ := json.Marshal(map[string]string{
			"text": "Test notification from Zevform! Your Slack integration is working.",
		})
		resp, err := http.Post(webhookURL, "application/json", strings.NewReader(string(payload)))
		if err != nil || resp.StatusCode != 200 {
			writeError(w, http.StatusBadGateway, "Slack webhook test failed")
			return
		}
		resp.Body.Close()

	case "discord":
		var pd map[string]string
		json.Unmarshal(token.ProviderData, &pd)
		webhookURL := pd["webhook_url"]
		if webhookURL == "" {
			writeError(w, http.StatusBadRequest, "no Discord webhook URL")
			return
		}
		payload, _ := json.Marshal(map[string]interface{}{
			"content": "Test notification from Zevform! Your Discord integration is working.",
		})
		resp, err := http.Post(webhookURL, "application/json", strings.NewReader(string(payload)))
		if err != nil || (resp.StatusCode != 200 && resp.StatusCode != 204) {
			writeError(w, http.StatusBadGateway, "Discord webhook test failed")
			return
		}
		resp.Body.Close()

	case "notion":
		req, _ := http.NewRequest("GET", "https://api.notion.com/v1/users/me", nil)
		req.Header.Set("Authorization", "Bearer "+token.AccessToken)
		req.Header.Set("Notion-Version", "2022-06-28")
		resp, err := http.DefaultClient.Do(req)
		if err != nil || resp.StatusCode != 200 {
			if resp != nil {
				resp.Body.Close()
			}
			writeError(w, http.StatusBadGateway, "Notion connection test failed")
			return
		}
		resp.Body.Close()

	case "google-sheets":
		req, _ := http.NewRequest("GET", "https://www.googleapis.com/oauth2/v2/userinfo", nil)
		req.Header.Set("Authorization", "Bearer "+token.AccessToken)
		resp, err := http.DefaultClient.Do(req)
		if err != nil || resp.StatusCode != 200 {
			if resp != nil {
				resp.Body.Close()
			}
			writeError(w, http.StatusBadGateway, "Google Sheets connection test failed")
			return
		}
		resp.Body.Close()

	default:
		writeError(w, http.StatusBadRequest, "unsupported provider for testing")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Helper: exchange Google authorization code for tokens
func (h *OAuthHandler) exchangeGoogleCode(code string) (*googleTokenResponse, error) {
	data := url.Values{
		"code":          {code},
		"client_id":     {h.cfg.Google.ClientID},
		"client_secret": {h.cfg.Google.ClientSecret},
		"redirect_uri":  {h.cfg.AppURL + "/api/auth/google-sheets/callback"},
		"grant_type":    {"authorization_code"},
	}
	resp, err := http.PostForm("https://oauth2.googleapis.com/token", data)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("token exchange failed: %s", string(body))
	}

	var tokenResp googleTokenResponse
	if err := json.NewDecoder(resp.Body).Decode(&tokenResp); err != nil {
		return nil, err
	}
	return &tokenResp, nil
}

type googleTokenResponse struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	ExpiresIn    int    `json:"expires_in"`
	Scope        string `json:"scope"`
	TokenType    string `json:"token_type"`
}

func (h *OAuthHandler) getGoogleUserInfo(accessToken string) (map[string]interface{}, error) {
	req, _ := http.NewRequest("GET", "https://www.googleapis.com/oauth2/v2/userinfo", nil)
	req.Header.Set("Authorization", "Bearer "+accessToken)
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	var info map[string]interface{}
	json.NewDecoder(resp.Body).Decode(&info)
	return info, nil
}
