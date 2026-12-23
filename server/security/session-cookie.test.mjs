import test from "node:test";
import assert from "node:assert/strict";
import { createSessionCookie } from "./session-cookie.mjs";

const SECRET = "a-session-secret-that-is-at-least-32-bytes-long";

test("issues an HttpOnly, SameSite cookie and verifies its signed session", () => {
  const sessions = createSessionCookie({ secret: SECRET, secure: true });
  const cookie = sessions.issue({ sessionId: "a".repeat(40), now: 1_000_000 });
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Secure/);
  assert.deepEqual(sessions.verify(cookie.split(";")[0], { now: 1_001_000 }), {
    sessionId: "a".repeat(40),
    expiresAt: 4600,
  });
});

test("rejects tampering, expired cookies, and missing cookies", () => {
  const sessions = createSessionCookie({ secret: SECRET, secure: false, maxAgeSeconds: 60 });
  const cookie = sessions.issue({ sessionId: "b".repeat(40), now: 1_000_000 });
  const [name, value] = cookie.split(";")[0].split("=");
  const [payload, signature] = value.split(".");
  const tampered = `${name}=${payload}.${signature.slice(0, -1)}x`;
  assert.equal(sessions.verify(tampered), null);
  assert.equal(sessions.verify(cookie, { now: 1_061_000 }), null);
  assert.equal(sessions.verify("other=value"), null);
});

test("supports clearing cookies and validates secrets and lifetimes", () => {
  assert.match(createSessionCookie({ secret: SECRET }).clear(), /Max-Age=0/);
  assert.throws(() => createSessionCookie({ secret: "short" }), /at least 32 bytes/);
  assert.throws(() => createSessionCookie({ secret: SECRET, maxAgeSeconds: 1 }), /between 60 seconds/);
});
