package store

import (
	"context"

	"github.com/Zevform/zevform/backend/internal/model"
)

func (s *Store) CreateCreditPurchase(ctx context.Context, cp *model.CreditPurchase) error {
	return s.DB.QueryRow(ctx, `
		INSERT INTO credit_purchases (workspace_id, user_id, credits, amount, currency, dodo_payment_id, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		RETURNING id, created_at`,
		cp.WorkspaceID, cp.UserID, cp.Credits, cp.Amount, cp.Currency, cp.DodoPaymentID, cp.Status,
	).Scan(&cp.ID, &cp.CreatedAt)
}

func (s *Store) GetCreditPurchasesByWorkspace(ctx context.Context, workspaceID string, limit, offset int) ([]model.CreditPurchase, int, error) {
	var total int
	err := s.DB.QueryRow(ctx, `SELECT COUNT(*) FROM credit_purchases WHERE workspace_id = $1`, workspaceID).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	rows, err := s.DB.Query(ctx, `
		SELECT id, workspace_id, user_id, credits, amount, currency, dodo_payment_id, status, created_at
		FROM credit_purchases WHERE workspace_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
		workspaceID, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var purchases []model.CreditPurchase
	for rows.Next() {
		var cp model.CreditPurchase
		if err := rows.Scan(&cp.ID, &cp.WorkspaceID, &cp.UserID, &cp.Credits, &cp.Amount,
			&cp.Currency, &cp.DodoPaymentID, &cp.Status, &cp.CreatedAt); err != nil {
			return nil, 0, err
		}
		purchases = append(purchases, cp)
	}
	return purchases, total, nil
}

func (s *Store) GetTotalCreditsByWorkspace(ctx context.Context, workspaceID string) (int, error) {
	var total int
	err := s.DB.QueryRow(ctx, `SELECT COALESCE(SUM(credits), 0) FROM credit_purchases WHERE workspace_id = $1 AND status = 'completed'`, workspaceID).Scan(&total)
	return total, err
}
