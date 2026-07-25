# Zevform Roadmap

This roadmap is directional, not a promise. Vote with 👍 on linked issues — community demand moves things up.

## Now

- [ ] One-command self-hosting polish (docker-compose, auto-migrations)
- [ ] Contributor CI (build, vet, test, secrets scan, CodeQL)
- [ ] Versioned releases with prebuilt Docker images on GHCR

## Next

- [ ] TypeScript SDK for the v1 API
- [ ] Python SDK
- [ ] **MCP server** — let AI agents create forms, fetch responses, and subscribe to webhooks natively
- [ ] Playwright E2E smoke suite (create → publish → submit → view response)
- [ ] Prometheus metrics endpoint
- [ ] More integrations: Zapier, Make, Airtable

## Later

- [ ] Enterprise (`ee/`): SSO/SAML, SCIM, audit logs, advanced roles
- [ ] Multi-language forms
- [ ] Response quotas & scheduling
- [ ] Self-serve data export/import between instances
- [ ] Plugin system for custom question types

## Done

- [x] AI form generation (Anthropic Claude)
- [x] AI response insights & analytics funnel
- [x] Custom domains with automatic TLS
- [x] v1 REST API with API keys + webhooks
- [x] Google Sheets, Notion, Slack, Discord integrations
- [x] Team workspaces & invitations
- [x] Open source under AGPL-3.0
