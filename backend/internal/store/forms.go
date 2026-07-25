package store

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/Zevform/zevform/backend/internal/model"
)

func (s *Store) CreateForm(ctx context.Context, f *model.Form) error {
	query := `INSERT INTO forms (id, user_id, workspace_id, title, slug, description, questions, settings, is_published)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING created_at, updated_at`
	return s.DB.QueryRow(ctx, query,
		f.ID, f.UserID, f.WorkspaceID, f.Title, f.Slug, f.Description,
		f.Questions, f.Settings, f.IsPublished,
	).Scan(&f.CreatedAt, &f.UpdatedAt)
}

func (s *Store) GetFormByID(ctx context.Context, id string) (*model.Form, error) {
	f := &model.Form{}
	query := `SELECT id, user_id, workspace_id, title, slug, description, questions, settings, is_published, created_at, updated_at
		FROM forms WHERE id = $1`
	err := s.DB.QueryRow(ctx, query, id).Scan(
		&f.ID, &f.UserID, &f.WorkspaceID, &f.Title, &f.Slug, &f.Description,
		&f.Questions, &f.Settings, &f.IsPublished,
		&f.CreatedAt, &f.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("get form: %w", err)
	}
	return f, nil
}

func (s *Store) GetFormBySlug(ctx context.Context, slug string) (*model.Form, error) {
	f := &model.Form{}
	query := `SELECT id, user_id, workspace_id, title, slug, description, questions, settings, is_published, created_at, updated_at
		FROM forms WHERE slug = $1`
	err := s.DB.QueryRow(ctx, query, slug).Scan(
		&f.ID, &f.UserID, &f.WorkspaceID, &f.Title, &f.Slug, &f.Description,
		&f.Questions, &f.Settings, &f.IsPublished,
		&f.CreatedAt, &f.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("get form by slug: %w", err)
	}
	return f, nil
}

