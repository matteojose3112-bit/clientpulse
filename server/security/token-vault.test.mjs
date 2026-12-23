import test from "node:test";
import assert from "node:assert/strict";
import { encryptSecret, decryptSecret } from "./token-vault.mjs";

const KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

test("encrypts and decrypts secrets with the same key", () => {
  const encrypted = encryptSecret("hubspot-refresh-token", KEY);
  assert.notEqual(encrypted, "hubspot-refresh-token");
  assert.equal(decryptSecret(encrypted, KEY), "hubspot-refresh-token");
});

test("uses a fresh nonce for each encryption", () => {
  const first = encryptSecret("same-secret", KEY);
  const second = encryptSecret("same-secret", KEY);
  assert.notEqual(first, second);
});

test("rejects a wrong key and modified ciphertext", () => {
  const encrypted = encryptSecret("sensitive-token", KEY);
  const wrongKey = "abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789";
  assert.throws(() => decryptSecret(encrypted, wrongKey));
  const parts = encrypted.split(".");
  parts[3] = `${parts[3].slice(0, -2)}AA`;
  assert.throws(() => decryptSecret(parts.join("."), KEY));
});

test("validates encryption keys and envelope format", () => {
  assert.throws(() => encryptSecret("secret", "too-short"), /exactly 32 bytes/);
  assert.throws(() => decryptSecret("invalid-envelope", KEY), /malformed/);
});
