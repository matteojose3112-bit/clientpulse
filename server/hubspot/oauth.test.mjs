import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHubSpotAuthorizationUrl,
  exchangeHubSpotAuthorizationCode,
  refreshHubSpotAccessToken,
} from "./oauth.mjs";

test("builds an authorization URL with encoded state and redirect URI", () => {
  const url = new URL(buildHubSpotAuthorizationUrl({
    clientId: "client-123",
    redirectUri: "https://example.com/auth/hubspot/callback",
    scopes: "crm.objects.contacts.read crm.objects.companies.read",
    state: "random-state-value",
  }));
  assert.equal(url.origin, "https://app.hubspot.com");
  assert.equal(url.searchParams.get("client_id"), "client-123");
  assert.equal(url.searchParams.get("state"), "random-state-value");
  assert.equal(url.searchParams.get("scope"), "crm.objects.contacts.read crm.objects.companies.read");
});

test("exchanges authorization codes using a form POST and returns normalized tokens", async () => {
  let request;
  const result = await exchangeHubSpotAuthorizationCode({
    code: "auth-code",
    clientId: "client",
    clientSecret: "secret",
    redirectUri: "https://example.com/callback",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({
        access_token: "access",
        refresh_token: "refresh",
        expires_in: 1800,
        token_type: "bearer",
        scope: "crm.objects.contacts.read",
      }) };
    },
  });
  assert.equal(request.options.method, "POST");
  assert.match(request.options.headers["Content-Type"], /x-www-form-urlencoded/);
  const form = new URLSearchParams(request.options.body);
  assert.equal(form.get("grant_type"), "authorization_code");
  assert.equal(form.get("client_secret"), "secret");
  assert.equal(result.accessToken, "access");
  assert.equal(result.refreshToken, "refresh");
  assert.equal(result.expiresIn, 1800);
});

test("refreshes access tokens using the refresh grant", async () => {
  let form;
  const result = await refreshHubSpotAccessToken({
    refreshToken: "refresh-123",
    clientId: "client",
    clientSecret: "secret",
    fetchImpl: async (_url, options) => {
      form = new URLSearchParams(options.body);
      return { ok: true, json: async () => ({
        access_token: "new-access",
        refresh_token: "new-refresh",
        expires_in: 1800,
      }) };
    },
  });
  assert.equal(form.get("grant_type"), "refresh_token");
  assert.equal(form.get("refresh_token"), "refresh-123");
  assert.equal(result.accessToken, "new-access");
});

test("rejects incomplete token responses and failed exchanges", async () => {
  await assert.rejects(
    () => exchangeHubSpotAuthorizationCode({
      code: "code", clientId: "id", clientSecret: "secret",
      redirectUri: "https://example.com/callback",
      fetchImpl: async () => ({ ok: true, json: async () => ({ access_token: "only-one" }) }),
    }),
    /incomplete token response/,
  );
  await assert.rejects(
    () => refreshHubSpotAccessToken({
      refreshToken: "refresh", clientId: "id", clientSecret: "secret",
      fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({ message: "Unauthorized" }) }),
    }),
    (error) => error.status === 401 && error.message === "Unauthorized",
  );
});


test("applies a bounded abort signal to OAuth token requests", async () => {
  let signal;
  await refreshHubSpotAccessToken({
    refreshToken: "refresh",
    clientId: "client",
    clientSecret: "secret",
    requestTimeoutMs: 5_000,
    fetchImpl: async (_url, options) => {
      signal = options.signal;
      return { ok: true, json: async () => ({
        access_token: "access", refresh_token: "rotated", expires_in: 1800,
      }) };
    },
  });
  assert.ok(signal instanceof AbortSignal);
  assert.equal(signal.aborted, false);
  await assert.rejects(
    () => refreshHubSpotAccessToken({
      refreshToken: "refresh", clientId: "client", clientSecret: "secret",
      requestTimeoutMs: 61_000,
    }),
    /between 1 second and 60 seconds/,
  );
});
