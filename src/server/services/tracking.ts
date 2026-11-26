import "server-only";
import { getCustomerPhone, startCustomerSession, endCustomerSession } from "@/server/auth/customer-session";
import { supabaseApplicationRepository as applications, type TrackedApplication } from "@/server/repositories/applications";
import { sendOtp, verifyOtp, type SendResult } from "@/server/services/otp";

export type { TrackedApplication };

const CODE = /^ADFP-[A-HJ-NP-Z2-9]{6}$/;

/** Public tracking by application code. Returns first name, devices and progress only. */
export async function trackByCode(rawCode: string): Promise<TrackedApplication | null> {
  const code = rawCode.trim().toUpperCase();
  if (!CODE.test(code)) return null;
  return applications.findTrackedByCode(code);
}

export const requestLoginCode = (phone: string): Promise<SendResult> => sendOtp(phone);

export type LoginResult = { ok: true } | { ok: false; error: string };

/** Verifies the one-time code and, if right, signs the customer in (7-day cookie). */
export async function completeLogin(phone: string, code: string): Promise<LoginResult> {
  const res = await verifyOtp(phone, code);
  if (!res.ok) return res;
  await startCustomerSession(res.phone);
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
