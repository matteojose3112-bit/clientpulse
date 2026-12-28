import { createHash, randomBytes } from "node:crypto";
import { buildHubSpotAuthorizationUrl, exchangeHubSpotAuthorizationCode } from "./oauth.mjs";
import { encryptSecret } from "../security/token-vault.mjs";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function safeRedirect(target, result) {
  const url = new URL(target);
  url.searchParams.set("hubspot", result);
  return Response.redirect(url, 303);
}

function requiredString(value, name) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${name} is required.`);
  }
  return value.trim();
}

function hasRequiredScopes(grantedScopes, requestedScopes) {
  if (typeof grantedScopes !== "string" || grantedScopes.trim() === "") return false;
  const granted = new Set(grantedScopes.trim().split(/\\s+/));
  return requestedScopes.trim().split(/\\s+/).every((scope) => granted.has(scope));
}

/**
 * Framework-neutral OAuth route handlers.
 *
 * Required adapters:
 * - authenticate(request) -> { userId } for a real logged-in application user
 * - stateStore.put(digest, transaction) and atomic stateStore.consume(digest)
 * - tokenStore.save(userId, record) and tokenStore.delete(userId)
 *
 * The state store must be shared/durable in production. The token store must
 * persist only encrypted tokens. These handlers never return OAuth tokens.
 */
export function createHubSpotOAuthHandlers({
  config,
  authenticate,
  stateStore,
  tokenStore,
  fetchImpl = globalThis.fetch,
  now = Date.now,
  stateTtlMs = 10 * 60 * 1000,
  requestTimeoutMs = 15_000,
} = {}) {
  const clientId = requiredString(config?.clientId, "HubSpot client ID");
  const clientSecret = requiredString(config?.clientSecret, "HubSpot client secret");
  const redirectUri = requiredString(config?.redirectUri, "HubSpot redirect URI");
  const scopes = requiredString(config?.scopes, "HubSpot scopes");
  const encryptionKey = requiredString(config?.tokenEncryptionKey, "Token encryption key");
  const successRedirect = requiredString(config?.successRedirect, "Success redirect");
  const failureRedirect = requiredString(config?.failureRedirect, "Failure redirect");
  const appOrigin = new URL(requiredString(config?.appOrigin, "Application origin")).origin;
  const callbackUrl = new URL(redirectUri);
  // Fixed configured destinations only; never accept a redirect target from a request.
  new URL(successRedirect);
  new URL(failureRedirect);

  if (typeof authenticate !== "function") throw new TypeError("An application authenticate() adapter is required.");
  if (!stateStore || typeof stateStore.put !== "function" || typeof stateStore.consume !== "function") {
    throw new TypeError("A durable OAuth state store with put() and atomic consume() is required.");
  }
  if (!tokenStore || typeof tokenStore.save !== "function" || typeof tokenStore.delete !== "function") {
    throw new TypeError("A token store with save() and delete() is required.");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("A Fetch-compatible implementation is required.");
  if (!Number.isSafeInteger(requestTimeoutMs) || requestTimeoutMs < 1_000 || requestTimeoutMs > 60_000) {
    throw new RangeError("Request timeout must be between 1 second and 60 seconds.");
  }
  if (!Number.isInteger(stateTtlMs) || stateTtlMs < 1_000 || stateTtlMs > 30 * 60 * 1000) {
    throw new RangeError("OAuth state TTL must be between 1 second and 30 minutes.");
  }

  async function getUser(request) {
    let identity;
    try {
      identity = await authenticate(request);
    } catch {
      return { response: json({ error: "Authentication is temporarily unavailable." }, 503) };
    }
    if (!identity || typeof identity.userId !== "string" || identity.userId.trim() === "") {
      return { response: json({ error: "Authentication required." }, 401) };
    }
    return { userId: identity.userId };
  }

  return Object.freeze({
    async connect(request) {
      if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
      const auth = await getUser(request);
      if (auth.response) return auth.response;
      const userId = auth.userId;

      const state = randomBytes(32).toString("base64url");
      const digest = createHash("sha256").update(state).digest("hex");
      await stateStore.put(digest, { userId, expiresAt: now() + stateTtlMs });

      const location = buildHubSpotAuthorizationUrl({
        clientId, redirectUri, scopes, state,
      });
      return Response.redirect(location, 302);
    },

    async callback(request) {
      if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
      const requestUrl = new URL(request.url);
      if (requestUrl.origin !== callbackUrl.origin || requestUrl.pathname !== callbackUrl.pathname) {
        return json({ error: "Invalid callback URL." }, 400);
      }
      const auth = await getUser(request);
      if (auth.response) return auth.response;
      const userId = auth.userId;

      const url = requestUrl;
      const state = url.searchParams.get("state");
      if (!state) return safeRedirect(failureRedirect, "error");

      const digest = createHash("sha256").update(state).digest("hex");
      // Atomic consume before token exchange prevents replay, including on failure.
      const transaction = await stateStore.consume(digest);
      if (
        !transaction ||
        transaction.userId !== userId ||
        !Number.isFinite(transaction.expiresAt) ||
        transaction.expiresAt <= now()
      ) {
        return safeRedirect(failureRedirect, "error");
      }
      if (url.searchParams.has("error")) return safeRedirect(failureRedirect, "error");
      const code = url.searchParams.get("code");
      if (!code || code.length > 4096) return safeRedirect(failureRedirect, "error");

      try {
        const tokens = await exchangeHubSpotAuthorizationCode({
          code, clientId, clientSecret, redirectUri, fetchImpl, requestTimeoutMs,
        });
        // Never mark a connection successful when HubSpot did not grant every
        // scope required by this integration.
        if (!hasRequiredScopes(tokens.scope, scopes)) {
          return safeRedirect(failureRedirect, "error");
        }
        const encryptedTokens = encryptSecret(JSON.stringify({
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          tokenType: tokens.tokenType,
          scope: tokens.scope,
        }), encryptionKey);
        await tokenStore.save(userId, {
          encryptedTokens,
          expiresAt: now() + tokens.expiresIn * 1000,
          scopes: tokens.scope,
        });
        return safeRedirect(successRedirect, "connected");
      } catch {
        // Never echo provider errors or credential material to the browser.
        return safeRedirect(failureRedirect, "error");
      }
    },

    async disconnect(request) {
      if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
      if (request.headers.get("Origin") !== appOrigin) return json({ error: "Invalid request origin." }, 403);
      const auth = await getUser(request);
      if (auth.response) return auth.response;
      await tokenStore.delete(auth.userId);
      return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    },
  });
}
