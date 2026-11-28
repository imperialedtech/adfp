import "server-only";
import { endCustomerSession, getCustomerIdentity, startCustomerSession } from "@/server/auth/customer-session";
import { supabaseApplicationRepository as applications, type TrackedApplication } from "@/server/repositories/applications";
import { formatPhone, normalisePhone } from "@/domain/phone";
import { getAccountProfile } from "@/server/services/accounts";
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

export type AccountView = {
  /** What to show as "signed in as": the email, or the phone number for code logins. */
  label: string;
  /** True for email accounts, which can add more applications by code. */
  hasAccount: boolean;
  applications: TrackedApplication[];
};

/** The signed-in customer's applications, or null when nobody is signed in. */
export async function getAccount(): Promise<AccountView | null> {
  const who = await getCustomerIdentity();
  if (!who) return null;
  if (who.account) {
    const profile = await getAccountProfile(who.account);
    if (!profile) return null;
    return { label: profile.email, hasAccount: true, applications: await applications.listTrackedByAccount(who.account) };
  }
  if (who.phone) {
    return { label: formatPhone(who.phone), hasAccount: false, applications: await applications.listTrackedByPhone(who.phone) };
  }
  return null;
}

/** Name and email of the signed-in account, used to prefill the application form. */
export async function signedInProfile(): Promise<{ fullName: string; email: string } | null> {
  const id = await currentAccountId();
  return id ? getAccountProfile(id) : null;
}

/** True when the visitor holds a valid session. A cookie for an account that no longer exists does not count. */
export async function isSignedIn(): Promise<boolean> {
  const who = await getCustomerIdentity();
  if (!who) return false;
  if (who.account) return Boolean(await getAccountProfile(who.account));
  return Boolean(who.phone);
}

/** The signed-in account's id, if the visitor signed in with email and password. */
export async function currentAccountId(): Promise<string | null> {
  return (await getCustomerIdentity())?.account ?? null;
}
