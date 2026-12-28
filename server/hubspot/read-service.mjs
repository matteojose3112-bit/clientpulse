import { decryptSecret, encryptSecret } from "../security/token-vault.mjs";
import { createHubSpotClient } from "./client.mjs";
import { refreshHubSpotAccessToken } from "./oauth.mjs";

/**
 * Server-side, per-user, read-only HubSpot service.
 *
 * tokenStore must expose get(userId) and save(userId, encryptedRecord).
 * A process-local refresh lock prevents duplicate refreshes in one instance.
 * Multi-instance deployments should add a distributed per-user refresh lock or
 * compare-and-swap token versioning in their storage adapter.
 */
export function createHubSpotReadService({
  tokenStore,
  clientId,
  clientSecret,
  tokenEncryptionKey,
  fetchImpl = globalThis.fetch,
  now = Date.now,
  refreshSkewMs = 60_000,
  requestTimeoutMs = 15_000,
} = {}) {
  if (!tokenStore || typeof tokenStore.get !== "function" || typeof tokenStore.save !== "function") {
    throw new TypeError("A token store with get() and save() is required.");
  }
  for (const [value, name] of [[clientId, "HubSpot client ID"], [clientSecret, "HubSpot client secret"], [tokenEncryptionKey, "Token encryption key"]]) {
    if (typeof value !== "string" || value.trim() === "") throw new TypeError(name + " is required.");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("A Fetch-compatible implementation is required.");
  if (!Number.isSafeInteger(refreshSkewMs) || refreshSkewMs < 0 || refreshSkewMs > 10 * 60 * 1000) {
    throw new RangeError("Refresh skew must be between 0 and 10 minutes.");
  }

  if (!Number.isSafeInteger(requestTimeoutMs) || requestTimeoutMs < 1_000 || requestTimeoutMs > 60_000) {
    throw new RangeError("Request timeout must be between 1 second and 60 seconds.");
  }

  const refreshes = new Map();

  async function loadTokens(userId) {
    if (typeof userId !== "string" || userId.trim() === "") {
      throw new TypeError("An authenticated user ID is required.");
    }
    const record = await tokenStore.get(userId);
    if (!record) {
      const error = new Error("HubSpot is not connected for this user.");
      error.code = "HUBSPOT_NOT_CONNECTED";
      throw error;
    }

    let tokens;
    try {
      tokens = JSON.parse(decryptSecret(record.encryptedTokens, tokenEncryptionKey));
    } catch {
      const error = new Error("The stored HubSpot connection could not be read.");
      error.code = "HUBSPOT_CONNECTION_INVALID";
      throw error;
    }
    if (!tokens || typeof tokens.accessToken !== "string" || typeof tokens.refreshToken !== "string") {
      const error = new Error("The stored HubSpot connection is incomplete.");
      error.code = "HUBSPOT_CONNECTION_INVALID";
      throw error;
    }

    if (Number(record.expiresAt) > now() + refreshSkewMs) {
      return { tokens, record };
    }

    if (refreshes.has(userId)) return refreshes.get(userId);
    const refresh = async ({ get, save }) => {
      // Re-read after acquiring the shared lock in case another instance refreshed it.
      const latest = await get(userId);
      if (!latest) {
        const error = new Error("HubSpot is not connected for this user.");
        error.code = "HUBSPOT_NOT_CONNECTED";
        throw error;
      }
      if (Number(latest.expiresAt) > now() + refreshSkewMs) {
        let latestTokens;
        try {
          latestTokens = JSON.parse(decryptSecret(latest.encryptedTokens, tokenEncryptionKey));
        } catch {
          const error = new Error("The stored HubSpot connection could not be read.");
          error.code = "HUBSPOT_CONNECTION_INVALID";
          throw error;
        }
        return { tokens: latestTokens, record: latest };
      }

      let current;
      try {
        current = JSON.parse(decryptSecret(latest.encryptedTokens, tokenEncryptionKey));
      } catch {
        const error = new Error("The stored HubSpot connection could not be read.");
        error.code = "HUBSPOT_CONNECTION_INVALID";
        throw error;
      }
      let refreshed;
      try {
        refreshed = await refreshHubSpotAccessToken({
          refreshToken: current.refreshToken,
          clientId,
          clientSecret,
          fetchImpl,
          requestTimeoutMs,
        });
      } catch (cause) {
        // HubSpot uses invalid_grant for revoked/expired refresh credentials.
        // Surface a stable internal code; route handlers provide the safe message.
        if (cause?.status === 400 || cause?.status === 401) {
          const error = new Error("The HubSpot connection must be reauthorized.");
          error.code = "HUBSPOT_REAUTH_REQUIRED";
          throw error;
        }
        throw cause;
      }
      const nextTokens = {
        accessToken: refreshed.accessToken,
        refreshToken: refreshed.refreshToken,
        tokenType: refreshed.tokenType,
        scope: refreshed.scope ?? current.scope ?? null,
      };
      const nextRecord = {
        encryptedTokens: encryptSecret(JSON.stringify(nextTokens), tokenEncryptionKey),
        expiresAt: now() + refreshed.expiresIn * 1000,
        scopes: refreshed.scope ?? latest.scopes ?? null,
      };
      await save(userId, nextRecord);
      return { tokens: nextTokens, record: nextRecord };
    };
    const pending = (async () => {
      if (typeof tokenStore.withRefreshLock === "function") {
        return tokenStore.withRefreshLock(userId, refresh);
      }
      // Backwards-compatible fallback for simple development/test stores.
      return refresh({ get: tokenStore.get.bind(tokenStore), save: tokenStore.save.bind(tokenStore) });
    })();
    refreshes.set(userId, pending);
    try {
      return await pending;
    } finally {
      if (refreshes.get(userId) === pending) refreshes.delete(userId);
    }
  }

  async function withClient(userId, operation, options) {
    const { tokens } = await loadTokens(userId);
    const client = createHubSpotClient({ accessToken: tokens.accessToken, fetchImpl, requestTimeoutMs });
    return client[operation](options);
  }

  return Object.freeze({
    listContacts(userId, options) {
      return withClient(userId, "listContacts", options);
    },
    listCompanies(userId, options) {
      return withClient(userId, "listCompanies", options);
    },
    listDeals(userId, options) {
      return withClient(userId, "listDeals", options);
    },
    // Expose refresh/load for health checks without exposing token material.
    async connectionStatus(userId) {
      const record = await tokenStore.get(userId);
      if (!record) return { connected: false };
      return { connected: true, expiresAt: Number(record.expiresAt), scopes: record.scopes ?? null };
    },
  });
}
