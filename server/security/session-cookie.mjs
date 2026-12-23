import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const COOKIE_NAME = "clientpulse_session";

function requireSecret(secret) {
  if (typeof secret !== "string" || Buffer.byteLength(secret) < 32) {
    throw new TypeError("SESSION_SECRET must contain at least 32 bytes.");
  }
  return secret;
}

function sign(value, secret) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

/**
 * Signs an opaque, short-lived session identifier. This does not authenticate
 * a person by itself: production must bind the ID to a separately authenticated
 * application user in a server-side session store.
 */
export function createSessionCookie({ secret, secure = true, maxAgeSeconds = 60 * 60 } = {}) {
  const key = requireSecret(secret);
  if (!Number.isInteger(maxAgeSeconds) || maxAgeSeconds < 60 || maxAgeSeconds > 7 * 24 * 60 * 60) {
    throw new RangeError("Session cookie lifetime must be between 60 seconds and 7 days.");
  }
  return Object.freeze({
    issue({ sessionId = randomBytes(32).toString("base64url"), now = Date.now() } = {}) {
      if (typeof sessionId !== "string" || !/^[A-Za-z0-9_-]{32,128}$/.test(sessionId)) {
        throw new TypeError("Session ID must be an opaque base64url-like value.");
      }
      const payload = Buffer.from(JSON.stringify({
        sid: sessionId,
        exp: Math.floor(now / 1000) + maxAgeSeconds,
      })).toString("base64url");
      const value = `${payload}.${sign(payload, key)}`;
      const flags = ["Path=/", "HttpOnly", "SameSite=Lax", `Max-Age=${maxAgeSeconds}`];
      if (secure) flags.push("Secure");
      return `${COOKIE_NAME}=${value}; ${flags.join("; ")}`;
    },
    verify(cookieHeader, { now = Date.now() } = {}) {
      if (typeof cookieHeader !== "string") return null;
      const raw = cookieHeader.split(";").map((part) => part.trim())
        .find((part) => part.startsWith(`${COOKIE_NAME}=`))?.slice(COOKIE_NAME.length + 1);
      if (!raw) return null;
      const [payload, signature, extra] = raw.split(".");
      if (!payload || !signature || extra !== undefined) return null;
      const expected = Buffer.from(sign(payload, key));
      const actual = Buffer.from(signature);
      if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
      try {
        const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        if (typeof data.sid !== "string" || !Number.isFinite(data.exp) || data.exp <= Math.floor(now / 1000)) return null;
        return Object.freeze({ sessionId: data.sid, expiresAt: data.exp });
      } catch {
        return null;
      }
    },
    clear() {
      const flags = ["Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
      if (secure) flags.push("Secure");
      return `${COOKIE_NAME}=; ${flags.join("; ")}`;
    },
  });
}
