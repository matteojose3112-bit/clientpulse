import test from "node:test";
import assert from "node:assert/strict";
import {
  createPostgresHubSpotStateStore,
  createPostgresHubSpotTokenStore,
} from "./postgres-hubspot-store.mjs";

function fakeDatabase(handler) {
  const calls = [];
  return {
    calls,
    async query(sql, values = []) {
      calls.push({ sql, values });
      return handler(sql, values);
    },
  };
}

test("OAuth state store writes digest and atomically consumes a state", async () => {
  const database = fakeDatabase((sql) => {
    if (sql.includes("DELETE") && sql.includes("RETURNING")) {
      return { rows: [{ user_id: "user-1", expires_at_ms: "1900000000000" }] };
    }
    return { rows: [] };
  });
  const store = createPostgresHubSpotStateStore(database);

  await store.put("digest-1", { userId: "user-1", expiresAt: 1900000000000 });
  assert.match(database.calls[0].sql, /ON CONFLICT/);
  assert.deepEqual(database.calls[0].values, ["digest-1", "user-1", 1900000000000]);

  assert.deepEqual(await store.consume("digest-1"), {
    userId: "user-1",
    expiresAt: 1900000000000,
  });
  assert.match(database.calls[1].sql, /DELETE[\s\S]*RETURNING/);
  assert.deepEqual(database.calls[1].values, ["digest-1"]);
});

test("OAuth state store returns null when state has already been consumed", async () => {
  const store = createPostgresHubSpotStateStore(fakeDatabase(() => ({ rows: [] })));
  assert.equal(await store.consume("missing"), null);
});

test("token store persists and retrieves encrypted token records by user", async () => {
  const database = fakeDatabase((sql) => {
    if (sql.includes("SELECT")) {
      return {
        rows: [{
          encrypted_tokens: "v1.encrypted-envelope",
          expires_at_ms: "1900000000000",
          scopes: "crm.objects.contacts.read",
        }],
      };
    }
    return { rows: [] };
  });
  const store = createPostgresHubSpotTokenStore(database);
  const record = {
    encryptedTokens: "v1.encrypted-envelope",
    expiresAt: 1900000000000,
    scopes: "crm.objects.contacts.read",
  };

  await store.save("user-1", record);
  assert.match(database.calls[0].sql, /ON CONFLICT \(user_id\)/);
  assert.deepEqual(database.calls[0].values, [
    "user-1", record.encryptedTokens, record.expiresAt, record.scopes,
  ]);

  assert.deepEqual(await store.get("user-1"), record);
  assert.deepEqual(database.calls[1].values, ["user-1"]);

  await store.delete("user-1");
  assert.match(database.calls[2].sql, /^DELETE/);
  assert.deepEqual(database.calls[2].values, ["user-1"]);
});

test("token store returns null for users without a connection", async () => {
  const store = createPostgresHubSpotTokenStore(fakeDatabase(() => ({ rows: [] })));
  assert.equal(await store.get("user-2"), null);
});

test("storage adapters reject unsafe or incomplete inputs", async () => {
  assert.throws(() => createPostgresHubSpotStateStore(null), /database query adapter/);
  const stateStore = createPostgresHubSpotStateStore(fakeDatabase(() => ({ rows: [] })));
  await assert.rejects(stateStore.put("digest", { userId: "", expiresAt: 1 }), /userId/);
  await assert.rejects(stateStore.put("digest", { userId: "user", expiresAt: 0 }), /expiry/);

  const tokenStore = createPostgresHubSpotTokenStore(fakeDatabase(() => ({ rows: [] })));
  await assert.rejects(tokenStore.save("user", { encryptedTokens: "plain", expiresAt: 0 }), /expiry/);
  await assert.rejects(tokenStore.save("user", { encryptedTokens: "", expiresAt: 1000 }), /Encrypted/);
});


test("OAuth state store cleans up expired rows using the indexed expiry column", async () => {
  const database = fakeDatabase((sql) => {
    assert.match(sql, /DELETE FROM clientpulse_hubspot_oauth_states/);
    assert.match(sql, /WHERE expires_at_ms <= \$1/);
    return { rowCount: 3, rows: [] };
  });
  const store = createPostgresHubSpotStateStore(database);
  assert.equal(await store.deleteExpired(1900000000000), 3);
  assert.deepEqual(database.calls[0].values, [1900000000000]);
  await assert.rejects(store.deleteExpired(0), /positive safe integer/);
});

