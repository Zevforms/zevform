-- Add dns_records JSONB column to workspace_domains for persisting ACM validation records
ALTER TABLE workspace_domains ADD COLUMN IF NOT EXISTS dns_records JSONB DEFAULT '[]'::jsonb;
