"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  finishMfaEnrolment,
  requireStaff,
  signInWithPassword,
  signOut,
  startMfaEnrolment,
  verifyMfaCode,
  type EnrolStart,
} from "@/server/auth/session";
import {
  actOnApplication,
  addApplicationNote,
  createStaff,
  setStaffDisabled,
  type ActionResult,
  type CreateStaffResult,
} from "@/server/services/portal";

const credentials = z.object({ email: z.email().max(160), password: z.string().min(1).max(200) });
const code6 = z.string().trim().regex(/^\d{6}$/);

export async function signInAction(input: { email: string; password: string }): Promise<{ ok: false; error: string } | never> {
  const parsed = credentials.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_credentials" };
  const res = await signInWithPassword(parsed.data.email, parsed.data.password);
  if (!res.ok) return res;
  redirect("/portal");
}

export async function signOutAction(): Promise<void> {
  await signOut();
  redirect("/portal/login");
}

export async function startEnrolmentAction(): Promise<EnrolStart> {
  return startMfaEnrolment();
}

export async function finishEnrolmentAction(input: { factorId: string; code: string }): Promise<{ ok: boolean }> {
  const code = code6.safeParse(input.code);
  if (!code.success || !z.uuid().safeParse(input.factorId).success) return { ok: false };
  const res = await finishMfaEnrolment(input.factorId, code.data);
  if (res.ok) redirect("/portal");
  return res;
}

export async function verifyMfaAction(input: { code: string }): Promise<{ ok: boolean }> {
  const code = code6.safeParse(input.code);
  if (!code.success) return { ok: false };
  const res = await verifyMfaCode(code.data);
  if (res.ok) redirect("/portal");
  return res;
}

export async function advanceAction(input: { code: string; action: "advance" | "decline"; note?: string }): Promise<ActionResult> {
  const session = await requireStaff();
  const res = await actOnApplication(session, input.code, input.action, input.note);
  revalidatePath("/portal", "layout");
  return res;
}

export async function addNoteAction(input: { code: string; body: string }): Promise<ActionResult> {
  const session = await requireStaff();
  const res = await addApplicationNote(session, input.code, input.body);
  revalidatePath(`/portal/applications/${input.code}`);
  return res;
}

export async function createStaffAction(input: unknown): Promise<CreateStaffResult> {
  const session = await requireStaff(["iet_admin"]);
  const res = await createStaff(session, input);
  revalidatePath("/portal/team");
  return res;
}

export async function setStaffDisabledAction(input: { userId: string; disabled: boolean }): Promise<ActionResult> {
  const session = await requireStaff(["iet_admin"]);
  const res = await setStaffDisabled(session, input.userId, input.disabled);
  revalidatePath("/portal/team");
  return res;
}
