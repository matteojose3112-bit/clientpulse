/**
 * PostgreSQL-compatible adapters for HubSpot OAuth state and token storage.
 *
 * Accepts a pg-compatible pool/client exposing query(text, values). The caller
 * owns connection lifecycle, migrations, TLS, and database credentials.
 */
function assertQueryable(database) {
  if (!database || typeof database.query !== "function") {
    throw new TypeError("A PostgreSQL-compatible database query adapter is required.");
  }
}

function requiredString(value, name) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${name} is required.`);
  }
  return value.trim();
}

export function createPostgresHubSpotStateStore(database) {
  assertQueryable(database);

  return Object.freeze({
    async put(digest, transaction) {
      const stateDigest = requiredString(digest, "OAuth state digest");
      if (!transaction || typeof transaction.userId !== "string" || !transaction.userId.trim()) {
        throw new TypeError("OAuth state userId is required.");
      }
      if (!Number.isSafeInteger(transaction.expiresAt) || transaction.expiresAt <= 0) {
        throw new TypeError("OAuth state expiry must be a positive safe integer.");
      }

      await database.query(
        `INSERT INTO clientpulse_hubspot_oauth_states (state_digest, user_id, expires_at_ms)
         VALUES ($1, $2, $3)
         ON CONFLICT (state_digest) DO UPDATE
         SET user_id = EXCLUDED.user_id, expires_at_ms = EXCLUDED.expires_at_ms`,
        [stateDigest, transaction.userId, transaction.expiresAt],
      );
    },

    async deleteExpired(nowMs = Date.now()) {
      if (!Number.isSafeInteger(nowMs) || nowMs <= 0) {
        throw new TypeError("OAuth state cleanup time must be a positive safe integer.");
      }
      const result = await database.query(
        `DELETE FROM clientpulse_hubspot_oauth_states
         WHERE expires_at_ms <= $1`,
        [nowMs],
      );
      return Number(result?.rowCount ?? 0);
    },

    async consume(digest) {
      const stateDigest = requiredString(digest, "OAuth state digest");
      // DELETE ... RETURNING is atomic: concurrent callbacks cannot both consume it.
      const result = await database.query(
        `DELETE FROM clientpulse_hubspot_oauth_states
         WHERE state_digest = $1
         RETURNING user_id, expires_at_ms`,
        [stateDigest],
      );
      const row = result?.rows?.[0];
      if (!row) return null;
      return {
        userId: row.user_id,
        expiresAt: Number(row.expires_at_ms),
      };
    },
  });
}

export function createPostgresHubSpotTokenStore(database) {
  assertQueryable(database);

  return Object.freeze({
    async save(userId, record) {
      const owner = requiredString(userId, "Token owner userId");
      if (!record || typeof record.encryptedTokens !== "string" || !record.encryptedTokens.trim()) {
        throw new TypeError("Encrypted HubSpot token payload is required.");
      }
      if (!Number.isSafeInteger(record.expiresAt) || record.expiresAt <= 0) {
        throw new TypeError("Token expiry must be a positive safe integer.");
      }
      if (record.scopes !== undefined && typeof record.scopes !== "string") {
        throw new TypeError("Token scopes must be a string when provided.");
      }

      await database.query(
        `INSERT INTO clientpulse_hubspot_tokens
           (user_id, encrypted_tokens, expires_at_ms, scopes, updated_at)
         VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
         ON CONFLICT (user_id) DO UPDATE SET
           encrypted_tokens = EXCLUDED.encrypted_tokens,
           expires_at_ms = EXCLUDED.expires_at_ms,
           scopes = EXCLUDED.scopes,
           updated_at = CURRENT_TIMESTAMP`,
        [owner, record.encryptedTokens, record.expiresAt, record.scopes ?? null],
      );
    },

    async get(userId) {
      const owner = requiredString(userId, "Token owner userId");
      const result = await database.query(
        `SELECT encrypted_tokens, expires_at_ms, scopes
         FROM clientpulse_hubspot_tokens WHERE user_id = $1`,
        [owner],
      );
      const row = result?.rows?.[0];
      if (!row) return null;
      return {
        encryptedTokens: row.encrypted_tokens,
        expiresAt: Number(row.expires_at_ms),
        scopes: row.scopes ?? null,
      };
    },

    async delete(userId) {
      const owner = requiredString(userId, "Token owner userId");
      await database.query(
        "DELETE FROM clientpulse_hubspot_tokens WHERE user_id = $1",
        [owner],
      );
    },
  });
}
