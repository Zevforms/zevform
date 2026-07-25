package store

import (
	"context"
	"encoding/json"

	"github.com/Zevform/zevform/backend/internal/model"
)

func (s *Store) CreateDomain(ctx context.Context, d *model.WorkspaceDomain) error {
	dnsRecords, _ := json.Marshal(d.DNSRecords)
	if d.DNSRecords == nil {
		dnsRecords = []byte("[]")
	}
	return s.DB.QueryRow(ctx, `
		INSERT INTO workspace_domains (workspace_id, domain, verification_token, status, created_by, acm_certificate_arn, acm_status, cname_target, dns_records)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id, created_at`,
		d.WorkspaceID, d.Domain, d.VerificationToken, d.Status, d.CreatedBy, d.ACMCertificateARN, d.ACMStatus, d.CNAMETarget, dnsRecords,
	).Scan(&d.ID, &d.CreatedAt)
}

func (s *Store) GetDomainsByWorkspace(ctx context.Context, workspaceID string) ([]model.WorkspaceDomain, error) {
	rows, err := s.DB.Query(ctx, `
		SELECT id, workspace_id, domain, status, created_at, verified_at, acm_certificate_arn, acm_status, cname_target
		FROM workspace_domains WHERE workspace_id = $1 ORDER BY created_at DESC`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var domains []model.WorkspaceDomain
	for rows.Next() {
		var d model.WorkspaceDomain
		if err := rows.Scan(&d.ID, &d.WorkspaceID, &d.Domain, &d.Status, &d.CreatedAt, &d.VerifiedAt,
			&d.ACMCertificateARN, &d.ACMStatus, &d.CNAMETarget); err != nil {
			return nil, err
		}
		domains = append(domains, d)
	}
	return domains, nil
}

func (s *Store) GetDomainByID(ctx context.Context, domainID string) (*model.WorkspaceDomain, error) {
	var d model.WorkspaceDomain
	var dnsRecords []byte
	err := s.DB.QueryRow(ctx, `
		SELECT id, workspace_id, domain, verification_token, status, created_by, created_at, verified_at,
			last_verified_at, favicon, meta_title, meta_description, meta_image, search_indexing, code_injection,
			acm_certificate_arn, acm_status, cname_target, dns_records
		FROM workspace_domains WHERE id = $1`, domainID).
		Scan(&d.ID, &d.WorkspaceID, &d.Domain, &d.VerificationToken, &d.Status, &d.CreatedBy,
			&d.CreatedAt, &d.VerifiedAt, &d.LastVerifiedAt, &d.Favicon, &d.MetaTitle, &d.MetaDescription,
			&d.MetaImage, &d.SearchIndexing, &d.CodeInjection, &d.ACMCertificateARN, &d.ACMStatus, &d.CNAMETarget,
			&dnsRecords)
	if err != nil {
		return nil, err
	}
	if len(dnsRecords) > 0 {
		json.Unmarshal(dnsRecords, &d.DNSRecords)
	}
	return &d, nil
}

func (s *Store) UpdateDomain(ctx context.Context, d *model.WorkspaceDomain) error {
	dnsRecords, _ := json.Marshal(d.DNSRecords)
	if d.DNSRecords == nil {
		dnsRecords = []byte("[]")
	}
	_, err := s.DB.Exec(ctx, `
		UPDATE workspace_domains SET
			status = $2, verified_at = $3, last_verified_at = $4, favicon = $5, meta_title = $6,
			meta_description = $7, meta_image = $8, search_indexing = $9, code_injection = $10,
			acm_certificate_arn = $11, acm_status = $12, cname_target = $13, dns_records = $14
		WHERE id = $1`,
		d.ID, d.Status, d.VerifiedAt, d.LastVerifiedAt, d.Favicon, d.MetaTitle,
		d.MetaDescription, d.MetaImage, d.SearchIndexing, d.CodeInjection,
		d.ACMCertificateARN, d.ACMStatus, d.CNAMETarget, dnsRecords)
	return err
}

func (s *Store) DeleteDomain(ctx context.Context, domainID string) error {
	_, err := s.DB.Exec(ctx, `DELETE FROM workspace_domains WHERE id = $1`, domainID)
	return err
}

// Domain URLs
func (s *Store) CreateDomainURL(ctx context.Context, u *model.DomainURL) error {
	return s.DB.QueryRow(ctx, `
		INSERT INTO domain_urls (domain_id, form_id, slug, is_default, meta_title, meta_description, meta_image, user_id)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING id, created_at, updated_at`,
		u.DomainID, u.FormID, u.Slug, u.IsDefault, u.MetaTitle, u.MetaDescription, u.MetaImage, u.UserID,
	).Scan(&u.ID, &u.CreatedAt, &u.UpdatedAt)
}

func (s *Store) GetDomainURLsByDomain(ctx context.Context, domainID string) ([]model.DomainURL, error) {
	rows, err := s.DB.Query(ctx, `
		SELECT id, domain_id, form_id, slug, is_default, meta_title, meta_description, meta_image, user_id, created_at, updated_at
		FROM domain_urls WHERE domain_id = $1 ORDER BY created_at DESC`, domainID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var urls []model.DomainURL
	for rows.Next() {
		var u model.DomainURL
		if err := rows.Scan(&u.ID, &u.DomainID, &u.FormID, &u.Slug, &u.IsDefault, &u.MetaTitle, &u.MetaDescription,
			&u.MetaImage, &u.UserID, &u.CreatedAt, &u.UpdatedAt); err != nil {
			return nil, err
		}
		urls = append(urls, u)
	}
	return urls, nil
}

func (s *Store) UpdateDomainURL(ctx context.Context, u *model.DomainURL) error {
	_, err := s.DB.Exec(ctx, `
		UPDATE domain_urls SET slug = $2, is_default = $3, meta_title = $4, meta_description = $5, meta_image = $6, updated_at = NOW()
		WHERE id = $1`, u.ID, u.Slug, u.IsDefault, u.MetaTitle, u.MetaDescription, u.MetaImage)
	return err
}

func (s *Store) DeleteDomainURL(ctx context.Context, urlID string) error {
	_, err := s.DB.Exec(ctx, `DELETE FROM domain_urls WHERE id = $1`, urlID)
	return err
}

// Internal lookup methods for subdomain/custom domain resolution
func (s *Store) GetDomainBySubdomain(ctx context.Context, slug string) (*model.WorkspaceDomain, error) {
	var d model.WorkspaceDomain
	err := s.DB.QueryRow(ctx, `
		SELECT id, workspace_id, domain, status, created_at
		FROM workspace_domains
		WHERE domain = $1 AND status = 'verified'`,
		slug+".zevform.com",
	).Scan(&d.ID, &d.WorkspaceID, &d.Domain, &d.Status, &d.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &d, nil
}

func (s *Store) GetDomainByCustomDomain(ctx context.Context, domain string) (*model.WorkspaceDomain, error) {
	var d model.WorkspaceDomain
	err := s.DB.QueryRow(ctx, `
		SELECT id, workspace_id, domain, status, created_at
		FROM workspace_domains
		WHERE domain = $1 AND status = 'verified'`,
		domain,
	).Scan(&d.ID, &d.WorkspaceID, &d.Domain, &d.Status, &d.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &d, nil
}
