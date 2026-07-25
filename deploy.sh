#!/usr/bin/env bash
# =============================================================================
# Zevform — local deploy to AWS (no GitHub Actions)
# Builds Docker images locally, pushes to ECR, and rolls out to ECS.
# =============================================================================
# Usage:
#   ./deploy.sh              # deploy both backend and frontend
#   ./deploy.sh backend      # deploy backend only
#   ./deploy.sh frontend     # deploy frontend only
#
# Requirements: docker (with buildx), aws cli, jq, an AWS profile with access
# to your AWS account (region configurable via AWS_REGION).
# =============================================================================
set -euo pipefail

# ── Config ───────────────────────────────────────────────────────────────────
AWS_PROFILE="${AWS_PROFILE:-default}"
AWS_REGION="${AWS_REGION:-us-east-1}"
ECS_CLUSTER="zevform"
ACCOUNT_ID="$(aws sts get-caller-identity --profile "$AWS_PROFILE" --query Account --output text)"
REGISTRY="${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

# Build args baked into the frontend image (NEXT_PUBLIC_* must exist at build time)
NEXT_PUBLIC_API_URL="${NEXT_PUBLIC_API_URL:-https://api.zevform.com}"
NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL:-https://www.zevform.com}"
CENTRAL_LICENSE_KEY="${CENTRAL_LICENSE_KEY:-}"

ROOT="$(cd "$(dirname "$0")" && pwd)"
IMAGE_TAG="$(git -C "$ROOT" rev-parse HEAD 2>/dev/null || date +%Y%m%d%H%M%S)"

# Auto-load CENTRAL_LICENSE_KEY from frontend/.env.local if not already set
if [[ -z "$CENTRAL_LICENSE_KEY" && -f "$ROOT/frontend/.env.local" ]]; then
  CENTRAL_LICENSE_KEY="$(grep -E '^CENTRAL_LICENSE_KEY=' "$ROOT/frontend/.env.local" | head -1 | cut -d= -f2- | tr -d '"' || true)"
fi

# ── Helpers ──────────────────────────────────────────────────────────────────
log()  { printf '\033[1;36m→ %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

for bin in docker aws jq; do
  command -v "$bin" >/dev/null 2>&1 || die "$bin is required but not installed."
done

ecr_login() {
  log "Logging in to ECR ($REGISTRY)"
  aws ecr get-login-password --profile "$AWS_PROFILE" --region "$AWS_REGION" \
    | docker login --username AWS --password-stdin "$REGISTRY" >/dev/null
}

# build_and_push <name> <ecr-repo> <context-dir> <dockerfile>
# Builds a THIN image that only COPYs prebuilt artifacts — no emulated RUN steps,
# so cross-arch builds (arm64 host -> amd64 Fargate) are near-instant.
build_and_push() {
  local name="$1" repo="$2" ctx="$3" dockerfile="$4"
  local image_uri="${REGISTRY}/${repo}:${IMAGE_TAG}"
  local latest_uri="${REGISTRY}/${repo}:latest"

  log "[$name] Building thin image ${repo}:${IMAGE_TAG}"
  docker buildx build \
    --platform linux/amd64 \
    --file "$dockerfile" \
    --tag "$image_uri" \
    --tag "$latest_uri" \
    --push \
    "$ctx"
}

# rollout_service <name>  — renders a new task def with the freshly pushed image
# and performs a rolling ECS deploy.
rollout_service() {
  local name="$1"
  local image_uri="${REGISTRY}/${name}:${IMAGE_TAG}"

  log "[$name] Rendering new ECS task definition"
  local task_def
  task_def="$(aws ecs describe-task-definition \
    --profile "$AWS_PROFILE" --region "$AWS_REGION" \
    --task-definition "$name" \
    --query 'taskDefinition' --output json \
    | jq --arg IMG "$image_uri" --arg NAME "$name" '
        .containerDefinitions = (.containerDefinitions
          | map(if .name == $NAME then .image = $IMG else . end))
        | del(.taskDefinitionArn,.revision,.status,.registeredAt,.registeredBy,.requiresAttributes,.compatibilities)')"

  local new_arn
  new_arn="$(aws ecs register-task-definition \
    --profile "$AWS_PROFILE" --region "$AWS_REGION" \
    --cli-input-json "$task_def" \
    --query 'taskDefinition.taskDefinitionArn' --output text)"
  log "[$name] Registered $new_arn"

  log "[$name] Updating ECS service (rolling deploy)"
  aws ecs update-service \
    --profile "$AWS_PROFILE" --region "$AWS_REGION" \
    --cluster "$ECS_CLUSTER" --service "$name" \
    --task-definition "$new_arn" >/dev/null

  log "[$name] Waiting for service to stabilize..."
  aws ecs wait services-stable \
    --profile "$AWS_PROFILE" --region "$AWS_REGION" \
    --cluster "$ECS_CLUSTER" --services "$name"
  log "[$name] ✅ Deployed."
}

deploy_backend() {
  local name="zevform-backend"
  command -v go >/dev/null 2>&1 || die "go is required to build the backend."
  log "[$name] Cross-compiling Go binary (native, no emulation)"
  ( cd "$ROOT/backend" \
    && CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
       go build -trimpath -ldflags='-s -w' -o dist/server ./cmd/server )
  build_and_push "$name" "$name" "$ROOT/backend" "$ROOT/backend/Dockerfile.deploy"
  rollout_service "$name"
}

deploy_frontend() {
  local name="zevform-frontend"
  command -v bun >/dev/null 2>&1 || die "bun is required to build the frontend."
  log "[$name] Building Next.js (native, no emulation)"
  ( cd "$ROOT/frontend" \
    && [[ -d node_modules ]] || bun install --frozen-lockfile
    NEXT_TELEMETRY_DISABLED=1 \
    NEXT_PUBLIC_API_URL="$NEXT_PUBLIC_API_URL" \
    NEXT_PUBLIC_APP_URL="$NEXT_PUBLIC_APP_URL" \
    CENTRAL_LICENSE_KEY="$CENTRAL_LICENSE_KEY" \
      bun run build )
  build_and_push "$name" "$name" "$ROOT/frontend" "$ROOT/frontend/Dockerfile.deploy"
  rollout_service "$name"
}

# ── Main ─────────────────────────────────────────────────────────────────────
TARGET="${1:-all}"
log "Account $ACCOUNT_ID | region $AWS_REGION | tag $IMAGE_TAG | target $TARGET"
ecr_login

case "$TARGET" in
  backend)  deploy_backend ;;
  frontend) deploy_frontend ;;
  all)      deploy_backend; deploy_frontend ;;
  *)        die "Unknown target '$TARGET' (use: backend | frontend | all)" ;;
esac

log "All done."
