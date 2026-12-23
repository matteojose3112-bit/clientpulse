import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const VERSION = 1;

function decodeKey(key) {
  if (typeof key !== "string" || key.trim() === "") {
    throw new TypeError("TOKEN_ENCRYPTION_KEY is required.");
  }
  const value = key.trim();
  let decoded;
  if (/^[a-f\d]{64}$/i.test(value)) {
    decoded = Buffer.from(value, "hex");
  } else {
    decoded = Buffer.from(value, "base64");
  }
  if (decoded.length !== 32) {
    throw new TypeError("TOKEN_ENCRYPTION_KEY must encode exactly 32 bytes (64 hex characters or base64).");
  }
  return decoded;
}

/** Encrypts a string for server-side persistence. Keep the key outside the database. */
export function encryptSecret(plaintext, key) {
  if (typeof plaintext !== "string" || plaintext.length === 0) {
    throw new TypeError("A non-empty plaintext string is required.");
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, decodeKey(key), iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64url"), tag.toString("base64url"), ciphertext.toString("base64url")].join(".");
}

/** Decrypts only values produced by encryptSecret with the matching key. */
export function decryptSecret(envelope, key) {
  if (typeof envelope !== "string") throw new TypeError("Encrypted secret must be a string.");
  const [version, ivText, tagText, ciphertextText, extra] = envelope.split(".");
  if (version !== String(VERSION) || !ivText || !tagText || !ciphertextText || extra !== undefined) {
    throw new Error("Unsupported or malformed encrypted secret.");
  }
  const decipher = createDecipheriv(ALGORITHM, decodeKey(key), Buffer.from(ivText, "base64url"));
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextText, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
