package store

import (
	"context"

	"github.com/Zevform/zevform/backend/internal/model"
)

func (s *Store) CreateInvitation(ctx context.Context, inv *model.TeamInvitation) error {
	return s.DB.QueryRow(ctx, `
		INSERT INTO team_invitations (email, inviter_id, workspace_id, role, token, status, expires_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		RETURNING id, created_at, updated_at`,
		inv.Email, inv.InviterID, inv.WorkspaceID, inv.Role, inv.Token, inv.Status, inv.ExpiresAt,
	).Scan(&inv.ID, &inv.CreatedAt, &inv.UpdatedAt)
}

func (s *Store) GetInvitationByToken(ctx context.Context, token string) (*model.TeamInvitation, error) {
	var inv model.TeamInvitation
	err := s.DB.QueryRow(ctx, `
		SELECT id, email, inviter_id, workspace_id, role, token, status, expires_at,
			email_sent, email_sent_at, accepted_at, accepted_by, created_at, updated_at
		FROM team_invitations WHERE token = $1`, token).
		Scan(&inv.ID, &inv.Email, &inv.InviterID, &inv.WorkspaceID, &inv.Role, &inv.Token, &inv.Status,
			&inv.ExpiresAt, &inv.EmailSent, &inv.EmailSentAt, &inv.AcceptedAt, &inv.AcceptedBy,
			&inv.CreatedAt, &inv.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &inv, nil
}

func (s *Store) GetPendingInvitation(ctx context.Context, email, workspaceID string) (*model.TeamInvitation, error) {
	var inv model.TeamInvitation
	err := s.DB.QueryRow(ctx, `
		SELECT id FROM team_invitations
		WHERE email = $1 AND workspace_id = $2 AND status = 'pending'`, email, workspaceID).
		Scan(&inv.ID)
	if err != nil {
		return nil, err
	}
	return &inv, nil
}

func (s *Store) GetInvitationsByWorkspace(ctx context.Context, workspaceID string) ([]model.TeamInvitation, error) {
	rows, err := s.DB.Query(ctx, `
		SELECT id, email, inviter_id, workspace_id, role, token, status, expires_at,
			email_sent, email_sent_at, accepted_at, accepted_by, created_at, updated_at
		FROM team_invitations WHERE workspace_id = $1 ORDER BY created_at DESC`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var invitations []model.TeamInvitation
	for rows.Next() {
		var inv model.TeamInvitation
		if err := rows.Scan(&inv.ID, &inv.Email, &inv.InviterID, &inv.WorkspaceID, &inv.Role, &inv.Token,
			&inv.Status, &inv.ExpiresAt, &inv.EmailSent, &inv.EmailSentAt, &inv.AcceptedAt, &inv.AcceptedBy,
			&inv.CreatedAt, &inv.UpdatedAt); err != nil {
			return nil, err
		}
		invitations = append(invitations, inv)
	}
	return invitations, nil
}

func (s *Store) UpdateInvitationStatus(ctx context.Context, id, status, acceptedBy string) error {
	if acceptedBy != "" {
		_, err := s.DB.Exec(ctx, `
			UPDATE team_invitations SET status = $2, accepted_at = NOW(), accepted_by = $3, updated_at = NOW()
			WHERE id = $1`, id, status, acceptedBy)
		return err
	}
	_, err := s.DB.Exec(ctx, `
		UPDATE team_invitations SET status = $2, updated_at = NOW() WHERE id = $1`, id, status)
	return err
}

func (s *Store) DeleteInvitation(ctx context.Context, invitationID string) error {
	_, err := s.DB.Exec(ctx, `DELETE FROM team_invitations WHERE id = $1`, invitationID)
	return err
}
