package store

import (
	"context"
	"fmt"

	"github.com/Zevform/zevform/backend/internal/model"
)

func (s *Store) CreateWorkspace(ctx context.Context, ws *model.Workspace) error {
	query := `INSERT INTO workspaces (id, name, slug, icon, owner_id) VALUES ($1, $2, $3, $4, $5)
		RETURNING created_at, updated_at`
	return s.DB.QueryRow(ctx, query, ws.ID, ws.Name, ws.Slug, ws.Icon, ws.OwnerID).
		Scan(&ws.CreatedAt, &ws.UpdatedAt)
}

func (s *Store) GetWorkspaceByID(ctx context.Context, id string) (*model.Workspace, error) {
	ws := &model.Workspace{}
	query := `SELECT id, name, slug, icon, owner_id, created_at, updated_at FROM workspaces WHERE id = $1`
	err := s.DB.QueryRow(ctx, query, id).Scan(&ws.ID, &ws.Name, &ws.Slug, &ws.Icon, &ws.OwnerID, &ws.CreatedAt, &ws.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("get workspace: %w", err)
	}
	return ws, nil
}

func (s *Store) GetWorkspacesByUserID(ctx context.Context, userID string) ([]model.Workspace, error) {
	query := `SELECT w.id, w.name, w.slug, w.icon, w.owner_id, w.created_at, w.updated_at
		FROM workspaces w
		JOIN workspace_members wm ON w.id = wm.workspace_id
		WHERE wm.user_id = $1
		ORDER BY w.created_at`
	rows, err := s.DB.Query(ctx, query, userID)
	if err != nil {
		return nil, fmt.Errorf("list workspaces: %w", err)
	}
	defer rows.Close()

	var workspaces []model.Workspace
	for rows.Next() {
		var ws model.Workspace
		if err := rows.Scan(&ws.ID, &ws.Name, &ws.Slug, &ws.Icon, &ws.OwnerID, &ws.CreatedAt, &ws.UpdatedAt); err != nil {
			return nil, err
		}
		workspaces = append(workspaces, ws)
	}
	return workspaces, nil
}

func (s *Store) UpdateWorkspace(ctx context.Context, ws *model.Workspace) error {
	query := `UPDATE workspaces SET name = $2, slug = $3, icon = $4, updated_at = NOW() WHERE id = $1`
	_, err := s.DB.Exec(ctx, query, ws.ID, ws.Name, ws.Slug, ws.Icon)
	return err
}

func (s *Store) DeleteWorkspace(ctx context.Context, id string) error {
	_, err := s.DB.Exec(ctx, `DELETE FROM workspaces WHERE id = $1`, id)
	return err
}

// Members

func (s *Store) AddWorkspaceMember(ctx context.Context, m *model.WorkspaceMember) error {
	query := `INSERT INTO workspace_members (id, workspace_id, user_id, role) VALUES ($1, $2, $3, $4)
		ON CONFLICT (workspace_id, user_id) DO UPDATE SET role = $4, updated_at = NOW()
		RETURNING joined_at, created_at, updated_at`
	return s.DB.QueryRow(ctx, query, m.ID, m.WorkspaceID, m.UserID, m.Role).
		Scan(&m.JoinedAt, &m.CreatedAt, &m.UpdatedAt)
}

func (s *Store) GetWorkspaceMembers(ctx context.Context, workspaceID string) ([]model.WorkspaceMember, error) {
	query := `SELECT wm.id, wm.workspace_id, wm.user_id, wm.role, wm.joined_at,
			u.email, u.full_name
		FROM workspace_members wm
		JOIN users u ON wm.user_id = u.id
		WHERE wm.workspace_id = $1
		ORDER BY wm.joined_at`
	rows, err := s.DB.Query(ctx, query, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var members []model.WorkspaceMember
	for rows.Next() {
		var m model.WorkspaceMember
		if err := rows.Scan(&m.ID, &m.WorkspaceID, &m.UserID, &m.Role, &m.JoinedAt, &m.Email, &m.FullName); err != nil {
			return nil, err
		}
		members = append(members, m)
	}
	return members, nil
}

func (s *Store) GetMemberRole(ctx context.Context, workspaceID, userID string) (string, error) {
	var role string
	err := s.DB.QueryRow(ctx,
		`SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2`,
		workspaceID, userID).Scan(&role)
	if err != nil {
		return "", fmt.Errorf("get member role: %w", err)
	}
	return role, nil
}

func (s *Store) RemoveWorkspaceMember(ctx context.Context, workspaceID, memberID string) error {
	_, err := s.DB.Exec(ctx,
		`DELETE FROM workspace_members WHERE workspace_id = $1 AND id = $2`, workspaceID, memberID)
	return err
}

func (s *Store) UpdateMemberRole(ctx context.Context, workspaceID, memberID, role string) error {
	_, err := s.DB.Exec(ctx,
		`UPDATE workspace_members SET role = $3, updated_at = NOW() WHERE workspace_id = $1 AND id = $2`,
		workspaceID, memberID, role)
	return err
}
