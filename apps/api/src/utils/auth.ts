import crypto from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(crypto.scrypt);
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const HASH_PREFIX = "scrypt";

// Precomputed dummy hash to keep login timing consistent when email is not found.
const DUMMY_SALT = "00000000000000000000000000000000";
const DUMMY_DERIVED_HEX = "0".repeat(KEY_LENGTH * 2);
const DUMMY_STORED_HASH = `${HASH_PREFIX}$${DUMMY_SALT}$${DUMMY_DERIVED_HEX}`;

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(SALT_LENGTH).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  return `${HASH_PREFIX}$${salt}$${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;

  const [prefix, salt, hashHex] = parts;
  if (prefix !== HASH_PREFIX || !salt || !hashHex) return false;

  const expectedBuffer = Buffer.from(hashHex, "hex");
  if (expectedBuffer.length !== KEY_LENGTH) return false;

  const derivedBuffer = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  return crypto.timingSafeEqual(expectedBuffer, derivedBuffer);
}

export async function consumeDummyPasswordCheck(password: string): Promise<void> {
  await verifyPassword(password, DUMMY_STORED_HASH);
}

export function createSessionToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  return { rawToken, tokenHash: hashSessionToken(rawToken) };
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}

export function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(";")) {
    const separatorIdx = part.indexOf("=");
    if (separatorIdx <= 0) continue;

    const rawName = part.slice(0, separatorIdx).trim();
    const rawValue = part.slice(separatorIdx + 1).trim();
    if (!rawName) continue;

    try {
      cookies[rawName] = decodeURIComponent(rawValue);
    } catch {
      cookies[rawName] = rawValue;
    }
  }

  return cookies;
}
