# Self-Hosting Zevform

Run the full Zevform stack (PostgreSQL + Go API + Next.js app) on your own infrastructure.

## Quick start (docker-compose)

```bash
git clone https://github.com/Zevforms/zevform.git
cd zevform
docker compose up -d
```

That's it. Migrations run automatically on startup.

- App: http://localhost:3000
- API: http://localhost:8080 (health check at `/health`)

## Configuration

Set variables in a `.env` file next to `docker-compose.yml` (or export them). The defaults work for a local evaluation; for production you **must** change:

| Variable | Required | Description |
|----------|----------|-------------|
| `JWT_SECRET` | **Yes** | Long random string for signing auth tokens |
| `APP_URL` | Yes | Public URL of the frontend (used in emails/links) |
| `NEXT_PUBLIC_API_URL` | Yes | Public URL of the backend API (build arg) |
| `NEXT_PUBLIC_APP_URL` | Yes | Public URL of the frontend (build arg) |
| `ANTHROPIC_API_KEY` | For AI features | Claude API key for AI form generation & insights |
| `ZEPTOMAIL_API_KEY` | For emails | Transactional email (SMTP fallback available) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | For Google OAuth | Social login |

The complete list of backend options is documented in [backend/.env.example](./backend/.env.example) and frontend options in [frontend/.env.example](./frontend/.env.example).

> `NEXT_PUBLIC_*` values are baked in at **build time**. If you change them, rebuild the frontend image: `docker compose build frontend`.

## Production notes

- **Database**: point `DATABASE_URL` at a managed PostgreSQL (RDS, Cloud SQL, Neon, ...) instead of the bundled container. Use `sslmode=require`.
- **Migrations**: `AUTO_MIGRATE=true` applies pending files from `backend/migrations/` on startup, tracked in a `schema_migrations` table. Disable it and run migrations manually if you prefer controlled rollouts.
- **TLS / reverse proxy**: terminate TLS in front (Caddy, nginx, an ALB, or Cloudflare) and forward to ports 3000/8080.
- **File uploads**: configure the S3-compatible storage variables to enable uploads.
- **Scaling**: both services are stateless — run multiple replicas behind a load balancer; state lives in PostgreSQL and object storage.

## Updating

```bash
git pull
docker compose build
docker compose up -d
```

Pending migrations are applied automatically on backend startup.

## Getting help

- [GitHub Discussions](https://github.com/Zevforms/zevform/discussions) for questions
- [Issues](https://github.com/Zevforms/zevform/issues) for bugs
