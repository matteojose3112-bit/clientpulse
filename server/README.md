# ClientPulse HubSpot server foundation

This folder contains the server-side integration foundation. It is intentionally
separate from the GitHub Pages frontend.

## Implemented

- `hubspot/client.mjs`: read-only CRM v3 list methods for contacts, companies,
  and deals, including pagination and normalized API errors.
- `hubspot/oauth.mjs`: authorization URL construction, authorization-code
  exchange, and refresh-token exchange. Credentials are supplied by trusted
  server-side callers and sent in form-encoded POST bodies.
- `security/token-vault.mjs`: AES-256-GCM encryption/decryption helpers for
  secrets before durable server-side storage. The encryption key must be kept
  separately from the encrypted database values.
- Node built-in tests cover API requests, OAuth request construction, token
  refresh, encryption round-trips, tampering, and invalid inputs.

## Not implemented yet

This is not a deployable/live OAuth integration. It does not yet include:
OAuth callback routes, single-use OAuth state storage, authenticated user
sessions, CSRF/origin protections, durable token persistence, per-user
connection ownership, scheduled token refresh, or deployment configuration.

## Security and deployment requirements

Before enabling a live connection:

1. Add short-lived, single-use OAuth state backed by a shared durable store.
2. Implement callback handling and bind the HubSpot connection to an
   authenticated application user.
3. Store encrypted access/refresh tokens in a managed database or durable
   storage. Keep the encryption key in the host's secret manager, not the DB.
4. Add authenticated sessions, CSRF/origin protections, and safe disconnect.
5. Request only read scopes for the CRM objects actually displayed.
6. Handle rate limits, request timeouts, token refresh races, and safe errors.
   Never log credentials or full sensitive CRM payloads.
7. Deploy behind HTTPS with the exact registered OAuth callback URL.

The existing GitHub Pages demo must continue to work without HubSpot
configuration. HubSpot records must remain distinct from illustrative customer
health scores; do not infer ClientPulse health from HubSpot lifecycle stage.

## Local checks

Run all existing and server-side tests with:

```sh
npm test
```

The server foundation uses Node built-ins and adds no runtime dependency.
