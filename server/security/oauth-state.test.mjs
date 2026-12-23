import test from "node:test";
import assert from "node:assert/strict";
import { createMemoryOAuthStateStore, createOAuthStateManager } from "./oauth-state.mjs";

test("issues random state and consumes it exactly once", async () => {
  const manager = createOAuthStateManager({ store: createMemoryOAuthStateStore() });
  const state = await manager.issue();
  assert.equal(typeof state, "string");
  assert.equal(await manager.consume(state), true);
  assert.equal(await manager.consume(state), false);
});

test("rejects expired state", async () => {
  let now = 10_000;
  const manager = createOAuthStateManager({
    store: createMemoryOAuthStateStore({ now: () => now }),
    now: () => now,
    ttlMs: 1_000,
  });
  const state = await manager.issue();
  now += 1_001;
  assert.equal(await manager.consume(state), false);
});

test("requires an atomic durable-store adapter and validates TTL", () => {
  assert.throws(() => createOAuthStateManager(), /atomic consume/);
  assert.throws(() => createOAuthStateManager({
    store: { put() {}, consume() {} }, ttlMs: 60 * 60 * 1000,
  }), /TTL/);
});

test("rejects malformed state", async () => {
  const manager = createOAuthStateManager({ store: createMemoryOAuthStateStore() });
  assert.equal(await manager.consume("tiny"), false);
});
