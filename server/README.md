# ClientPulse HubSpot server foundation

For the complete production handoff sequence, see the [backend deployment checklist](DEPLOYMENT.md). The root [security policy](../SECURITY.md) explains secret handling and vulnerability reporting.

This folder contains the server-side integration foundation. It is intentionally
separate from the GitHub Pages frontend, which continues to run without backend
configuration.

## Implemented

- `hubspot/client.mjs`: read-only CRM v3 list methods for contacts, companies,
  and deals, including pagination, normalized API errors, a fixed official HubSpot API origin for bearer-token requests, and a configurable outbound request timeout (15 seconds by default).
- `hubspot/oauth.mjs`: authorization URL construction, authorization-code
  exchange, and refresh-token exchange. Credentials are supplied by trusted
  server-side callers and sent in form-encoded POST bodies with bounded request
  timeouts.
- `hubspot/routes.mjs`: framework-neutral connect, callback, and disconnect
  handlers. They require an injected real-user authenticator, atomic durable
  OAuth-state storage, and encrypted token storage; callback state is bound to
  the initiating user, and disconnect checks the application Origin.
- `hubspot/read-service.mjs`: per-user read service that decrypts credentials
  only on the server, refreshes expired access tokens, persists rotated
  credentials encrypted, and exposes read-only CRM list operations.
- `hubspot/integration.mjs`: composition factory that wires the PostgreSQL
  adapters, OAuth handlers, read service, and seven documented route handlers
  together when supplied with the host application's real authenticator.
- `hubspot/read-routes.mjs`: authenticated GET handlers for CRM contacts,
  companies, deals, and connection status. They validate pagination, disable
  caching, and return sanitized errors without provider credentials.
- `security/token-vault.mjs`: AES-256-GCM encryption/decryption helpers for
  secrets before durable server-side storage. Keep the encryption key outside
  the database.
- `security/oauth-state.mjs`: random, short-lived, single-use OAuth state.
  The included in-memory adapter is development-only; production must inject a
  shared store with an atomic consume operation.
- `security/session-cookie.mjs`: signed opaque session-cookie helpers with
  HttpOnly, SameSite=Lax, expiry, and Secure-by-default attributes.
- Node built-in tests cover API requests, OAuth request construction, token
  refresh and persistence, callback replay/ownership, encrypted token
  persistence, authenticated read endpoints, origin checks, state expiry,
  cookie signing, tampering, and invalid inputs.

- `storage/postgres-hubspot-store.mjs`: PostgreSQL-compatible durable adapters
  for single-use OAuth state and per-user encrypted token records. The state
  adapter consumes a digest with one atomic DELETE ... RETURNING statement.
- `storage/schema.sql`: minimal PostgreSQL schema for those records; apply it
  through the migration process of your chosen database provider. An expiry
  index supports periodic cleanup of expired OAuth-state rows.
- Storage adapter tests use a fake query interface and require no database
  connection or additional runtime dependency.

## PostgreSQL adapter setup

The adapters accept a node-postgres-compatible TLS-secured connection pool
with both `query(sql, values)` and `connect()` methods. The token store uses a
dedicated connection and transaction-scoped advisory lock while a refresh is
exchanged and persisted, so independent backend instances serialize refreshes
for the same user. Keep the HubSpot request timeout bounded (15 seconds by
default) because the database connection remains checked out during that
exchange. The application is responsible for constructing the pool, loading
secrets from the hosting environment,
and applying `storage/schema.sql`. No database driver or provider has been
selected or added.

Use `createHubSpotIntegration({ database: pool, authenticate, config })` to
compose the PostgreSQL adapters, OAuth handlers, read service, and route map.
The returned route map documents the exact method/path-to-handler wiring for
the host framework. The factory also exposes
`maintenance.cleanupExpiredOAuthStates()`; schedule it periodically in the
backend host to delete expired OAuth-state rows using the indexed expiry column. The optional `requestTimeoutMs` setting controls the
outbound HubSpot timeout; map `HUBSPOT_REQUEST_TIMEOUT_MS` from the backend
environment (default `15000`) and keep it within the validated 1,000–60,000 ms
range. The `authenticate` adapter must resolve a real, logged-in
application user on every request. The database must be private to the backend;
do not expose its connection string to the browser. The token adapter stores
only the encrypted envelope supplied by the OAuth handler. The encryption key
must remain separate from the database.

The token adapter's `get(userId)` method returns the encrypted record. The
`createHubSpotReadService` helper decrypts it only in server memory, refreshes
expired access tokens, and saves the rotated token envelope encrypted. Mount
`createHubSpotReadHandlers` behind the same real-user authentication system
as the OAuth routes. Suggested routes are GET
`/api/hubspot/status`, `/api/hubspot/contacts`,
`/api/hubspot/companies`, and `/api/hubspot/deals`. The handlers return
only CRM page data and connection metadata, never OAuth credentials.

## Not a live integration yet

These are tested building blocks, not a deployed or end-to-end OAuth service.
Still required:

- Mount the composed route map in an HTTPS Node backend and register the exact
  callback URI with HubSpot.
- A real application login system. A signed cookie alone does not identify or
  authenticate a person; bind each server-side session to an authenticated user.
- Production adapters for durable shared OAuth state, server-side sessions,
  and encrypted token storage.
- CSRF and origin checks on all state-changing endpoints (the disconnect
  handler already enforces the configured application Origin).
- Per-user HubSpot connection ownership and safe disconnect.
- Validate PostgreSQL advisory-lock behavior, pool sizing, transaction timeouts,
  and refresh-token rotation under concurrent load in the chosen hosting
  environment. The PostgreSQL adapter now serializes refreshes per user across
  backend instances; custom token stores must implement the optional
  `withRefreshLock(userId, operation)` contract to provide equivalent
  cross-instance coordination.
- Shared/distributed rate limiting and operational monitoring. Outbound HubSpot
  CRM and OAuth requests now use abortable timeouts (15 seconds by default,
  configurable from 1 to 60 seconds); host-level inbound request limits and
  monitoring still need to be configured.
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
