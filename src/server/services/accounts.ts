import "server-only";
import { normalisePhone } from "@/domain/phone";
import { DUMMY_HASH, hashPassword, verifyPassword } from "@/server/auth/password";
import { startAccountSession } from "@/server/auth/customer-session";
import { customerAccounts } from "@/server/repositories/customer-accounts";
import { allow, clientIp, LIMITS } from "@/server/services/rate-limit";
import { linkApplicationSchema, passwordLoginSchema, resetPasswordSchema, signupSchema } from "@/lib/validation";

const CODE = /^ADFP-[A-HJ-NP-Z2-9]{6}$/;
const normaliseEmail = (e: string) => e.trim().toLowerCase();
const normaliseCode = (c: string) => c.trim().toUpperCase();

export type AccountResult =
  | { ok: true }
  | { ok: false; error: "invalid_input" | "email_taken" | "bad_credentials" | "not_found" | "too_many_requests"; message?: string };

/** Proof that the person knows an application: its code plus the phone number on it. */
async function proves(code: string, phone: string): Promise<boolean> {
  const p = normalisePhone(phone);
  const c = normaliseCode(code);
  return Boolean(p && CODE.test(c) && (await customerAccounts.codeMatchesPhone(c, p)));
}

export async function signUp(raw: unknown): Promise<AccountResult> {
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid_input", message: parsed.error.issues[0]?.message };
  if (!(await allow([{ limit: LIMITS.signupPerIp, key: await clientIp() }]))) return { ok: false, error: "too_many_requests" };
  const { fullName, password, code, phone } = parsed.data;
  const email = normaliseEmail(parsed.data.email);

  const proof = code && phone ? await proves(code, phone) : null;
  if (code && phone && !proof) return { ok: false, error: "not_found", message: "We could not find an application with that code and phone number." };

  const id = await customerAccounts.create(email, fullName.trim(), await hashPassword(password));
  if (id === "email_taken") return { ok: false, error: "email_taken" };
  if (proof && code) await customerAccounts.linkByCode(id, normaliseCode(code));
  await startAccountSession(id);
  return { ok: true };
}

export async function loginWithPassword(raw: unknown): Promise<AccountResult> {
  const parsed = passwordLoginSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "bad_credentials" };
  const email = normaliseEmail(parsed.data.email);
  const within = await allow([
    { limit: LIMITS.passwordLoginPerIp, key: await clientIp() },
    { limit: LIMITS.passwordLoginPerEmail, key: email },
  ]);
  if (!within) return { ok: false, error: "too_many_requests" };
  const account = await customerAccounts.findByEmail(email);
  // Always do the same work, so timing does not reveal whether the email has an account.
  const ok = await verifyPassword(parsed.data.password, account?.passwordHash ?? DUMMY_HASH);
  if (!account || !ok) return { ok: false, error: "bad_credentials" };
  await customerAccounts.touchLogin(account.id);
  await startAccountSession(account.id);
  return { ok: true };
}

/** Adds an existing application to the signed-in account. */
export async function linkApplication(accountId: string, raw: unknown): Promise<AccountResult> {
  const parsed = linkApplicationSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid_input" };
  if (!(await allow([{ limit: LIMITS.linkPerAccount, key: accountId }]))) return { ok: false, error: "too_many_requests" };
  if (!(await proves(parsed.data.code, parsed.data.phone))) return { ok: false, error: "not_found" };
  return (await customerAccounts.linkByCode(accountId, normaliseCode(parsed.data.code))) ? { ok: true } : { ok: false, error: "not_found" };
}

/**
 * Forgot password, with no email or SMS: the person proves they own the account by giving the code and phone of
 * an application already linked to it. The answer never says which part was wrong.
 */
export async function resetPassword(raw: unknown): Promise<AccountResult> {
  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid_input", message: parsed.error.issues[0]?.message };
  const email = normaliseEmail(parsed.data.email);
  const within = await allow([
    { limit: LIMITS.resetPerIp, key: await clientIp() },
    { limit: LIMITS.resetPerEmail, key: email },
  ]);
  if (!within) return { ok: false, error: "too_many_requests" };
  const account = await customerAccounts.findByEmail(email);
  const code = normaliseCode(parsed.data.code);
  const good =
    account &&
    (await proves(code, parsed.data.phone)) &&
    (await customerAccounts.isLinked(account.id, code));
  if (!account || !good) return { ok: false, error: "not_found" };
  await customerAccounts.setPassword(account.id, await hashPassword(parsed.data.password));
  await startAccountSession(account.id);
  return { ok: true };
}

export async function getAccountProfile(accountId: string): Promise<{ email: string; fullName: string } | null> {
  const a = await customerAccounts.findById(accountId);
  return a ? { email: a.email, fullName: a.fullName } : null;
}
