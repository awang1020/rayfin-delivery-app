# Contributing to Zava Deliveries

Thanks for your interest in contributing! This project is a sample
[Rayfin](https://www.npmjs.com/package/@microsoft/rayfin-cli) application that
runs on Microsoft Fabric. The goal is to be a clean, reusable reference that
others can fork and deploy to **their own** Fabric tenant.

## Prerequisites

- **Node.js 20+** (see [.nvmrc](.nvmrc))
- A **Microsoft Fabric** workspace on a capacity that supports Rayfin
  AppBackends (only required to actually deploy/run against live data)
- Git

## Getting started

```bash
git clone <your-fork-url>
cd delivery-app
npm install
```

To run against a live backend you must deploy the Rayfin services to your own
Fabric workspace first:

```bash
npx rayfin up          # provisions auth + data + static hosting in YOUR tenant
npm run dev            # http://localhost:5173
```

> The `dev`/`build` scripts run `rayfin env` automatically to generate
> `.env.local`. Never commit that file or anything under `rayfin/.env*`.

## Quality gates

Before opening a pull request, make sure all of these pass locally:

```bash
npm run lint     # ESLint (0 errors)
npm run test     # Vitest unit tests
npm run build    # tsc type-check + production bundle
```

CI runs the same checks (lint, type-check, test, bundle) on every pull request.

## Coding conventions

- **TypeScript strict**; no `any` unless unavoidable and justified.
- **TC39 decorators** for Rayfin entities — never enable
  `experimentalDecorators`.
- Keep the UI dumb: all data access goes through
  [`src/services/deliveryService.ts`](src/services/deliveryService.ts), never
  the Rayfin client directly from a component.
- Tailwind utility classes for styling; no new CSS files unless necessary.
- Follow the existing file/folder structure (`components/`, `pages/`,
  `services/`).
- Run Prettier-style formatting consistent with the existing code (2-space
  indent, single quotes, trailing commas).

## Data model changes

Editing entities under [`rayfin/data/`](rayfin/data/) changes the database
schema. After such a change you must redeploy with `npx rayfin up` to apply it.
Additive changes (new optional columns, new enum values) are non-destructive;
destructive changes require `--force` and may cause data loss.

## Commit & PR guidelines

- Use clear, imperative commit messages (e.g. `Add dispute resolution flow`).
  [Conventional Commits](https://www.conventionalcommits.org/) are welcome.
- Keep PRs focused and small where possible.
- Describe **what** changed and **why**; include screenshots for UI changes.
- Link related issues.

## Reporting bugs / requesting features

Use the GitHub issue templates. For security issues, do **not** open a public
issue — see [SECURITY.md](SECURITY.md).

By contributing, you agree that your contributions are licensed under the
project's [MIT License](LICENSE).
