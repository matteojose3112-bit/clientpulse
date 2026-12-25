import test from "node:test";
import assert from "node:assert/strict";
import { createHubSpotIntegration } from "./integration.mjs";
import { decryptSecret } from "../security/token-vault.mjs";

const KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const config = {
  clientId: "client-id",
  clientSecret: "client-secret",
  redirectUri: "https://api.example.test/api/hubspot/callback",
  scopes: "crm.objects.contacts.read",
  tokenEncryptionKey: KEY,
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

test("completes the composed OAuth-to-read-to-disconnect flow with isolated test adapters", async () => {
  const stateRows = new Map();
  const tokenRows = new Map();
  const dbCalls = [];
  const database = {
    async query(sql, values = []) {
      dbCalls.push({ sql, values });
      if (sql.includes("INSERT INTO clientpulse_hubspot_oauth_states")) {
        stateRows.set(values[0], { user_id: values[1], expires_at_ms: values[2] });
        return { rowCount: 1, rows: [] };
      }
      if (sql.includes("DELETE FROM clientpulse_hubspot_oauth_states") && sql.includes("RETURNING")) {
        const row = stateRows.get(values[0]);
        stateRows.delete(values[0]);
        return { rowCount: row ? 1 : 0, rows: row ? [row] : [] };
      }
      if (sql.includes("INSERT INTO clientpulse_hubspot_tokens")) {
        tokenRows.set(values[0], {
          encrypted_tokens: values[1],
          expires_at_ms: values[2],
          scopes: values[3],
        });
        return { rowCount: 1, rows: [] };
      }
      if (sql.includes("SELECT encrypted_tokens, expires_at_ms, scopes")) {
        const row = tokenRows.get(values[0]);
        return { rowCount: row ? 1 : 0, rows: row ? [row] : [] };
      }
      if (sql.includes("DELETE FROM clientpulse_hubspot_tokens")) {
        tokenRows.delete(values[0]);
        return { rowCount: 1, rows: [] };
      }
      throw new Error("Unexpected SQL in integration test.");
    },
  };

  const providerRequests = [];
  const fetchImpl = async (url, options) => {
    providerRequests.push({ url: String(url), options });
    if (String(url).includes("/oauth/v3/token")) {
      const form = new URLSearchParams(options.body);
      assert.equal(form.get("grant_type"), "authorization_code");
      assert.equal(form.get("code"), "test-auth-code");
      return {
        ok: true,
        json: async () => ({
          access_token: "test-access-token",
          refresh_token: "test-refresh-token",
          expires_in: 1800,
          token_type: "bearer",
          scope: config.scopes,
        }),
      };
    }
    assert.equal(options.method, "GET");
    assert.equal(options.headers.Authorization, "Bearer test-access-token");
    return {
      ok: true,
      json: async () => ({
        results: [{ id: "demo-contact-1", properties: { email: "demo@example.test" } }],
      }),
    };
  };

  const integration = createHubSpotIntegration({
    database,
    authenticate: async () => ({ userId: "test-user-1" }),
    config,
    fetchImpl,
    now: () => 1_900_000_000_000,
  });

  const connect = await integration.routes["GET /api/hubspot/connect"](
    new Request("https://api.example.test/api/hubspot/connect"),
  );
  assert.equal(connect.status, 302);
  const authorizationUrl = new URL(connect.headers.get("Location"));
  assert.equal(authorizationUrl.origin, "https://app.hubspot.com");
  assert.equal(authorizationUrl.searchParams.get("client_id"), config.clientId);
  assert.equal(stateRows.size, 1);

  const callbackUrl = new URL(config.redirectUri);
  callbackUrl.searchParams.set("code", "test-auth-code");
  callbackUrl.searchParams.set("state", authorizationUrl.searchParams.get("state"));
  const callback = await integration.routes["GET /api/hubspot/callback"](
    new Request(callbackUrl),
  );
  assert.equal(callback.status, 303);
  assert.equal(new URL(callback.headers.get("Location")).searchParams.get("hubspot"), "connected");
  assert.equal(stateRows.size, 0);
  assert.equal(tokenRows.size, 1);

  const stored = tokenRows.get("test-user-1");
  assert.equal(stored.encrypted_tokens.includes("test-access-token"), false);
  assert.equal(stored.encrypted_tokens.includes("test-refresh-token"), false);
  const decrypted = JSON.parse(decryptSecret(stored.encrypted_tokens, KEY));
  assert.equal(decrypted.accessToken, "test-access-token");
  assert.equal(decrypted.refreshToken, "test-refresh-token");

  const contacts = await integration.routes["GET /api/hubspot/contacts"](
    new Request("https://api.example.test/api/hubspot/contacts?limit=10"),
  );
  assert.equal(contacts.status, 200);
  assert.equal(contacts.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await contacts.json(), {
    results: [{ id: "demo-contact-1", properties: { email: "demo@example.test" } }],
    paging: null,
  });
  assert.equal(providerRequests.length, 2);
  assert.equal(providerRequests[1].url, "https://api.hubapi.com/crm/v3/objects/contacts?limit=10&properties=firstname%2Clastname%2Cemail%2Cphone%2Cjobtitle%2Clifecyclestage&archived=false");

  const replay = await integration.routes["GET /api/hubspot/callback"](
    new Request(callbackUrl),
  );
  assert.equal(new URL(replay.headers.get("Location")).searchParams.get("hubspot"), "error");
  assert.equal(providerRequests.length, 2);

  const disconnect = await integration.routes["POST /api/hubspot/disconnect"](
    new Request("https://api.example.test/api/hubspot/disconnect", {
      method: "POST",
      headers: { Origin: config.appOrigin },
    }),
  );
  assert.equal(disconnect.status, 204);
  assert.equal(tokenRows.size, 0);

  const afterDisconnect = await integration.routes["GET /api/hubspot/contacts"](
    new Request("https://api.example.test/api/hubspot/contacts"),
  );
  assert.equal(afterDisconnect.status, 404);
  assert.equal(dbCalls.length > 0, true);
});
