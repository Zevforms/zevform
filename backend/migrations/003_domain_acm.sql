-- Add ACM certificate management columns to workspace_domains
ALTER TABLE workspace_domains ADD COLUMN IF NOT EXISTS acm_certificate_arn TEXT DEFAULT '';
ALTER TABLE workspace_domains ADD COLUMN IF NOT EXISTS acm_status TEXT DEFAULT '';
ALTER TABLE workspace_domains ADD COLUMN IF NOT EXISTS cname_target TEXT DEFAULT '';
