# Security Policy

## Reporting a vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, use **GitHub's private vulnerability reporting** (the *Security* tab →
*Report a vulnerability*) on this repository, or email the maintainers at
`<add-a-contact-email>`.

Please include:

- A description of the issue and its impact
- Steps to reproduce or a proof of concept
- Affected version / commit

You can expect an initial acknowledgement within a few business days.

## Security model

This app relies on Microsoft Fabric / Rayfin for authentication and
authorization. Key points reviewers and deployers should understand:

- **Authentication is required everywhere.** There is no anonymous data access;
  both drivers and customers must sign in (Fabric SSO in production).
- **Row-level access policy.** Every entity (`Delivery`, `DeliveryItem`,
  `DeliveryPhoto`) is protected by:

  ```ts
  policy: (claims, item) =>
    claims.sub.eq(item.driver_id).or(claims.email.eq(item.customer_email))
  ```

  A record is only readable/writable by the driver who created it (`claims.sub`)
  or the customer it is addressed to (`claims.email`).
- **Input is treated as untrusted.** Data flows through the typed Rayfin client
  / Data API Builder (parameterized GraphQL), not string-concatenated SQL.
- **Photos** are user-supplied images compressed client-side and stored as data
  URLs; they are rendered via `<img>` only (never injected as HTML).

## Secrets & configuration

- **Never commit** `rayfin/.env*`, `rayfin/.deployments.json`, or any
  `*.local` file — they are git-ignored and contain per-deployment values.
- `VITE_RAYFIN_PUBLISHABLE_KEY` is a **client-side publishable key** embedded in
  the built SPA by design. It is not a server secret, but it is specific to your
  deployment — rotate it via Fabric/Rayfin if needed.
- Tenant, workspace, and item IDs are deployment-specific. Treat them as
  configuration, not as code to be shared in a public template.
- After forking, run `rayfin up` against **your own** Fabric workspace; do not
  reuse another deployment's identifiers or redirect URIs.

## Dependencies

- Dependencies are kept up to date via Dependabot (see
  [.github/dependabot.yml](.github/dependabot.yml)).
- Run `npm audit` periodically and before releases.
