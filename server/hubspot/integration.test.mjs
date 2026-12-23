import test from "node:test";
import assert from "node:assert/strict";
import { createHubSpotIntegration } from "./integration.mjs";

const config = {
  clientId: "client-id",
  clientSecret: "client-secret",
  redirectUri: "https://api.example.test/api/hubspot/callback",
  scopes: "crm.objects.contacts.read",
  tokenEncryptionKey: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  successRedirect: "https://app.example.test/settings/integrations",
  failureRedirect: "https://app.example.test/settings/integrations",
  appOrigin: "https://app.example.test",
};

test("composes OAuth and read handlers with the expected backend route map", async () => {
  const integration = createHubSpotIntegration({
    database: { async query() { throw new Error("Unauthenticated request must not query storage."); } },
    authenticate: async () => null,
    config,
    fetchImpl: async () => { throw new Error("Unauthenticated request must not call HubSpot."); },
  });

  assert.deepEqual(Object.keys(integration.routes), [
    "GET /api/hubspot/connect",
    "GET /api/hubspot/callback",
    "POST /api/hubspot/disconnect",
    "GET /api/hubspot/status",
    "GET /api/hubspot/contacts",
    "GET /api/hubspot/companies",
    "GET /api/hubspot/deals",
  ]);
  const response = await integration.routes["GET /api/hubspot/connect"](
    new Request("https://api.example.test/api/hubspot/connect"),
  );
  assert.equal(response.status, 401);
});

test("requires an explicit application authentication adapter", () => {
  assert.throws(
    () => createHubSpotIntegration({
      database: { query() {} },
      config,
    }),
    /authenticate/,
  );
});

test("requires a PostgreSQL-compatible query adapter", () => {
  assert.throws(
    () => createHubSpotIntegration({
      database: {},
      authenticate: async () => ({ userId: "user-1" }),
      config,
    }),
    /database query adapter/,
  );
});


test("validates the shared outbound request timeout during composition", () => {
  assert.throws(
    () => createHubSpotIntegration({
      database: { query() {} },
      authenticate: async () => ({ userId: "user-1" }),
      config,
      requestTimeoutMs: 0,
    }),
    /between 1 second and 60 seconds/,
  );
});


test("exposes an expired OAuth-state cleanup task for scheduled maintenance", async () => {
  let query;
  const integration = createHubSpotIntegration({
    database: {
      async query(sql, values) {
        query = { sql, values };
        return { rowCount: 2, rows: [] };
      },
    },
    authenticate: async () => ({ userId: "user-1" }),
    config,
    now: () => 1_900_000_000_000,
  });
  assert.equal(await integration.maintenance.cleanupExpiredOAuthStates(), 2);
  assert.match(query.sql, /DELETE FROM clientpulse_hubspot_oauth_states/);
  assert.deepEqual(query.values, [1_900_000_000_000]);
});
