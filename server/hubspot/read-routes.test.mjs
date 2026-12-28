import test from "node:test";
import assert from "node:assert/strict";
import { createHubSpotReadHandlers } from "./read-routes.mjs";

function setup({ identity = { userId: "user-1" }, error } = {}) {
  const calls = [];
  const readService = {
    async listContacts(userId, options) {
      calls.push({ userId, options });
      if (error) throw error;
      return { results: [{ id: "contact-1" }], paging: null };
    },
    async listCompanies(userId, options) {
      calls.push({ userId, options });
      return { results: [], paging: null };
    },
    async listDeals(userId, options) {
      calls.push({ userId, options });
      return { results: [], paging: null };
    },
    async connectionStatus(userId) {
      calls.push({ userId, status: true });
      return { connected: true, expiresAt: 1234, scopes: "crm.objects.contacts.read" };
    },
  };
  return {
    calls,
    handlers: createHubSpotReadHandlers({
      authenticate: async () => identity,
      readService,
    }),
  };
}

test("read endpoints require authentication", async () => {
  const { handlers } = setup({ identity: null });
  const response = await handlers.contacts(new Request("https://api.example.test/api/hubspot/contacts"));
  assert.equal(response.status, 401);
});

test("read endpoints pass pagination and return no-store CRM data", async () => {
  const { handlers, calls } = setup();
  const response = await handlers.contacts(new Request("https://api.example.test/api/hubspot/contacts?limit=25&after=cursor-1"));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(calls[0], { userId: "user-1", options: { limit: 25, after: "cursor-1" } });
  assert.deepEqual(await response.json(), { results: [{ id: "contact-1" }], paging: null });
});

test("read endpoints reject invalid pagination and non-GET requests", async () => {
  const { handlers, calls } = setup();
  assert.equal((await handlers.contacts(new Request("https://api.example.test/api/hubspot/contacts?limit=1000"))).status, 400);
  assert.equal((await handlers.contacts(new Request("https://api.example.test/api/hubspot/contacts", { method: "POST" }))).status, 405);
  assert.equal(calls.length, 0);
});

test("read endpoints map connection and provider errors to safe messages", async () => {
  const missing = setup({ error: Object.assign(new Error("private detail"), { code: "HUBSPOT_NOT_CONNECTED" }) });
  const missingResponse = await missing.handlers.contacts(new Request("https://api.example.test/contacts"));
  assert.equal(missingResponse.status, 404);
  assert.equal((await missingResponse.json()).error, "HubSpot is not connected.");

  const failed = setup({ error: new Error("provider detail containing sensitive data") });
  const failedResponse = await failed.handlers.contacts(new Request("https://api.example.test/contacts"));
  assert.equal(failedResponse.status, 502);
  assert.equal((await failedResponse.json()).error, "HubSpot data is temporarily unavailable.");
});

test("maps rejected HubSpot refresh credentials to a safe reconnect response", async () => {
  const failed = setup({
    error: Object.assign(new Error("private provider detail"), { code: "HUBSPOT_REAUTH_REQUIRED" }),
  });
  const response = await failed.handlers.contacts(new Request("https://api.example.test/contacts"));
  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), {
    error: "The HubSpot connection needs to be reconnected.",
  });
});

test("status endpoint returns connection metadata without credentials", async () => {
  const { handlers } = setup();
  const response = await handlers.status(new Request("https://api.example.test/status"));
  const body = await response.json();
  assert.equal(body.connected, true);
  assert.equal(JSON.stringify(body).includes("accessToken"), false);
});

test("authentication adapter failures return a safe 503 and never call the read service", async () => {
  const calls = [];
  const readService = {
    async listContacts(...args) { calls.push(args); return { results: [], paging: null }; },
    async listCompanies() { calls.push("companies"); return { results: [], paging: null }; },
    async listDeals() { calls.push("deals"); return { results: [], paging: null }; },
    async connectionStatus() { calls.push("status"); return { connected: false }; },
  };
  const handlers = createHubSpotReadHandlers({
    authenticate: async () => { throw new Error("database credentials or private adapter detail"); },
    readService,
  });

  const contacts = await handlers.contacts(new Request("https://api.example.test/contacts"));
  assert.equal(contacts.status, 503);
  assert.deepEqual(await contacts.json(), { error: "Authentication is temporarily unavailable." });

  const status = await handlers.status(new Request("https://api.example.test/status"));
  assert.equal(status.status, 503);
  assert.deepEqual(await status.json(), { error: "Authentication is temporarily unavailable." });
  assert.deepEqual(calls, []);
});
