# Zava Deliveries

A sample **proof-of-delivery** application built with **React + Vite** on
**[Rayfin](https://www.npmjs.com/package/@microsoft/rayfin-cli)** and
**Microsoft Fabric**. Drivers log deliveries with photos and item conditions;
customers confirm receipt or report a problem — with a full **dispute →
resolution → re-confirmation** workflow.

It's designed to be **forked and deployed to your own Fabric tenant** as a
reference for building authenticated, data-backed apps on Fabric with Rayfin.

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)
&nbsp;License: MIT

> 📚 Docs: [Setup guide](docs/setup-guide.md) ·
> [Application documentation](docs/app-documentation.md) ·
> [Live demo guide](docs/demo-guide.md)

---

## Features

- 🔐 **Authenticated** (Fabric SSO) with **row-level access** — a delivery is
  visible only to its driver or its customer.
- 🚚 **Driver flow** — log deliveries, capture proof photos, record item
  conditions, advance status.
- 📦 **Customer flow** — confirm receipt with a rating, or report a problem.
- 🔁 **Dispute resolution** — driver resolves and re-sends; customer re-confirms
  (loops until validated).
- 🗄️ **MSSQL** data layer via Data API Builder, modeled with typed Rayfin
  entities.

## Tech stack

React 19 · React Router 7 · TypeScript 5 · Vite 7 · Tailwind CSS 4 ·
Rayfin 1.33 · Microsoft Fabric (Auth + MSSQL/DAB) · Vitest · ESLint

## Prerequisites

- **Node.js 20+** (see [.nvmrc](.nvmrc))
- A **Microsoft Fabric** workspace on a capacity that supports Rayfin
  AppBackends
- An account with permission to create items in that workspace

## Quickstart

```bash
# 1. Clone your fork
git clone <your-fork-url>
cd delivery-app

# 2. Install dependencies
npm install

# 3. Deploy the backend (auth + data + hosting) to YOUR Fabric workspace.
#    This is interactive on first run (Microsoft sign-in).
npx rayfin up

# 4. Run locally against your deployment
npm run dev          # http://localhost:5173
```

`rayfin up` provisions the services in your tenant, applies the database schema,
builds the SPA, and publishes it. The `dev`/`build` scripts automatically run
`rayfin env` to generate `.env.local` with your deployment's values — that file
is git-ignored and never shared.

> Preview what a deploy will do without making changes:
> ```bash
> npx rayfin up --dry-run
> ```

## Deploy to your own Fabric

This repo intentionally ships **no** tenant-specific configuration:

- `rayfin/.env`, `rayfin/.deployments.json`, and `.env.local` are git-ignored.
- `rayfin/rayfin.yml` keeps only `http://localhost:5173` as a redirect URI;
  `rayfin up` registers your deployed `*.webapp.fabricapps.net` URL
  automatically on first deploy.

So after forking, just run `npx rayfin up` and everything is created under your
own workspace. See [SECURITY.md](SECURITY.md) for the security model and secret
handling.

## Project structure

```text
├── rayfin/
│   ├── rayfin.yml            # Fabric service config (auth + data + hosting)
│   └── data/                 # Rayfin entities → MSSQL schema
│       ├── schema.ts         # Registers entities (type + `schema` array)
│       ├── Delivery.ts
│       ├── DeliveryItem.ts
│       └── DeliveryPhoto.ts
├── src/
│   ├── App.tsx               # Routes + auth gate
│   ├── components/           # AppShell, Badges, PhotoInput, StarRating, …
│   ├── pages/                # Driver* / Customer* + NewDeliveryPage
│   ├── hooks/AuthContext.tsx # useAuth()
│   └── services/
│       ├── deliveryService.ts   # Data access (CRUD + status transitions)
│       ├── deliveryTypes.ts     # DTOs + display metadata
│       ├── imageCompression.ts  # Client-side photo compression
│       ├── rayfinClient.ts      # Typed Rayfin client singleton
│       └── *AuthService.ts      # Mock (local) / Fabric (prod)
├── docs/                     # App + demo documentation
└── .github/                  # CI, Dependabot, issue/PR templates
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Deploy backend to Fabric + start local dev server |
| `npm run build` | Type-check + production bundle |
| `npm run lint` | Lint with ESLint |
| `npm run test` | Run unit tests with Vitest |
| `npm run rayfin:up` | Deploy the full app to Fabric |

## Contributing

Issues and PRs are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and our
[Code of Conduct](CODE_OF_CONDUCT.md). For security reports, see
[SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © Zava Deliveries authors

This is an independent sample project and is not an official Microsoft product.
"Microsoft Fabric" is a trademark of Microsoft.
