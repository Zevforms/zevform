package store

import (
	"context"
	"crypto/sha256"
	"encoding/hex"

	"github.com/Zevform/zevform/backend/internal/model"
)

func (s *Store) CreateAPIKey(ctx context.Context, key *model.APIKey) error {
	_, err := s.DB.Exec(ctx, `
		INSERT INTO api_keys (workspace_id, name, key_hash, key_prefix, created_by)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, created_at`,
		key.WorkspaceID, key.Name, key.KeyHash, key.KeyPrefix, key.CreatedBy)
	return err
}

func (s *Store) CreateAPIKeyReturning(ctx context.Context, key *model.APIKey) error {
	return s.DB.QueryRow(ctx, `
		INSERT INTO api_keys (workspace_id, name, key_hash, key_prefix, created_by)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, created_at`,
		key.WorkspaceID, key.Name, key.KeyHash, key.KeyPrefix, key.CreatedBy,
	).Scan(&key.ID, &key.CreatedAt)
}

func (s *Store) GetAPIKeysByWorkspace(ctx context.Context, workspaceID string) ([]model.APIKey, error) {
	rows, err := s.DB.Query(ctx, `
		SELECT id, workspace_id, name, key_prefix, created_by, created_at, last_used_at
		FROM api_keys WHERE workspace_id = $1 ORDER BY created_at DESC`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var keys []model.APIKey
	for rows.Next() {
		var k model.APIKey
		if err := rows.Scan(&k.ID, &k.WorkspaceID, &k.Name, &k.KeyPrefix, &k.CreatedBy, &k.CreatedAt, &k.LastUsedAt); err != nil {
			return nil, err
		}
		keys = append(keys, k)
	}
	return keys, nil
}

func (s *Store) DeleteAPIKey(ctx context.Context, keyID, workspaceID string) error {
	_, err := s.DB.Exec(ctx, `DELETE FROM api_keys WHERE id = $1 AND workspace_id = $2`, keyID, workspaceID)
	return err
}

func (s *Store) GetAPIKeyByHash(ctx context.Context, keyHash string) (*model.APIKey, error) {
	var k model.APIKey
	err := s.DB.QueryRow(ctx, `
		SELECT id, workspace_id, name, key_hash, key_prefix, created_by, created_at, last_used_at
		FROM api_keys WHERE key_hash = $1`, keyHash).
		Scan(&k.ID, &k.WorkspaceID, &k.Name, &k.KeyHash, &k.KeyPrefix, &k.CreatedBy, &k.CreatedAt, &k.LastUsedAt)
	if err != nil {
		return nil, err
	}
	// Update last_used_at
	s.DB.Exec(ctx, `UPDATE api_keys SET last_used_at = NOW() WHERE id = $1`, k.ID)
	return &k, nil
}

func HashAPIKey(raw string) string {
	h := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(h[:])
}
