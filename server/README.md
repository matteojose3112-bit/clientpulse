# ClientPulse HubSpot server foundation

This folder contains the server-side integration foundation. It is intentionally
separate from the GitHub Pages frontend, which continues to run without backend
configuration.

## Implemented

- `hubspot/client.mjs`: read-only CRM v3 list methods for contacts, companies,
  and deals, including pagination and normalized API errors.
- `hubspot/oauth.mjs`: authorization URL construction, authorization-code
  exchange, and refresh-token exchange. Credentials are supplied by trusted
  server-side callers and sent in form-encoded POST bodies.
- `hubspot/routes.mjs`: framework-neutral connect, callback, and disconnect
  handlers. They require an injected real-user authenticator, atomic durable
  OAuth-state storage, and encrypted token storage; callback state is bound to
  the initiating user, and disconnect checks the application Origin.
- `security/token-vault.mjs`: AES-256-GCM encryption/decryption helpers for
  secrets before durable server-side storage. Keep the encryption key outside
  the database.
- `security/oauth-state.mjs`: random, short-lived, single-use OAuth state.
  The included in-memory adapter is development-only; production must inject a
  shared store with an atomic consume operation.
- `security/session-cookie.mjs`: signed opaque session-cookie helpers with
  HttpOnly, SameSite=Lax, expiry, and Secure-by-default attributes.
- Node built-in tests cover API requests, OAuth request construction, token
  refresh, callback replay/ownership, encrypted token persistence, origin
  checks, state expiry, cookie signing, tampering, and invalid inputs.

- `storage/postgres-hubspot-store.mjs`: PostgreSQL-compatible durable adapters
  for single-use OAuth state and per-user encrypted token records. The state
  adapter consumes a digest with one atomic DELETE ... RETURNING statement.
- `storage/schema.sql`: minimal PostgreSQL schema for those records; apply it
  through the migration process of your chosen database provider.
- Storage adapter tests use a fake query interface and require no database
  connection or additional runtime dependency.

## PostgreSQL adapter setup

The adapters accept any database client with a `query(sql, values)` method
compatible with node-postgres. The application is responsible for constructing
a TLS-secured connection pool, loading secrets from the hosting environment,
and applying `storage/schema.sql`. No database driver or provider has been
selected or added.

Wire the adapters into `createHubSpotOAuthHandlers` as
`stateStore: createPostgresHubSpotStateStore(pool)` and
`tokenStore: createPostgresHubSpotTokenStore(pool)`. The database must be
private to the backend; do not expose its connection string to the browser.
The token adapter stores only the encrypted envelope supplied by the OAuth
handler. The encryption key must remain separate from the database.

The token adapter's `get(userId)` method returns the encrypted record. A
trusted server-side service must decrypt it with the token-vault helper and
refresh expired access tokens before making HubSpot API calls. Do not return
the decrypted credentials to the frontend.

## Not a live integration yet

These are tested building blocks, not a deployed or end-to-end OAuth service.
Still required:

- Mount the route handlers in an HTTPS Node backend and register the exact
  callback URI with HubSpot.
- A real application login system. A signed cookie alone does not identify or
  authenticate a person; bind each server-side session to an authenticated user.
- Production adapters for durable shared OAuth state, server-side sessions,
  and encrypted token storage.
- CSRF and origin checks on all state-changing endpoints (the disconnect
  handler already enforces the configured application Origin).
- Per-user HubSpot connection ownership and safe disconnect.
- Refresh-token rotation/race handling, rate limits, request timeouts, and safe
  error responses.
- Backend hosting over HTTPS and secret configuration.

Do not use the in-memory state store or process-local persistence in production.
Do not expose access tokens, refresh tokens, client secrets, or encryption keys
to browser code, frontend `VITE_*` variables, logs, or API responses.

## Data boundaries

Request only the read scopes for CRM objects actually displayed. HubSpot
records must remain distinct from ClientPulse's illustrative sample data.
Never infer ClientPulse customer health scores from HubSpot lifecycle stage.

## Local checks

Run all existing and server-side tests with:

```sh
npm test
```

The server foundation uses Node built-ins and adds no runtime dependency.
