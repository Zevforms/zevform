package store

import (
	"context"

	"github.com/Zevform/zevform/backend/internal/model"
)

func (s *Store) UpsertNotificationPreference(ctx context.Context, np *model.NotificationPreference) error {
	_, err := s.DB.Exec(ctx, `
		INSERT INTO notification_preferences (user_id, email_new_response, email_weekly_digest, email_product_updates, email_marketing)
		VALUES ($1, $2, $3, $4, $5)
		ON CONFLICT (user_id)
		DO UPDATE SET email_new_response = $2, email_weekly_digest = $3, email_product_updates = $4, email_marketing = $5, updated_at = NOW()`,
		np.UserID, np.EmailNewResponse, np.EmailWeeklyDigest, np.EmailProductUpdates, np.EmailMarketing)
	return err
}

func (s *Store) GetNotificationPreference(ctx context.Context, userID string) (*model.NotificationPreference, error) {
	var np model.NotificationPreference
	err := s.DB.QueryRow(ctx, `
		SELECT user_id, email_new_response, email_weekly_digest, email_product_updates, email_marketing, created_at, updated_at
		FROM notification_preferences WHERE user_id = $1`, userID).
		Scan(&np.UserID, &np.EmailNewResponse, &np.EmailWeeklyDigest, &np.EmailProductUpdates, &np.EmailMarketing, &np.CreatedAt, &np.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &np, nil
}
