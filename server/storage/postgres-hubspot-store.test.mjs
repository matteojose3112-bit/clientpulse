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
