#!/usr/bin/env bash
# Run the Zevform backend (Go API) locally.
set -euo pipefail

cd "$(dirname "$0")/backend"

if [[ ! -f .env ]]; then
  echo "ERROR: backend/.env not found. Copy backend/.env.example to backend/.env first." >&2
  exit 1
fi

echo "→ Starting Zevform backend on http://localhost:8080"
exec go run ./cmd/server
