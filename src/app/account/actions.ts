"use server";

import { redirect } from "next/navigation";
import { loginSchema } from "@/lib/validation";
import { linkApplication, loginWithPassword, resetPassword, signUp, type AccountResult } from "@/server/services/accounts";
import { currentAccountId, loginWithCode, logout } from "@/server/services/tracking";

export async function loginAction(input: { code: string; phone: string }): Promise<{ ok: false; error: "not_found" | "too_many_requests" }> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "not_found" };
  const res = await loginWithCode(parsed.data.code, parsed.data.phone);
  if (res.ok) redirect("/account");
  return res;
}

export async function signUpAction(input: unknown): Promise<AccountResult> {
  const res = await signUp(input);
  if (res.ok) redirect("/account");
  return res;
}

export async function passwordLoginAction(input: unknown): Promise<AccountResult> {
  const res = await loginWithPassword(input);
  if (res.ok) redirect("/account");
  return res;
}

export async function resetPasswordAction(input: unknown): Promise<AccountResult> {
  const res = await resetPassword(input);
  if (res.ok) redirect("/account");
  return res;
}

export async function linkApplicationAction(input: unknown): Promise<AccountResult> {
  const id = await currentAccountId();
  if (!id) return { ok: false, error: "not_found" };
  return linkApplication(id, input);
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect("/");
}
