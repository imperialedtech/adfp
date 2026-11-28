import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { serverEnv } from "@/lib/env";
import { takeRateLimit } from "@/server/repositories/rate-limit";

/** One rule: at most `max` attempts per `windowSeconds`, counted per key. */
export type Limit = { bucket: string; max: number; windowSeconds: number };

export const LIMITS = {
  loginPerIp: { bucket: "login-ip", max: 20, windowSeconds: 15 * 60 },
  loginPerPhone: { bucket: "login-phone", max: 8, windowSeconds: 15 * 60 },
  applyPerIp: { bucket: "apply-ip", max: 5, windowSeconds: 60 * 60 },
  applyPerPhone: { bucket: "apply-phone", max: 3, windowSeconds: 24 * 60 * 60 },
  passwordLoginPerIp: { bucket: "pwlogin-ip", max: 20, windowSeconds: 15 * 60 },
  passwordLoginPerEmail: { bucket: "pwlogin-email", max: 8, windowSeconds: 15 * 60 },
  signupPerIp: { bucket: "signup-ip", max: 5, windowSeconds: 60 * 60 },
  resetPerIp: { bucket: "reset-ip", max: 10, windowSeconds: 60 * 60 },
  resetPerEmail: { bucket: "reset-email", max: 5, windowSeconds: 60 * 60 },
  linkPerAccount: { bucket: "link-account", max: 10, windowSeconds: 15 * 60 },
  staffLoginPerIp: { bucket: "staff-ip", max: 20, windowSeconds: 15 * 60 },
  staffLoginPerEmail: { bucket: "staff-email", max: 8, windowSeconds: 15 * 60 },
  formPerIp: { bucket: "form-ip", max: 10, windowSeconds: 60 * 60 },
} satisfies Record<string, Limit>;

/** Keys are hashed with a server secret, so the table never holds a raw phone number or IP address. */
const hashKey = (value: string) =>
  createHmac("sha256", serverEnv().SUPABASE_SECRET_KEY).update(`ratelimit:${value}`).digest("hex");

/** The visitor's IP as reported by the host's proxy. Falls back to "unknown", which then shares one bucket. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** True when every rule allows this attempt. Each rule counts the attempt even when another one refuses it. */
export async function allow(checks: { limit: Limit; key: string }[]): Promise<boolean> {
  let ok = true;
  for (const { limit, key } of checks) {
    if (!(await takeRateLimit(limit.bucket, hashKey(key), limit.max, limit.windowSeconds))) ok = false;
  }
  return ok;
}
