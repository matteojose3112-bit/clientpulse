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

async function getTokenRecord(queryable, owner) {
  const result = await queryable.query(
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
}

async function saveTokenRecord(queryable, owner, record) {
  if (!record || typeof record.encryptedTokens !== "string" || !record.encryptedTokens.trim()) {
    throw new TypeError("Encrypted HubSpot token payload is required.");
  }
  if (!Number.isSafeInteger(record.expiresAt) || record.expiresAt <= 0) {
    throw new TypeError("Token expiry must be a positive safe integer.");
  }
  if (record.scopes !== undefined && typeof record.scopes !== "string") {
    throw new TypeError("Token scopes must be a string when provided.");
  }
  await queryable.query(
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
}

export function createPostgresHubSpotTokenStore(database) {
  assertQueryable(database);

  return Object.freeze({
    /**
     * Serialize token refresh for one user across all app instances.
     * A dedicated pool connection keeps the transaction-scoped advisory lock
     * held while the caller exchanges and persists the rotated refresh token.
     */
    async withRefreshLock(userId, operation) {
      const owner = requiredString(userId, "Token owner userId");
      if (typeof database.connect !== "function") {
        throw new TypeError("A PostgreSQL pool with connect() is required for distributed refresh locking.");
      }
      if (typeof operation !== "function") throw new TypeError("A refresh lock operation is required.");
      const client = await database.connect();
      let transactionStarted = false;
      try {
        await client.query("BEGIN");
        transactionStarted = true;
        await client.query(
          "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
          [owner],
        );
        const result = await operation({
          get: (id) => getTokenRecord(client, requiredString(id, "Token owner userId")),
          save: (id, record) => saveTokenRecord(client, requiredString(id, "Token owner userId"), record),
          remove: async (id) => {
            const ownerId = requiredString(id, "Token owner userId");
            await client.query(
              "DELETE FROM clientpulse_hubspot_tokens WHERE user_id = $1",
              [ownerId],
            );
          },
        });
        await client.query("COMMIT");
        transactionStarted = false;
        return result;
      } catch (error) {
        if (transactionStarted) {
          try { await client.query("ROLLBACK"); } catch { /* preserve the original error */ }
        }
        throw error;
      } finally {
        client.release();
      }
    },

    async save(userId, record) {
      const owner = requiredString(userId, "Token owner userId");
      if (typeof database.connect === "function") {
        // Serialize OAuth reconnect writes with refresh rotation and disconnect.
        return this.withRefreshLock(owner, ({ save: persist }) => persist(owner, record));
      }
      await saveTokenRecord(database, owner, record);
    },

    async get(userId) {
      const owner = requiredString(userId, "Token owner userId");
      return getTokenRecord(database, owner);
    },

    async delete(userId) {
      const owner = requiredString(userId, "Token owner userId");
      if (typeof database.connect === "function") {
        // Prevent a refresh already in flight from recreating a disconnected row.
        return this.withRefreshLock(owner, ({ remove }) => remove(owner));
      }
      await database.query(
        "DELETE FROM clientpulse_hubspot_tokens WHERE user_id = $1",
        [owner],
      );
    },
  });
}
