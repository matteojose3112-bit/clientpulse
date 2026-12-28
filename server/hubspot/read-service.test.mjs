import test from "node:test";
import assert from "node:assert/strict";
import { createHubSpotReadService } from "./read-service.mjs";
import { encryptSecret, decryptSecret } from "../security/token-vault.mjs";

const KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const initial = { accessToken: "old-access", refreshToken: "old-refresh", tokenType: "bearer", scope: "crm.objects.contacts.read" };

function setup({ expiresAt = 2_000_000, refreshResponse, refreshErrorStatus } = {}) {
  const records = new Map([["user-1", {
    encryptedTokens: encryptSecret(JSON.stringify(initial), KEY),
    expiresAt,
    scopes: initial.scope,
  }]]);
  const requests = [];
  const tokenStore = {
    async get(id) { return records.get(id) ?? null; },
    async save(id, record) { records.set(id, record); },
  };
  const fetchImpl = async (url, options) => {
    requests.push({ url, options });
    if (String(url).includes("/oauth/v3/token")) {
      if (refreshErrorStatus) {
        return { ok: false, status: refreshErrorStatus, json: async () => ({ error: "invalid_grant", message: "private provider detail" }) };
      }
      return { ok: true, json: async () => refreshResponse ?? {
        access_token: "new-access", refresh_token: "new-refresh",
        expires_in: 1800, token_type: "bearer", scope: initial.scope,
      } };
    }
    return { ok: true, json: async () => ({ results: [{ id: "contact-1", properties: { email: "demo@example.test" } }] }) };
  };
  const service = createHubSpotReadService({
    tokenStore, clientId: "client-id", clientSecret: "client-secret",
    tokenEncryptionKey: KEY, fetchImpl, now: () => 1_000_000,
  });
  return { service, records, requests };
}

test("uses the existing access token and returns CRM page data", async () => {
  const { service, requests } = setup();
  const page = await service.listContacts("user-1", { limit: 10 });
  assert.equal(page.results[0].id, "contact-1");
  assert.equal(requests.length, 1);
  assert.equal(requests[0].options.headers.Authorization, "Bearer old-access");
});

test("refreshes expired tokens server-side and stores only encrypted replacement", async () => {
  const { service, records, requests } = setup({ expiresAt: 900_000 });
  await service.listContacts("user-1");
  assert.equal(requests.length, 2);
  assert.equal(requests[0].url, "https://api.hubapi.com/oauth/v3/token");
  assert.match(requests[0].options.body, /grant_type=refresh_token/);
  const stored = records.get("user-1");
  assert.notEqual(stored.encryptedTokens.includes("new-access"), true);
  const decrypted = JSON.parse(decryptSecret(stored.encryptedTokens, KEY));
  assert.equal(decrypted.accessToken, "new-access");
  assert.equal(decrypted.refreshToken, "new-refresh");
});

test("classifies rejected refresh credentials as requiring reauthorization", async () => {
  const { service, requests } = setup({ expiresAt: 900_000, refreshErrorStatus: 401 });
  await assert.rejects(
    service.listContacts("user-1"),
    (error) => error.code === "HUBSPOT_REAUTH_REQUIRED" && !error.message.includes("private provider detail"),
  );
  assert.equal(requests.filter((request) => String(request.url).includes("/oauth/v3/token")).length, 1);
});

test("does not disclose tokens for an unconnected user", async () => {
  const { service } = setup();
  await assert.rejects(service.listContacts("user-2"), { code: "HUBSPOT_NOT_CONNECTED" });
  assert.deepEqual(await service.connectionStatus("user-2"), { connected: false });
});

test("connection status never returns token material", async () => {
  const { service } = setup();
  const status = await service.connectionStatus("user-1");
  assert.deepEqual(status, { connected: true, expiresAt: 2_000_000, scopes: initial.scope });
  assert.equal(JSON.stringify(status).includes("old-access"), false);
});


test("coalesces concurrent refreshes within one backend instance", async () => {
  const { service, requests } = setup({ expiresAt: 900_000 });
  await Promise.all([
    service.listContacts("user-1"),
    service.listDeals("user-1"),
    service.listCompanies("user-1"),
  ]);
  const refreshCalls = requests.filter((request) => String(request.url).includes("/oauth/v3/token"));
  const crmCalls = requests.filter((request) => String(request.url).includes("/crm/v3/objects/"));
  assert.equal(refreshCalls.length, 1);
  assert.equal(crmCalls.length, 3);
});

test("coordinates refresh across independent service instances sharing a distributed lock", async () => {
  const records = new Map([["user-1", {
    encryptedTokens: encryptSecret(JSON.stringify(initial), KEY),
    expiresAt: 900_000,
    scopes: initial.scope,
  }]]);
  const requests = [];
  let queue = Promise.resolve();
  const sharedStore = {
    async get(id) { return records.get(id) ?? null; },
    async save(id, record) { records.set(id, record); },
    async withRefreshLock(id, operation) {
      const previous = queue;
      let release;
      queue = new Promise((resolve) => { release = resolve; });
      await previous;
      try {
        return await operation({
          get: async (key) => records.get(key) ?? null,
          save: async (key, record) => records.set(key, record),
        });
      } finally {
        release();
      }
    },
  };
  const fetchImpl = async (url) => {
    requests.push(String(url));
    if (String(url).includes("/oauth/v3/token")) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      return {
        ok: true,
        json: async () => ({
          access_token: "rotated-access",
          refresh_token: "rotated-refresh",
          expires_in: 1800,
          token_type: "bearer",
          scope: initial.scope,
        }),
      };
    }
    return { ok: true, json: async () => ({ results: [] }) };
  };
  const createService = () => createHubSpotReadService({
    tokenStore: sharedStore,
    clientId: "client-id",
    clientSecret: "client-secret",
    tokenEncryptionKey: KEY,
    fetchImpl,
    now: () => 1_000_000,
  });
  const firstInstance = createService();
  const secondInstance = createService();

  await Promise.all([
    firstInstance.listContacts("user-1"),
    secondInstance.listDeals("user-1"),
  ]);

  assert.equal(requests.filter((url) => url.includes("/oauth/v3/token")).length, 1);
  assert.equal(requests.filter((url) => url.includes("/crm/v3/objects/")).length, 2);
  const stored = JSON.parse(decryptSecret(records.get("user-1").encryptedTokens, KEY));
  assert.equal(stored.refreshToken, "rotated-refresh");
});
