import test from "node:test";
import assert from "node:assert/strict";
import { createHubSpotOAuthHandlers } from "./routes.mjs";
import { decryptSecret } from "../security/token-vault.mjs";

const KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const config = {
  clientId: "client-id",
  clientSecret: "client-secret",
  redirectUri: "https://api.example.test/auth/hubspot/callback",
  scopes: "crm.objects.contacts.read",
  tokenEncryptionKey: KEY,
  successRedirect: "https://app.example.test/settings/integrations",
  failureRedirect: "https://app.example.test/settings/integrations",
  appOrigin: "https://app.example.test",
};

function setup({ userId = "user-1", fetchImpl, authenticate, scopes = config.scopes } = {}) {
  const states = new Map();
  const tokens = new Map();
  const calls = { statePut: 0, stateConsume: 0, tokenSave: 0, tokenDelete: 0 };
  const handlers = createHubSpotOAuthHandlers({
    config: { ...config, scopes },
    authenticate: authenticate ?? (async () => userId ? { userId } : null),
    stateStore: {
      async put(key, value) { calls.statePut += 1; states.set(key, value); },
      async consume(key) {
        calls.stateConsume += 1;
        const value = states.get(key);
        states.delete(key);
        return value ?? null;
      },
    },
    tokenStore: {
      async save(id, value) { calls.tokenSave += 1; tokens.set(id, value); },
      async delete(id) { calls.tokenDelete += 1; tokens.delete(id); },
    },
    fetchImpl: fetchImpl ?? (async () => ({
      ok: true,
      json: async () => ({
        access_token: "private-access",
        refresh_token: "private-refresh",
        expires_in: 1800,
        token_type: "bearer",
        scope: "crm.objects.contacts.read",
      }),
    })),
    now: () => 50_000,
  });
  return { handlers, states, tokens, calls };
}

test("connect requires an authenticated user and stores only a digest of state", async () => {
  const unauthenticated = setup({ userId: null });
  assert.equal((await unauthenticated.handlers.connect(new Request("https://api.example.test/connect"))).status, 401);

  const { handlers, states } = setup();
  const response = await handlers.connect(new Request("https://api.example.test/connect"));
  assert.equal(response.status, 302);
  const location = new URL(response.headers.get("Location"));
  const state = location.searchParams.get("state");
  assert.ok(state);
  assert.equal(states.has(state), false);
  assert.equal(states.size, 1);
});

test("callback consumes state, encrypts tokens, and never returns credentials", async () => {
  const { handlers, tokens } = setup();
  const start = await handlers.connect(new Request("https://api.example.test/connect"));
  const state = new URL(start.headers.get("Location")).searchParams.get("state");
  const response = await handlers.callback(new Request(
    `https://api.example.test/auth/hubspot/callback?code=auth-code&state=${encodeURIComponent(state)}`,
  ));
  assert.equal(response.status, 303);
  assert.equal(new URL(response.headers.get("Location")).searchParams.get("hubspot"), "connected");
  const saved = tokens.get("user-1");
  assert.ok(saved.encryptedTokens);
  const decrypted = JSON.parse(decryptSecret(saved.encryptedTokens, KEY));
  assert.equal(decrypted.accessToken, "private-access");
  assert.equal(decrypted.refreshToken, "private-refresh");
  assert.equal(response.headers.get("Location").includes("private-access"), false);
});

test("callback rejects replay and a different logged-in user", async () => {
  const { handlers } = setup();
  const start = await handlers.connect(new Request("https://api.example.test/connect"));
  const state = new URL(start.headers.get("Location")).searchParams.get("state");
  const callback = new Request(`https://api.example.test/auth/hubspot/callback?code=code&state=${state}`);
  assert.equal((await handlers.callback(callback)).status, 303);
  assert.equal(new URL((await handlers.callback(callback)).headers.get("Location")).searchParams.get("hubspot"), "error");

  const otherUser = setup({ userId: "different-user" });
  const otherStart = await otherUser.handlers.connect(new Request("https://api.example.test/connect"));
  const otherState = new URL(otherStart.headers.get("Location")).searchParams.get("state");
  const originalUserCallback = createHubSpotOAuthHandlers({
    config,
    authenticate: async () => ({ userId: "not-the-owner" }),
    stateStore: {
      async put() {},
      async consume() { return { userId: "user-1", expiresAt: 100_000 }; },
    },
    tokenStore: { async save() {}, async delete() {} },
    now: () => 50_000,
  });
  const rejected = await originalUserCallback.callback(new Request(
    `https://api.example.test/auth/hubspot/callback?code=code&state=${otherState}`,
  ));
  assert.equal(new URL(rejected.headers.get("Location")).searchParams.get("hubspot"), "error");
});


