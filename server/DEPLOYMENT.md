# Backend Deployment Checklist

This is a handoff document for activating the HubSpot server foundation. It is not a deployment recipe for a particular provider: no hosting, database, identity, or paid service has been selected.

**Current state:** implementation and automated tests are present; no production backend is deployed. The GitHub Pages frontend remains independent.

## 1. Choose the host environment

- [ ] Select a supported Node.js hosting environment with HTTPS, secret management, logs, health monitoring, and scheduled jobs.
- [ ] Select a private PostgreSQL service and a TLS-secured connection pool.
- [ ] Select a real application authentication/session provider.
- [ ] Confirm the runtime Node.js version is supported by the project's toolchain and deployment environment.

Do not deploy a public route handler with a placeholder authenticator or the development in-memory OAuth state store.

## 2. Configure secrets

Provide these values through the backend host's secret manager, not source control:

- HubSpot OAuth client ID and client secret
- Exact registered HubSpot callback URL
- Application origin used for origin validation
- A strong session/authentication secret required by the chosen host application
- A 32-byte token-encryption key in a supported encoding
- PostgreSQL connection string
- Optional `HUBSPOT_REQUEST_TIMEOUT_MS` (default 15000; allowed range 1000–60000)

The encryption key must be stored separately from the database. Never expose secrets through frontend `VITE_*` variables, browser bundles, logs, or API responses. The repository's `.env.example` is a placeholder reference only.

## 3. Prepare PostgreSQL

- [ ] Apply `server/storage/schema.sql` through the host application's migration process.
- [ ] Verify database TLS, private network access, least-privilege database credentials, backups, and restore procedures.
- [ ] Confirm the PostgreSQL pool provides both `query(sql, values)` and `connect()` methods compatible with node-postgres; the refresh lock requires a dedicated checked-out connection.
- [ ] Verify OAuth state rows and encrypted token envelopes persist across process restarts.
- [ ] Confirm plaintext OAuth tokens are never stored.

## 4. Implement authentication and mount routes

Create the integration with the host's database pool and a real `authenticate(request)` adapter. The adapter must return the authenticated application user identity on every request; a signed cookie by itself is not proof of user identity.

Mount the factory's method/path handlers exactly as documented:

| Method | Path |
|---|---|
| GET | `/api/hubspot/connect` |
| GET | `/api/hubspot/callback` |
| POST | `/api/hubspot/disconnect` |
| GET | `/api/hubspot/status` |
| GET | `/api/hubspot/contacts` |
| GET | `/api/hubspot/companies` |
| GET | `/api/hubspot/deals` |

- [ ] Apply authentication consistently to all user-specific routes.
- [ ] Verify OAuth state is single-use, expires, and is bound to the initiating user.
- [ ] Verify callback URL and allowed application origin configuration.
- [ ] Verify disconnect is protected against cross-origin requests.
- [ ] Confirm tokens and sensitive provider errors never appear in client responses or logs.
- [ ] Request only the HubSpot read scopes actually required.

## 5. Configure HubSpot

- [ ] Create a HubSpot developer app in the intended account.
- [ ] Register the exact HTTPS callback URI used by the deployed backend.
- [ ] Configure the minimum required CRM read scopes.
- [ ] Test connect, callback, token refresh, disconnect, and reconnect with a non-production account.
- [ ] Verify contact, company, and deal pagination and per-user isolation.

Do not treat HubSpot lifecycle stage as a ClientPulse health score. Keep external CRM records separate from the frontend's illustrative sample data until a deliberate product/data-mapping design is approved.

## 6. Operational controls

- [ ] Configure host-level inbound request/body limits and timeouts.
- [ ] Add shared rate limiting for authenticated users and OAuth endpoints.
- [ ] Add structured logs, error monitoring, and alerts without logging credentials or tokens.
- [ ] Schedule `integration.maintenance.cleanupExpiredOAuthStates()` and monitor failures.
- [ ] Verify transaction-scoped PostgreSQL advisory locks serialize refreshes for the same user across multiple backend instances. The token store holds a pool connection during the bounded HubSpot refresh request; size the pool and configure transaction/statement timeouts accordingly.
- [ ] Load-test concurrent refreshes and confirm the rotated refresh token is persisted once and reused by waiting instances.
- [ ] Define backup, restore, key rotation, incident response, and credential revocation procedures.

The built-in outbound HubSpot timeout protects against indefinitely stalled provider calls. It does not replace inbound request limits, shared rate limiting, or operational monitoring.

## 7. Release gate

Before enabling real users, complete a security review and end-to-end tests against the actual identity provider, database, hosting environment, and HubSpot developer app. Verify that one user cannot read, refresh, disconnect, or otherwise affect another user's HubSpot connection.

The frontend GitHub Pages demo should remain separate until the backend is deployed and its API contract, authentication, and data mapping are deliberately integrated.
