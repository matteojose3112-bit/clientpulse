import { createHash, randomBytes } from "node:crypto";

const DEFAULT_TTL_MS = 10 * 60 * 1000;

/**
 * Development-only, process-local store. Production must inject a shared store
 * whose consume operation is atomic (for example, a database transaction).
 */
export function createMemoryOAuthStateStore({ now = Date.now, ttlMs = DEFAULT_TTL_MS } = {}) {
  const entries = new Map();
  return Object.freeze({
    async put(digest, value) {
      if (typeof digest !== "string" || digest.trim() === "") {
        throw new TypeError("OAuth state digest is required.");
      }
      const expiresAt = typeof value === "number" ? value : value?.expiresAt;
      if (!Number.isSafeInteger(expiresAt) || expiresAt <= 0) {
        throw new TypeError("OAuth state expiry must be a positive safe integer.");
      }
      entries.set(digest, value);
    },
    async consume(digest) {
      if (typeof digest !== "string" || digest.trim() === "") return null;
      const expiresAt = entries.get(digest);
      entries.delete(digest);
      return expiresAt ?? null;
    },
    async size() {
      return entries.size;
    },
  });
}

/**
 * Creates state operations over an injected durable store.
 * The adapter must implement put(digest, expiresAt) and atomic consume(digest).
 */
export function createOAuthStateManager({ store, now = Date.now, ttlMs = DEFAULT_TTL_MS } = {}) {
  if (!store || typeof store.put !== "function" || typeof store.consume !== "function") {
    throw new TypeError("A state store with put() and atomic consume() is required.");
  }
  if (!Number.isInteger(ttlMs) || ttlMs < 1_000 || ttlMs > 30 * 60 * 1000) {
    throw new RangeError("OAuth state TTL must be between 1 second and 30 minutes.");
  }
  return Object.freeze({
    async issue() {
      const state = randomBytes(32).toString("base64url");
      const digest = createHash("sha256").update(state).digest("hex");
      await store.put(digest, now() + ttlMs);
      return state;
    },
    async consume(state) {
      if (typeof state !== "string" || state.length < 32) return false;
      const digest = createHash("sha256").update(state).digest("hex");
      const stored = await store.consume(digest);
      const storedExpiry = typeof stored === "number" ? stored : stored?.expiresAt;
      return Number.isFinite(storedExpiry) && storedExpiry > now();
    },
  });
}