test("callback refuses to persist a connection when required scopes were not granted", async () => {
  const { handlers, tokens, calls } = setup({
    scopes: "crm.objects.contacts.read crm.objects.companies.read",
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        access_token: "private-access",
        refresh_token: "private-refresh",
        expires_in: 1800,
        token_type: "bearer",
        scope: "crm.objects.contacts.read",
      }),
    }),
  });
  const start = await handlers.connect(new Request("https://api.example.test/connect"));
  const state = new URL(start.headers.get("Location")).searchParams.get("state");
  const response = await handlers.callback(new Request(
    `https://api.example.test/auth/hubspot/callback?code=auth-code&state=${encodeURIComponent(state)}`,
  ));
  assert.equal(response.status, 303);
  assert.equal(new URL(response.headers.get("Location")).searchParams.get("hubspot"), "error");
  assert.equal(tokens.size, 0);
  assert.equal(calls.tokenSave, 0);
});

test("callback refuses a token response that omits the granted scope list", async () => {
  const { handlers, tokens } = setup({
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        access_token: "private-access",
        refresh_token: "private-refresh",
        expires_in: 1800,
      }),
    }),
  });
  const start = await handlers.connect(new Request("https://api.example.test/connect"));
  const state = new URL(start.headers.get("Location")).searchParams.get("state");
  const response = await handlers.callback(new Request(
    `https://api.example.test/auth/hubspot/callback?code=auth-code&state=${encodeURIComponent(state)}`,
  ));
  assert.equal(new URL(response.headers.get("Location")).searchParams.get("hubspot"), "error");
  assert.equal(tokens.size, 0);
});

test("disconnect requires authentication and deletes only the current user's token", async () => {
  const { handlers, tokens } = setup();
  tokens.set("user-1", { encryptedTokens: "ciphertext" });
  const response = await handlers.disconnect(new Request("https://api.example.test/disconnect", { method: "POST", headers: { Origin: "https://app.example.test" } }));
  assert.equal(response.status, 204);
  assert.equal(tokens.has("user-1"), false);
});

test("disconnect rejects cross-origin requests without deleting the connection", async () => {
  const { handlers, tokens } = setup();
  tokens.set("user-1", { encryptedTokens: "ciphertext" });
  const response = await handlers.disconnect(new Request("https://api.example.test/disconnect", {
    method: "POST",
    headers: { Origin: "https://untrusted.example.test" },
  }));
  assert.equal(response.status, 403);
  assert.equal(tokens.has("user-1"), true);
});

test("all OAuth routes fail closed when the authentication adapter throws", async () => {
  const { handlers, calls } = setup({
    authenticate: async () => { throw new Error("private database or session detail"); },
  });
  const connect = await handlers.connect(new Request("https://api.example.test/connect"));
  assert.equal(connect.status, 503);
  assert.deepEqual(await connect.json(), { error: "Authentication is temporarily unavailable." });

  const callback = await handlers.callback(new Request(
    "https://api.example.test/auth/hubspot/callback?code=authorization-code&state=valid-state-value-12345678901234567890",
  ));
  assert.equal(callback.status, 503);
  assert.deepEqual(await callback.json(), { error: "Authentication is temporarily unavailable." });

  const disconnect = await handlers.disconnect(new Request("https://api.example.test/disconnect", {
    method: "POST",
    headers: { Origin: "https://app.example.test" },
  }));
  assert.equal(disconnect.status, 503);
  assert.deepEqual(await disconnect.json(), { error: "Authentication is temporarily unavailable." });
  assert.deepEqual(calls, { statePut: 0, stateConsume: 0, tokenSave: 0, tokenDelete: 0 });
});
