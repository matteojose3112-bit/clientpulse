# ClientPulse HubSpot server foundation

This folder contains the first server-side integration layer for HubSpot. It is
intentionally separate from the GitHub Pages frontend.

## Current implementation

- `hubspot/client.mjs` provides read-only list methods for contacts, companies,
  and deals using HubSpot CRM API v3.
- Access tokens are accepted only by the server-side client factory.
- Requests use the Authorization header; tokens are never placed in URLs.
- Results preserve HubSpot record properties and pagination cursors.
- API errors retain their HTTP status for safe handling by a future route layer.

## Not implemented yet

OAuth authorization, callback handling, token refresh, encrypted token
persistence, user sessions, API routes, and deployment are not implemented.
Do not treat this foundation as a deployable integration yet.

## Security and deployment requirements

Before enabling a live connection, add:

1. OAuth authorization-code flow with short-lived, single-use state.
2. Server-side token exchange and refresh; never expose client secrets or
   access/refresh tokens to the browser.
3. Encrypted token persistence using a managed database or durable storage.
   Do not rely on an ephemeral application filesystem for production tokens.
4. Authenticated application sessions, CSRF/origin protections, and per-user
   HubSpot connection ownership.
5. Read-only least-privilege OAuth scopes for the CRM objects actually shown.
6. Rate-limit handling, safe error responses, request timeouts, and audit logs
   that never contain credentials or full sensitive CRM payloads.
7. A production host with HTTPS and a registered OAuth callback URL.

The existing GitHub Pages demo must continue to work without HubSpot
configuration. The integration should be presented as optional and should not
alter the demo's illustrative customer health scores.

## Local checks

Run the server-client tests with:

```sh
node --test server/hubspot/client.test.mjs
```

The client uses Node's built-in Fetch API and does not add a runtime dependency.
