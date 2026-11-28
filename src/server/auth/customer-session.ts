import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { serverEnv } from "@/lib/env";

/**
 * Customer sign-in is phone number plus one-time code (no password). After the code is verified the
 * server sets this signed, HttpOnly cookie; it proves control of one phone number for 7 days.
 * Account data is then looked up by that phone number on the server, never from the browser.
 */
const COOKIE = "adfp_customer";
const LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

const key = () => createHmac("sha256", serverEnv().SUPABASE_SECRET_KEY).update("adfp:customer-session").digest();
const sign = (payload: string) => createHmac("sha256", key()).update(payload).digest("base64url");

export function encodeCustomerSession(phone: string, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ phone, exp: now + LIFETIME_MS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeCustomerSession(value: string | undefined, now = Date.now()): string | null {
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { phone?: string; exp?: number };
    return typeof data.phone === "string" && typeof data.exp === "number" && data.exp > now ? data.phone : null;
  } catch {
    return null;
  }
}

/** The verified phone number of the signed-in customer, or null. */
export async function getCustomerPhone(): Promise<string | null> {
  await connection(); // per-visitor and time-dependent: always render at request time
  return decodeCustomerSession((await cookies()).get(COOKIE)?.value);
}

export async function startCustomerSession(phone: string): Promise<void> {
  (await cookies()).set(COOKIE, encodeCustomerSession(phone), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: LIFETIME_MS / 1000,
  });
}

export async function endCustomerSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
