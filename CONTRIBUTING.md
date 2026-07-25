# Contributing to Zevform

Thanks for your interest in contributing!

## Development Setup

See the [Getting Started](./README.md#getting-started) section of the README for backend and frontend setup.

- **Frontend**: use `bun` (not npm/yarn/pnpm). Verify with `bun run build` before submitting.
- **Backend**: standard Go tooling. Verify with `go build ./...` from `backend/`.

## Guidelines

- **UI components**: use [HeroUI v3](https://v3.heroui.com) components only. Shared adapters live in `frontend/src/components/ui/`.
- **Database changes**: add a new numbered migration in `backend/migrations/` — never edit existing migrations.
- **Commits**: keep them focused; use a short imperative subject line (e.g. `fix: form slug collision on duplicate`).

## Submitting Changes

1. Fork the repo and create a branch from `main`.
2. Make your changes and ensure both builds pass.
3. Open a pull request describing what and why.

## Reporting Issues

- **Bugs / feature requests**: open a GitHub issue with reproduction steps.
- **Security vulnerabilities**: please do NOT open a public issue — email security@zevform.com instead.
