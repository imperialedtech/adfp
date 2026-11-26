"use server";

import { redirect } from "next/navigation";
import { phoneInputSchema, verifyOtpSchema } from "@/lib/validation";
import type { SendResult } from "@/server/services/otp";
import { completeLogin, logout, requestLoginCode } from "@/server/services/tracking";

export async function sendLoginCodeAction(input: { phone: string }): Promise<SendResult> {
  const parsed = phoneInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_phone" };
  return requestLoginCode(parsed.data.phone);
}

export async function verifyLoginAction(input: { phone: string; code: string }): Promise<{ ok: false; error: string }> {
  const parsed = verifyOtpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "wrong_code" };
  const res = await completeLogin(parsed.data.phone, parsed.data.code);
  if (res.ok) redirect("/account");
  return res as { ok: false; error: string };
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect("/");
}
