-- Add slug column to forms for short URLs
ALTER TABLE forms ADD COLUMN IF NOT EXISTS slug VARCHAR(8);

-- Generate slugs for existing forms that don't have one
UPDATE forms SET slug = LEFT(REPLACE(id::text, '-', ''), 8) WHERE slug IS NULL;

-- Make slug NOT NULL and UNIQUE after backfill
ALTER TABLE forms ALTER COLUMN slug SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_forms_slug ON forms(slug);
