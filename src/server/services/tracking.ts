import "server-only";
import { getCustomerPhone, startCustomerSession, endCustomerSession } from "@/server/auth/customer-session";
import { supabaseApplicationRepository as applications, type TrackedApplication } from "@/server/repositories/applications";
import { normalisePhone } from "@/domain/phone";
import { allow, clientIp, LIMITS } from "@/server/services/rate-limit";

export type { TrackedApplication };

const CODE = /^ADFP-[A-HJ-NP-Z2-9]{6}$/;

/** Public tracking by application code. Returns first name, devices and progress only. */
export async function trackByCode(rawCode: string): Promise<TrackedApplication | null> {
  const code = rawCode.trim().toUpperCase();
  if (!CODE.test(code)) return null;
  return applications.findTrackedByCode(code);
}

export type LoginResult = { ok: true } | { ok: false; error: "not_found" | "too_many_requests" };

/**
 * Signs a customer in with the application code they were given plus the phone number on that application.
 * No SMS yet: the code is the secret. The answer never says which of the two was wrong.
 */
export async function loginWithCode(rawCode: string, rawPhone: string): Promise<LoginResult> {
  const phone = normalisePhone(rawPhone);
  const code = rawCode.trim().toUpperCase();
  const within = await allow([
    { limit: LIMITS.loginPerIp, key: await clientIp() },
    ...(phone ? [{ limit: LIMITS.loginPerPhone, key: phone }] : []),
  ]);
  if (!within) return { ok: false, error: "too_many_requests" };
  if (!phone || !CODE.test(code)) return { ok: false, error: "not_found" };
  const mine = await applications.listTrackedByPhone(phone);
  if (!mine.some((a) => a.code === code)) return { ok: false, error: "not_found" };
  await startCustomerSession(phone);
  return { ok: true };
}

export async function logout(): Promise<void> {
  await endCustomerSession();
}

/** The signed-in customer's applications, or null when nobody is signed in. */
export async function getAccount(): Promise<{ phone: string; applications: TrackedApplication[] } | null> {
  const phone = await getCustomerPhone();
  if (!phone) return null;
  return { phone, applications: await applications.listTrackedByPhone(phone) };
}
