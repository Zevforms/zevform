package store

import (
	"context"

	"github.com/Zevform/zevform/backend/internal/model"
)

func (s *Store) CreateSubscription(ctx context.Context, sub *model.Subscription) error {
	return s.DB.QueryRow(ctx, `
		INSERT INTO subscriptions (workspace_id, dodo_customer_id, dodo_subscription_id, plan, billing_cycle, status, current_period_start, current_period_end, metadata)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id, created_at, updated_at`,
		sub.WorkspaceID, sub.DodoCustomerID, sub.DodoSubscriptionID, sub.Plan, sub.BillingCycle, sub.Status,
		sub.CurrentPeriodStart, sub.CurrentPeriodEnd, sub.Metadata,
	).Scan(&sub.ID, &sub.CreatedAt, &sub.UpdatedAt)
}

func (s *Store) GetSubscriptionByWorkspace(ctx context.Context, workspaceID string) (*model.Subscription, error) {
	var sub model.Subscription
	err := s.DB.QueryRow(ctx, `
		SELECT id, workspace_id, dodo_customer_id, dodo_subscription_id, plan, billing_cycle, status,
			current_period_start, current_period_end, cancelled_at, trial_ends_at, metadata, created_at, updated_at
		FROM subscriptions WHERE workspace_id = $1`, workspaceID).
		Scan(&sub.ID, &sub.WorkspaceID, &sub.DodoCustomerID, &sub.DodoSubscriptionID, &sub.Plan, &sub.BillingCycle,
			&sub.Status, &sub.CurrentPeriodStart, &sub.CurrentPeriodEnd, &sub.CancelledAt, &sub.TrialEndsAt,
			&sub.Metadata, &sub.CreatedAt, &sub.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &sub, nil
}

func (s *Store) GetSubscriptionByDodoID(ctx context.Context, dodoSubscriptionID string) (*model.Subscription, error) {
	var sub model.Subscription
	err := s.DB.QueryRow(ctx, `
		SELECT id, workspace_id, dodo_customer_id, dodo_subscription_id, plan, billing_cycle, status,
			current_period_start, current_period_end, cancelled_at, trial_ends_at, metadata, created_at, updated_at
		FROM subscriptions WHERE dodo_subscription_id = $1`, dodoSubscriptionID).
		Scan(&sub.ID, &sub.WorkspaceID, &sub.DodoCustomerID, &sub.DodoSubscriptionID, &sub.Plan, &sub.BillingCycle,
			&sub.Status, &sub.CurrentPeriodStart, &sub.CurrentPeriodEnd, &sub.CancelledAt, &sub.TrialEndsAt,
			&sub.Metadata, &sub.CreatedAt, &sub.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &sub, nil
}

func (s *Store) UpdateSubscription(ctx context.Context, sub *model.Subscription) error {
	_, err := s.DB.Exec(ctx, `
		UPDATE subscriptions SET
			dodo_customer_id = $2, dodo_subscription_id = $3, plan = $4, billing_cycle = $5, status = $6,
			current_period_start = $7, current_period_end = $8, cancelled_at = $9, metadata = $10, updated_at = NOW()
		WHERE id = $1`,
		sub.ID, sub.DodoCustomerID, sub.DodoSubscriptionID, sub.Plan, sub.BillingCycle, sub.Status,
		sub.CurrentPeriodStart, sub.CurrentPeriodEnd, sub.CancelledAt, sub.Metadata)
	return err
}

func (s *Store) CreatePayment(ctx context.Context, p *model.PaymentHistory) error {
	return s.DB.QueryRow(ctx, `
		INSERT INTO payment_history (subscription_id, workspace_id, dodo_payment_id, amount, currency, status, payment_method, invoice_url)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING id, created_at`,
		p.SubscriptionID, p.WorkspaceID, p.DodoPaymentID, p.Amount, p.Currency, p.Status, p.PaymentMethod, p.InvoiceURL,
	).Scan(&p.ID, &p.CreatedAt)
}

func (s *Store) GetPaymentsByWorkspace(ctx context.Context, workspaceID string) ([]model.PaymentHistory, error) {
	rows, err := s.DB.Query(ctx, `
		SELECT id, subscription_id, workspace_id, dodo_payment_id, amount, currency, status, payment_method, invoice_url, created_at
		FROM payment_history WHERE workspace_id = $1 ORDER BY created_at DESC`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var payments []model.PaymentHistory
	for rows.Next() {
		var p model.PaymentHistory
		if err := rows.Scan(&p.ID, &p.SubscriptionID, &p.WorkspaceID, &p.DodoPaymentID, &p.Amount, &p.Currency,
			&p.Status, &p.PaymentMethod, &p.InvoiceURL, &p.CreatedAt); err != nil {
			return nil, err
		}
		payments = append(payments, p)
	}
	return payments, nil
}