func (s *Store) GetFormsByWorkspace(ctx context.Context, workspaceID string) ([]model.Form, error) {
	query := `SELECT id, user_id, workspace_id, title, slug, description, questions, settings, is_published, created_at, updated_at
		FROM forms WHERE workspace_id = $1 ORDER BY updated_at DESC`
	rows, err := s.DB.Query(ctx, query, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var forms []model.Form
	for rows.Next() {
		var f model.Form
		if err := rows.Scan(&f.ID, &f.UserID, &f.WorkspaceID, &f.Title, &f.Slug, &f.Description,
			&f.Questions, &f.Settings, &f.IsPublished, &f.CreatedAt, &f.UpdatedAt); err != nil {
			return nil, err
		}
		forms = append(forms, f)
	}
	return forms, nil
}

func (s *Store) UpdateForm(ctx context.Context, f *model.Form) error {
	query := `UPDATE forms SET title = $2, description = $3, questions = $4, settings = $5, is_published = $6, updated_at = NOW()
		WHERE id = $1`
	_, err := s.DB.Exec(ctx, query, f.ID, f.Title, f.Description, f.Questions, f.Settings, f.IsPublished)
	return err
}

func (s *Store) DeleteForm(ctx context.Context, id string) error {
	_, err := s.DB.Exec(ctx, `DELETE FROM forms WHERE id = $1`, id)
	return err
}

// Responses

func (s *Store) CreateResponse(ctx context.Context, r *model.Response) error {
	query := `INSERT INTO responses (id, form_id, answers, metadata) VALUES ($1, $2, $3, $4) RETURNING submitted_at`
	return s.DB.QueryRow(ctx, query, r.ID, r.FormID, r.Answers, r.Metadata).Scan(&r.SubmittedAt)
}

func (s *Store) GetResponsesByForm(ctx context.Context, formID string, limit, offset int) ([]model.Response, int, error) {
	var total int
	err := s.DB.QueryRow(ctx, `SELECT COUNT(*) FROM responses WHERE form_id = $1`, formID).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	query := `SELECT id, form_id, answers, submitted_at, metadata FROM responses
		WHERE form_id = $1 ORDER BY submitted_at DESC LIMIT $2 OFFSET $3`
	rows, err := s.DB.Query(ctx, query, formID, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var responses []model.Response
	for rows.Next() {
		var r model.Response
		if err := rows.Scan(&r.ID, &r.FormID, &r.Answers, &r.SubmittedAt, &r.Metadata); err != nil {
			return nil, 0, err
		}
		responses = append(responses, r)
	}
	return responses, total, nil
}

func (s *Store) DeleteResponse(ctx context.Context, id string) error {
	_, err := s.DB.Exec(ctx, `DELETE FROM responses WHERE id = $1`, id)
	return err
}

// Form views

func (s *Store) CreateFormView(ctx context.Context, v *model.FormView) error {
	query := `INSERT INTO form_views (id, form_id, visitor_id, ip_address, user_agent, referrer, country, device_type, started_form, completed_form, drop_off_question_id, time_spent_seconds, metadata)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`
	_, err := s.DB.Exec(ctx, query,
		v.ID, v.FormID, v.VisitorID, v.IPAddress, v.UserAgent,
		v.Referrer, v.Country, v.DeviceType, v.StartedForm, v.CompletedForm,
		v.DropOffQuestionID, v.TimeSpentSeconds, v.Metadata,
	)
	return err
}

type FormAnalytics struct {
	TotalViews     int            `json:"total_views"`
	UniqueVisitors int            `json:"unique_visitors"`
	TotalResponses int            `json:"total_responses"`
	CompletionRate float64        `json:"completion_rate"`
	ViewsByDate    map[string]int `json:"views_by_date"`
}

func (s *Store) GetFormAnalytics(ctx context.Context, formID string, days int) (*FormAnalytics, error) {
	a := &FormAnalytics{ViewsByDate: make(map[string]int)}

	// Total views & unique visitors
	err := s.DB.QueryRow(ctx, `SELECT COUNT(*), COUNT(DISTINCT visitor_id) FROM form_views
		WHERE form_id = $1 AND viewed_at > NOW() - make_interval(days => $2)`, formID, days).
		Scan(&a.TotalViews, &a.UniqueVisitors)
	if err != nil {
		return nil, err
	}

	// Total responses
	err = s.DB.QueryRow(ctx, `SELECT COUNT(*) FROM responses
		WHERE form_id = $1 AND submitted_at > NOW() - make_interval(days => $2)`, formID, days).
		Scan(&a.TotalResponses)
	if err != nil {
		return nil, err
	}

	if a.TotalViews > 0 {
		a.CompletionRate = float64(a.TotalResponses) / float64(a.TotalViews) * 100
	}

	// Views by date
	rows, err := s.DB.Query(ctx, `SELECT DATE(viewed_at)::text, COUNT(*) FROM form_views
		WHERE form_id = $1 AND viewed_at > NOW() - make_interval(days => $2)
		GROUP BY DATE(viewed_at) ORDER BY DATE(viewed_at)`, formID, days)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var date string
		var count int
		if err := rows.Scan(&date, &count); err != nil {
			return nil, err
		}
		a.ViewsByDate[date] = count
	}

	return a, nil
}

// CountAIFormsByUser counts forms created by AI for a user
func (s *Store) CountAIFormsByUser(ctx context.Context, userID string) (int, error) {
	var count int
	err := s.DB.QueryRow(ctx, `SELECT COUNT(*) FROM forms WHERE user_id = $1 AND settings->>'ai_generated' = 'true'`, userID).Scan(&count)
	return count, err
}

// GetFormsByUser returns forms created by a user
func (s *Store) GetFormsByUser(ctx context.Context, userID string) ([]model.Form, error) {
	query := `SELECT id, user_id, workspace_id, title, description, questions, settings, is_published, created_at, updated_at
		FROM forms WHERE user_id = $1 ORDER BY updated_at DESC`
	rows, err := s.DB.Query(ctx, query, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var forms []model.Form
	for rows.Next() {
		var f model.Form
		if err := rows.Scan(&f.ID, &f.UserID, &f.WorkspaceID, &f.Title, &f.Description,
			&f.Questions, &f.Settings, &f.IsPublished, &f.CreatedAt, &f.UpdatedAt); err != nil {
			return nil, err
		}
		forms = append(forms, f)
	}
	return forms, nil
}

// GetResponseCount returns total response count for a form
func (s *Store) GetResponseCount(ctx context.Context, formID string) (int, error) {
	var count int
	err := s.DB.QueryRow(ctx, `SELECT COUNT(*) FROM responses WHERE form_id = $1`, formID).Scan(&count)
	return count, err
}

// Unused import guard
var _ = json.RawMessage{}
