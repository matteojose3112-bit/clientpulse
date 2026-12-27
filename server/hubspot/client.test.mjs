import test from "node:test";
import assert from "node:assert/strict";
import {
  createHubSpotClient,
  HubSpotApiError,
} from "./client.mjs";

test("requires a server-side access token", () => {
  assert.throws(() => createHubSpotClient(), /access token is required/i);
});

test("requests contacts with bearer auth and returns paging metadata", async () => {
  let requestedUrl;
  let requestedOptions;

  const client = createHubSpotClient({
    accessToken: "server-only-token",
    fetchImpl: async (url, options) => {
      requestedUrl = url;
      requestedOptions = options;
      return {
        ok: true,
        json: async () => ({
          results: [{ id: "1", properties: { email: "sample@example.com" } }],
          paging: { next: { after: "cursor-2" } },
        }),
      };
    },
  });

  const result = await client.listContacts({ limit: 25 });

  assert.match(requestedUrl, /\/crm\/v3\/objects\/contacts\?/);
  assert.match(requestedUrl, /limit=25/);
  assert.equal(requestedOptions.method, "GET");
  assert.equal(
    requestedOptions.headers.Authorization,
    "Bearer server-only-token",
  );
  assert.equal(result.results[0].id, "1");
  assert.equal(result.paging.next.after, "cursor-2");
});

test("passes pagination cursors without changing the endpoint", async () => {
  let requestedUrl;
  const client = createHubSpotClient({
    accessToken: "token",
    fetchImpl: async (url) => {
      requestedUrl = url;
      return { ok: true, json: async () => ({ results: [] }) };
    },
  });

  await client.listCompanies({ after: "next-page" });
  assert.match(requestedUrl, /after=next-page/);
});

test("rejects unsupported object types and invalid page sizes", async () => {
  const client = createHubSpotClient({
    accessToken: "token",
    fetchImpl: async () => ({ ok: true, json: async () => ({ results: [] }) }),
  });

  await assert.rejects(
    () => client.listContacts({ limit: 101 }),
    /from 1 to 100/,
  );
  await assert.rejects(
    () => client.listDeals({ limit: 0 }),
    /from 1 to 100/,
  );
});

test("normalizes HubSpot API errors without swallowing the status", async () => {
  const client = createHubSpotClient({
    accessToken: "token",
    fetchImpl: async () => ({
      ok: false,
      status: 401,
      json: async () => ({ message: "Invalid access token", category: "AUTH" }),
    }),
  });

  await assert.rejects(
    () => client.listDeals(),
    (error) =>
      error instanceof HubSpotApiError &&
      error.status === 401 &&
      error.message === "Invalid access token",
  );
});



test("keeps bearer-token requests pinned to the official HubSpot API origin", async () => {
  let requestedUrl;
  const client = createHubSpotClient({
    accessToken: "server-only-token",
    apiBaseUrl: "https://attacker.example",
    fetchImpl: async (url) => {
      requestedUrl = url;
      return { ok: true, json: async () => ({ results: [] }) };
    },
  });

  await client.listContacts();
  assert.ok(requestedUrl.startsWith("https://api.hubapi.com/"));
  assert.equal(requestedUrl.includes("attacker.example"), false);
});

test("applies a bounded abort signal to outbound CRM requests", async () => {
  let signal;
  const client = createHubSpotClient({
    accessToken: "token",
    requestTimeoutMs: 5_000,
    fetchImpl: async (_url, options) => {
      signal = options.signal;
      return { ok: true, json: async () => ({ results: [] }) };
    },
  });
  await client.listContacts();
  assert.ok(signal instanceof AbortSignal);
  assert.equal(signal.aborted, false);
  assert.throws(
    () => createHubSpotClient({ accessToken: "token", requestTimeoutMs: 0 }),
    /between 1 second and 60 seconds/,
  );
});
