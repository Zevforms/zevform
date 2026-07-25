package store

import (
	"context"

	"github.com/Zevform/zevform/backend/internal/model"
)

func (s *Store) CreateWebhookLog(ctx context.Context, log *model.WebhookLog) error {
	return s.DB.QueryRow(ctx, `
		INSERT INTO webhook_logs (form_id, response_id, webhook_id, webhook_url, event_type, status, status_code, request_body, response_body, error_message, duration_ms)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
		RETURNING id, created_at`,
		log.FormID, log.ResponseID, log.WebhookID, log.WebhookURL, log.EventType, log.Status,
		log.StatusCode, log.RequestBody, log.ResponseBody, log.ErrorMessage, log.DurationMs,
	).Scan(&log.ID, &log.CreatedAt)
}

func (s *Store) GetWebhookLogsByForm(ctx context.Context, formID string, limit, offset int) ([]model.WebhookLog, int, error) {
	var total int
	err := s.DB.QueryRow(ctx, `SELECT COUNT(*) FROM webhook_logs WHERE form_id = $1`, formID).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	rows, err := s.DB.Query(ctx, `
		SELECT id, form_id, response_id, webhook_id, webhook_url, event_type, status, status_code,
			request_body, response_body, error_message, duration_ms, retry_count, created_at
		FROM webhook_logs WHERE form_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
		formID, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var logs []model.WebhookLog
	for rows.Next() {
		var l model.WebhookLog
		if err := rows.Scan(&l.ID, &l.FormID, &l.ResponseID, &l.WebhookID, &l.WebhookURL, &l.EventType,
			&l.Status, &l.StatusCode, &l.RequestBody, &l.ResponseBody, &l.ErrorMessage, &l.DurationMs,
			&l.RetryCount, &l.CreatedAt); err != nil {
			return nil, 0, err
		}
		logs = append(logs, l)
	}
	return logs, total, nil
}

func (s *Store) UpsertOAuthToken(ctx context.Context, t *model.OAuthToken) error {
	_, err := s.DB.Exec(ctx, `
		INSERT INTO oauth_tokens (user_id, provider, access_token, refresh_token, token_type, expires_at, scope, provider_data)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		ON CONFLICT (user_id, provider)
		DO UPDATE SET access_token = $3, refresh_token = $4, expires_at = $6, scope = $7, provider_data = $8, updated_at = NOW()`,
		t.UserID, t.Provider, t.AccessToken, t.RefreshToken, t.TokenType, t.ExpiresAt, t.Scope, t.ProviderData)
	return err
}

func (s *Store) GetOAuthToken(ctx context.Context, userID, provider string) (*model.OAuthToken, error) {
	var t model.OAuthToken
	err := s.DB.QueryRow(ctx, `
		SELECT id, user_id, provider, access_token, refresh_token, token_type, expires_at, scope, provider_data, created_at, updated_at
		FROM oauth_tokens WHERE user_id = $1 AND provider = $2`, userID, provider).
		Scan(&t.ID, &t.UserID, &t.Provider, &t.AccessToken, &t.RefreshToken, &t.TokenType, &t.ExpiresAt,
			&t.Scope, &t.ProviderData, &t.CreatedAt, &t.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func (s *Store) DeleteOAuthToken(ctx context.Context, userID, provider string) error {
	_, err := s.DB.Exec(ctx, `DELETE FROM oauth_tokens WHERE user_id = $1 AND provider = $2`, userID, provider)
	return err
}

func (s *Store) GetOAuthStatusByUser(ctx context.Context, userID string) (map[string]bool, error) {
	rows, err := s.DB.Query(ctx, `SELECT provider FROM oauth_tokens WHERE user_id = $1`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	status := map[string]bool{
		"google-sheets": false,
		"notion":        false,
		"slack":         false,
		"discord":       false,
	}
	for rows.Next() {
		var provider string
		if err := rows.Scan(&provider); err != nil {
			return nil, err
		}
		status[provider] = true
	}
	return status, nil
}
