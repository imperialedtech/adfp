import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/env";

/**
 * Proof that a phone number was verified by one-time code, without storing a session.
 * Signed with a key derived from the server secret; valid for 30 minutes.
 */
const LIFETIME_MS = 30 * 60 * 1000;

function key(): Buffer {
  return createHmac("sha256", serverEnv().SUPABASE_SECRET_KEY).update("adfp:otp-token").digest();
}

function sign(payload: string): string {
  return createHmac("sha256", key()).update(payload).digest("base64url");
}

export function issuePhoneToken(phone: string, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ phone, exp: now + LIFETIME_MS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

/** Returns true only if the token is genuine, unexpired and issued for exactly this phone. */
export function verifyPhoneToken(token: string, phone: string, now = Date.now()): boolean {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { phone?: string; exp?: number };
    return data.phone === phone && typeof data.exp === "number" && data.exp > now;
  } catch {
    return false;
  }
}

/** Hash for storing a one-time code. Keyed, so a leaked table cannot be brute-forced offline. */
export function hashOtp(phone: string, code: string): string {
  return createHmac("sha256", key()).update(`otp:${phone}:${code}`).digest("hex");
}
