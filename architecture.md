# Zevform Architecture

A modern, Typeform-like form builder. Next.js frontend, Go backend, PostgreSQL, deployed on AWS.

## Tech Stack

| Layer | Technology |
| ----- | ---------- |
| Frontend | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5 |
| UI | HeroUI v3, Tailwind CSS 4, Central Icons |
| State | Zustand |
| Backend | Go (net/http), JWT auth |
| Database | PostgreSQL |
| AI | Anthropic Claude |
| Email | ZeptoMail (SMTP fallback) |
| File storage | S3 |
| Charts | Recharts |

## System Overview

```
                        ┌──────────────────────┐
   Browser ───────────▶ │  Next.js frontend    │
                        │  (marketing + app)   │
                        └──────────┬───────────┘
                                   │ REST (JSON)
                        ┌──────────▼───────────┐
   AI agents ─────────▶ │  Go backend API      │──▶ Anthropic (AI generation/insights)
   (API keys, /v1)      │  (auth, forms,       │──▶ ZeptoMail (transactional email)
                        │  responses, billing) │──▶ S3 (file uploads)
                        └──────────┬───────────┘──▶ Webhooks / integrations
                                   │
                        ┌──────────▼───────────┐
                        │  PostgreSQL          │
                        └──────────────────────┘
```

## Backend (`backend/`)

```
cmd/server/            # Entrypoint, routing
internal/
├── auth/              # JWT issue/verify
├── config/            # Env-driven configuration
├── email/             # ZeptoMail client + SMTP fallback + templates
├── handler/           # HTTP handlers
│   ├── forms.go       # Form CRUD, publishing, slugs
│   ├── ai.go          # AI form generation + insights
│   ├── analytics.go   # Views, funnel, drop-off tracking
│   ├── v1api.go       # Public API for agents (API-key auth)
│   ├── webhooks.go    # Outbound webhooks + integrations
│   ├── billing.go     # Plans + credits
│   ├── domains.go     # Custom domains (ACM + DNS verification)
│   └── ...            # auth, workspaces, invitations, uploads, oauth
├── middleware/        # JWT + API-key middleware
├── model/             # Domain models
└── store/             # PostgreSQL data access
migrations/            # Numbered SQL migrations (apply in order)
```

### Auth

- **App**: email/password + OAuth → JWT (bearer token)
- **Public API (`/v1`)**: per-workspace API keys (`zf_...`)

## Frontend (`frontend/src/`)

```
app/
├── (website)/         # Marketing pages (home, pricing, about, ...)
└── ...                # App routes (dashboard, editor, form viewer)
components/
├── website/           # Marketing components
├── app/               # Dashboard, form-builder, form-viewer, analytics, ...
└── ui/                # Shared HeroUI adapters
hooks/  lib/  store/  types/
```

- Form viewer renders published forms (custom themes, logic, answer piping) and posts submissions to the backend.
- Custom domains are routed via [proxy.ts](frontend/src/proxy.ts) middleware.

## Deployment

- Both services ship as Docker images (`Dockerfile` for CI, `Dockerfile.deploy` for local native cross-compile builds).
- Example AWS rollout: ECR + ECS Fargate behind an ALB, CloudFront for the frontend — see [deploy.sh](deploy.sh) and `.github/workflows/`.
- Configuration is entirely env-driven; see `backend/.env.example` and `frontend/.env.example`.