test("distributed refresh lock holds one PostgreSQL transaction through token read and rotation", async () => {
  const calls = [];
  let released = false;
  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes("SELECT encrypted_tokens")) {
        return { rows: [{
          encrypted_tokens: "encrypted-current",
          expires_at_ms: "1000",
          scopes: "crm.objects.contacts.read",
        }] };
      }
      return { rows: [] };
    },
    release() { released = true; },
  };
  const database = {
    async query() { throw new Error("Pool-level queries must not be used inside the lock."); },
    async connect() { return client; },
  };
  const store = createPostgresHubSpotTokenStore(database);
  const result = await store.withRefreshLock("user-1", async ({ get, save }) => {
    const current = await get("user-1");
    assert.equal(current.encryptedTokens, "encrypted-current");
    await save("user-1", {
      encryptedTokens: "encrypted-rotated",
      expiresAt: 2000,
      scopes: current.scopes,
    });
    return "refreshed";
  });

  assert.equal(result, "refreshed");
  assert.equal(calls[0].sql, "BEGIN");
  assert.match(calls[1].sql, /pg_advisory_xact_lock\(hashtextextended\(\$1, 0\)\)/);
  assert.deepEqual(calls[1].values, ["user-1"]);
  assert.match(calls[2].sql, /SELECT encrypted_tokens/);
  assert.match(calls[3].sql, /INSERT INTO clientpulse_hubspot_tokens/);
  assert.equal(calls.at(-1).sql, "COMMIT");
  assert.equal(released, true);
});

test("distributed refresh lock rolls back and releases its connection on failure", async () => {
  const calls = [];
  let released = false;
  const client = {
    async query(sql) { calls.push(sql); return { rows: [] }; },
    release() { released = true; },
  };
  const store = createPostgresHubSpotTokenStore({
    async query() { throw new Error("Unexpected pool query."); },
    async connect() { return client; },
  });

  await assert.rejects(
    store.withRefreshLock("user-1", async () => { throw new Error("refresh failed"); }),
    /refresh failed/,
  );
  assert.deepEqual(calls, [
    "BEGIN",
    "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
    "ROLLBACK",
  ]);
  assert.equal(released, true);
});

test("distributed refresh locking requires a connection pool", async () => {
  const store = createPostgresHubSpotTokenStore(fakeDatabase(() => ({ rows: [] })));
  await assert.rejects(
    store.withRefreshLock("user-1", async () => null),
    /pool with connect\(\)/,
  );
});

test("token deletion shares the refresh lock so disconnect cannot be undone by a refresh", async () => {
  const calls = [];
  const client = {
    async query(sql, values = []) { calls.push({ sql, values }); return { rows: [] }; },
    release() {},
  };
  const store = createPostgresHubSpotTokenStore({
    async query() { throw new Error("Pool-level query should not be used."); },
    async connect() { return client; },
  });

  await store.delete("user-1");
  assert.equal(calls[0].sql, "BEGIN");
  assert.match(calls[1].sql, /pg_advisory_xact_lock/);
  assert.equal(calls[2].sql, "DELETE FROM clientpulse_hubspot_tokens WHERE user_id = $1");
  assert.deepEqual(calls[2].values, ["user-1"]);
  assert.equal(calls[3].sql, "COMMIT");
});

test("OAuth reconnect writes use the same per-user transaction lock as refreshes", async () => {
  const calls = [];
  const client = {
    async query(sql, values = []) { calls.push({ sql, values }); return { rows: [] }; },
    release() {},
  };
  const store = createPostgresHubSpotTokenStore({
    async query() { throw new Error("Pool-level query should not be used."); },
    async connect() { return client; },
  });

  await store.save("user-1", {
    encryptedTokens: "encrypted-reconnected",
    expiresAt: 3000,
    scopes: "crm.objects.contacts.read",
  });
  assert.equal(calls[0].sql, "BEGIN");
  assert.match(calls[1].sql, /pg_advisory_xact_lock/);
  assert.match(calls[2].sql, /INSERT INTO clientpulse_hubspot_tokens/);
  assert.equal(calls[3].sql, "COMMIT");
});
