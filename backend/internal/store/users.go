package store

import (
	"context"
	"fmt"

	"github.com/Zevform/zevform/backend/internal/model"
)

func (s *Store) CreateUser(ctx context.Context, user *model.User) error {
	query := `
		INSERT INTO users (id, email, password_hash, full_name, avatar_url, provider, provider_id)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		RETURNING created_at, updated_at`

	return s.DB.QueryRow(ctx, query,
		user.ID, user.Email, user.PasswordHash, user.FullName,
		user.AvatarURL, user.Provider, user.ProviderID,
	).Scan(&user.CreatedAt, &user.UpdatedAt)
}

func (s *Store) GetUserByEmail(ctx context.Context, email string) (*model.User, error) {
	user := &model.User{}
	query := `SELECT id, email, password_hash, full_name, avatar_url, provider, provider_id, created_at, updated_at
		FROM users WHERE email = $1`

	err := s.DB.QueryRow(ctx, query, email).Scan(
		&user.ID, &user.Email, &user.PasswordHash, &user.FullName,
		&user.AvatarURL, &user.Provider, &user.ProviderID,
		&user.CreatedAt, &user.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("get user by email: %w", err)
	}
	return user, nil
}

func (s *Store) GetUserByID(ctx context.Context, id string) (*model.User, error) {
	user := &model.User{}
	query := `SELECT id, email, password_hash, full_name, avatar_url, provider, provider_id, created_at, updated_at
		FROM users WHERE id = $1`

	err := s.DB.QueryRow(ctx, query, id).Scan(
		&user.ID, &user.Email, &user.PasswordHash, &user.FullName,
		&user.AvatarURL, &user.Provider, &user.ProviderID,
		&user.CreatedAt, &user.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("get user by id: %w", err)
	}
	return user, nil
}

func (s *Store) GetUserByProvider(ctx context.Context, provider, providerID string) (*model.User, error) {
	user := &model.User{}
	query := `SELECT id, email, password_hash, full_name, avatar_url, provider, provider_id, created_at, updated_at
		FROM users WHERE provider = $1 AND provider_id = $2`

	err := s.DB.QueryRow(ctx, query, provider, providerID).Scan(
		&user.ID, &user.Email, &user.PasswordHash, &user.FullName,
		&user.AvatarURL, &user.Provider, &user.ProviderID,
		&user.CreatedAt, &user.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("get user by provider: %w", err)
	}
	return user, nil
}

func (s *Store) UpdateUser(ctx context.Context, user *model.User) error {
	query := `UPDATE users SET full_name = $2, avatar_url = $3, updated_at = NOW() WHERE id = $1`
	_, err := s.DB.Exec(ctx, query, user.ID, user.FullName, user.AvatarURL)
	return err
}

func (s *Store) UpdateUserPassword(ctx context.Context, userID, passwordHash string) error {
	query := `UPDATE users SET password_hash = $2, updated_at = NOW() WHERE id = $1`
	_, err := s.DB.Exec(ctx, query, userID, passwordHash)
	return err
}

func (s *Store) UpdateUserEmail(ctx context.Context, userID, email string) error {
	query := `UPDATE users SET email = $2, updated_at = NOW() WHERE id = $1`
	_, err := s.DB.Exec(ctx, query, userID, email)
	return err
}

func (s *Store) DeleteUser(ctx context.Context, userID string) error {
	_, err := s.DB.Exec(ctx, `DELETE FROM users WHERE id = $1`, userID)
	return err
}
