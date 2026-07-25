package store

import (
	"context"

	"github.com/Zevform/zevform/backend/internal/model"
)

func (s *Store) CreateWaitlistEntry(ctx context.Context, entry *model.WaitlistEntry) error {
	return s.DB.QueryRow(ctx, `
		INSERT INTO waitlist (email, name)
		VALUES ($1, $2)
		ON CONFLICT (email) DO NOTHING
		RETURNING id, created_at`,
		entry.Email, entry.Name,
	).Scan(&entry.ID, &entry.CreatedAt)
}

func (s *Store) GetWaitlistCount(ctx context.Context) (int, error) {
	var count int
	err := s.DB.QueryRow(ctx, `SELECT COUNT(*) FROM waitlist`).Scan(&count)
	return count, err
}

func (s *Store) WaitlistEmailExists(ctx context.Context, email string) (bool, error) {
	var exists bool
	err := s.DB.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM waitlist WHERE email = $1)`, email).Scan(&exists)
	return exists, err
}
