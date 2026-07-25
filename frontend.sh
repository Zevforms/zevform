#!/usr/bin/env bash
# Run the Zevform frontend (Next.js) locally with bun.
set -euo pipefail

cd "$(dirname "$0")/frontend"

if [[ ! -f .env.local ]]; then
  echo "WARN: frontend/.env.local not found — /api proxy to the backend may be disabled."
  echo "      Copy frontend/.env.example to frontend/.env.local first."
fi

if ! command -v bun >/dev/null 2>&1; then
  echo "ERROR: bun is not installed. Install from https://bun.sh" >&2
  exit 1
fi

if [[ ! -d node_modules ]]; then
  echo "→ Installing dependencies (bun install)"
  bun install
fi

echo "→ Starting Zevform frontend on http://localhost:3000"
exec bun run dev
