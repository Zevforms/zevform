<div align="center">
  <img src="./frontend/public/logo.svg" alt="Zevform" width="60" height="60" />
  <h1>Zevform</h1>
  <p><strong>The open-source, AI-first form builder. Forms for humans. API for agents.</strong></p>
  <p>Describe your form in plain English — AI builds it instantly. No drag-and-drop needed.</p>

  <br />

  <a href="https://zevform.com">Website</a> · <a href="https://zevform.com/pricing">Pricing</a> · <a href="https://docs.zevform.com">Docs</a> · <a href="./SELF_HOSTING.md">Self-Hosting</a> · <a href="./ROADMAP.md">Roadmap</a>

  <br /><br />

  <a href="https://github.com/Zevforms/zevform/actions/workflows/ci.yml"><img src="https://github.com/Zevforms/zevform/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-blue" alt="License: AGPL-3.0" /></a>
  <a href="https://github.com/Zevforms/zevform/stargazers"><img src="https://img.shields.io/github/stars/Zevforms/zevform?style=flat" alt="GitHub stars" /></a>
  <a href="https://github.com/Zevforms/zevform/blob/main/CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg" alt="PRs welcome" /></a>

  <br /><br />

  <img src="./frontend/public/heroimage.png" alt="Zevform Dashboard" width="100%" style="border-radius: 16px;" />
</div>

<br />

## Features

- **AI-Powered Builder** — Describe your form in plain English, AI generates it in seconds
- **Beautiful Themes** — 100+ Google Fonts, custom colors, backgrounds, and button styles
- **Smart Analytics** — AI-powered insights on responses, drop-offs, and completion trends
- **Custom Domains** — Host forms on your own domain for a fully branded experience
- **Agentic API** — Let AI agents create, manage, and analyze forms programmatically
- **Integrations** — Google Sheets, Notion, Slack, Discord, Webhooks, and more
- **File Uploads** — Accept files with drag-and-drop support
- **Logic & Branching** — Show/hide questions based on previous answers
- **Answer Piping** — Reference earlier answers in later questions
- **Partial Submissions** — Capture incomplete responses automatically
- **Team Workspaces** — Collaborate with your team on forms

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| Styling | Tailwind CSS v4, HeroUI v3 |
| Backend | Go (net/http), JWT auth |
| Database | PostgreSQL |
| AI | Anthropic Claude |
| Email | ZeptoMail (SMTP fallback) |
| Storage | S3-compatible object storage |
| Icons | Central Icons |

## Getting Started

### Self-host with Docker (fastest)

```bash
git clone https://github.com/Zevforms/zevform.git
cd zevform
docker compose up -d
```

Open [http://localhost:3000](http://localhost:3000). Migrations run automatically. See [SELF_HOSTING.md](./SELF_HOSTING.md) for production configuration.

### Local development

#### Prerequisites

- [Go](https://go.dev) 1.22+
- [Bun](https://bun.sh)
- PostgreSQL 15+

#### Backend

```bash
cd backend
cp .env.example .env          # fill in DATABASE_URL, JWT_SECRET, etc.
psql "$DATABASE_URL" -f migrations/001_initial.sql   # apply migrations in order
go run ./cmd/server
```

#### Frontend

```bash
cd frontend
cp .env.example .env.local    # point NEXT_PUBLIC_API_URL at the backend
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Project Structure

```
backend/
├── cmd/server/        # Entrypoint
├── internal/
│   ├── auth/          # JWT
│   ├── config/        # Env config
│   ├── email/         # ZeptoMail + SMTP
│   ├── handler/       # HTTP handlers (forms, AI, billing, v1 API, ...)
│   ├── middleware/    # Auth + API key middleware
│   ├── model/         # Domain models
│   └── store/         # PostgreSQL data access
└── migrations/        # SQL migrations

frontend/
├── src/
│   ├── app/           # Next.js App Router (website + app)
│   ├── components/
│   │   ├── website/   # Marketing site
│   │   ├── app/       # Dashboard, form builder, viewer, analytics
│   │   └── ui/        # HeroUI adapters
│   ├── hooks/
│   ├── lib/
│   ├── store/         # Zustand stores
│   └── types/
└── docs/              # Documentation (MDX)
```

## Deployment

Docker images for both services are provided (`backend/Dockerfile`, `frontend/Dockerfile`). Any container platform works — see [deploy.sh](./deploy.sh) for an example ECS/ECR rollout script.

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md) to get started.

## License

Zevform is open source under the [AGPL-3.0](./LICENSE) license.

---

<div align="center">
  <sub>Built with care by the Zevform team.</sub>
</div>
