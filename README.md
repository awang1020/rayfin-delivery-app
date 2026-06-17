# Zava Deliveries

A sample **proof-of-delivery** application built with **React + Vite** on
**[Rayfin](https://www.npmjs.com/package/@microsoft/rayfin-cli)** and
**Microsoft Fabric**. Drivers log deliveries with photos and item conditions;
customers confirm receipt or report a problem — with a full **dispute →
resolution → re-confirmation** workflow.

It's designed to be **forked and deployed to your own Fabric tenant** as a
reference for building authenticated, data-backed apps on Fabric with Rayfin.

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)

> 🧪 This is a **sample / test project** showing how to build and deploy an app
> with **Rayfin** on **Microsoft Fabric**. Not an official Microsoft product.

> 📚 Docs: [Setup guide](docs/setup-guide.md) ·
> [Application documentation](docs/app-documentation.md) ·
> [Live demo guide](docs/demo-guide.md)

---

## Screenshots

![Zava Deliveries — driver dashboard](docs/screenshots/driver-dashboard.png)

_Driver dashboard — status filters, plus item names and a photo thumbnail on each delivery card._

<!-- Add more screenshots here, e.g.:
  ![New delivery form](docs/screenshots/new-delivery.png)
  ![Customer confirmation](docs/screenshots/customer-confirm.png)
-->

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
- A **Microsoft Fabric** workspace **on a Fabric capacity** (Trial or paid)
- The **Fabric Apps (preview)** workload enabled by a tenant admin
- An account with permission to create items in that workspace

See [docs/setup-guide.md](docs/setup-guide.md) for the full step-by-step setup.

## Quickstart

```bash
# 1. Clone your fork
git clone <your-fork-url>
cd delivery-app

# 2. Install dependencies
npm install

# 3. Deploy the backend (auth + data + hosting) to YOUR Fabric workspace.
#    Interactive on first run (Microsoft sign-in). Target a capacity-backed
#    workspace explicitly instead of the default "My Workspace":
npx rayfin up --workspace-id <your-fabric-workspace-id>
#    (or: npx rayfin up --workspace "Workspace name")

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

### Choosing the target workspace

Nothing in the repo points to anyone else's workspace, so each person deploys
into **their own**. On first deploy, `rayfin up` falls back to the default
**“My Workspace”** unless you specify one — and since a Fabric data app
**requires a Fabric capacity**, you should target a capacity-backed workspace
explicitly:

```bash
npx rayfin up --workspace-id <your-fabric-workspace-id>
# or by name
npx rayfin up --workspace "Workspace name"
# or from the portal URL
npx rayfin up --workspace-uri https://app.fabric.microsoft.com/groups/<id>/list
```

The chosen workspace is recorded locally in `rayfin/.deployments.json`
(git-ignored) for subsequent deploys. See
[docs/setup-guide.md](docs/setup-guide.md) for the full prerequisites (capacity,
Fabric Apps preview workload) and [SECURITY.md](SECURITY.md) for the security
model.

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

## Documentation

- [Setup guide](docs/setup-guide.md) — deploy to your own Fabric, step by step
- [Application documentation](docs/app-documentation.md) — architecture, data
  model, and delivery lifecycle
- [Live demo guide](docs/demo-guide.md) — scripted walkthrough
- [SECURITY.md](SECURITY.md) — security model and secret handling
- **Rayfin** — [`@microsoft/rayfin-cli`](https://www.npmjs.com/package/@microsoft/rayfin-cli)
  (browse the bundled docs with `npx rayfin docs list` or
  `npx rayfin docs search "<topic>"`)
- **Microsoft Fabric** — [Fabric documentation](https://learn.microsoft.com/fabric/)

## About

This is an independent **sample / test project** demonstrating Rayfin on
Microsoft Fabric. It is not an official Microsoft product. "Microsoft Fabric" is
a trademark of Microsoft.
