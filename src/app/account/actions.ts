"use server";

import { redirect } from "next/navigation";
import { loginSchema } from "@/lib/validation";
import { loginWithCode, logout } from "@/server/services/tracking";

export async function loginAction(input: { code: string; phone: string }): Promise<{ ok: false; error: "not_found" | "too_many_requests" }> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "not_found" };
  const res = await loginWithCode(parsed.data.code, parsed.data.phone);
  if (res.ok) redirect("/account");
  return res;
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect("/");
}
