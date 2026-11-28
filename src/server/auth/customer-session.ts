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

type Payload = { phone?: string; account?: string; exp: number };

function encode(data: Omit<Payload, "exp">, now: number): string {
  const payload = Buffer.from(JSON.stringify({ ...data, exp: now + LIFETIME_MS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function encodeCustomerSession(phone: string, now = Date.now()): string {
  return encode({ phone }, now);
}

export function encodeAccountSession(accountId: string, now = Date.now()): string {
  return encode({ account: accountId }, now);
}

/** Who the cookie says is signed in: a phone number (code login) or an account id (email login). */
export function decodeSession(value: string | undefined, now = Date.now()): { phone?: string; account?: string } | null {
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as Partial<Payload>;
    if (typeof data.exp !== "number" || data.exp <= now) return null;
    if (typeof data.phone === "string") return { phone: data.phone };
    if (typeof data.account === "string") return { account: data.account };
    return null;
  } catch {
    return null;
  }
}

export function decodeCustomerSession(value: string | undefined, now = Date.now()): string | null {
  return decodeSession(value, now)?.phone ?? null;
}

/** The verified phone number of a code-login customer, or null. */
export async function getCustomerPhone(): Promise<string | null> {
  return (await getCustomerIdentity())?.phone ?? null;
}

/** Whoever is signed in, by phone (application code) or by account (email and password). */
export async function getCustomerIdentity(): Promise<{ phone?: string; account?: string } | null> {
  await connection(); // per-visitor and time-dependent: always render at request time
  return decodeSession((await cookies()).get(COOKIE)?.value);
}

export async function startCustomerSession(phone: string): Promise<void> {
  await setCookie(encodeCustomerSession(phone));
}

export async function startAccountSession(accountId: string): Promise<void> {
  await setCookie(encodeAccountSession(accountId));
}

async function setCookie(value: string): Promise<void> {
  (await cookies()).set(COOKIE, value, {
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
