"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { allow, clientIp, LIMITS } from "@/server/services/rate-limit";
import {
  changePassword,
  finishMfaEnrolment,
  requireStaff,
  signInWithPassword,
  signOut,
  startMfaEnrolment,
  verifyMfaCode,
  type EnrolStart,
} from "@/server/auth/session";
import {
  changeDevicePrice,
  createDevice,
  deleteDevice,
  updateDevice,
  uploadDevicePhoto,
  setChampionActive,
  setDeviceActive,
  setLeadHandled,
  setOrganisationStatus,
  type MutationResult,
} from "@/server/services/portal-programme";
import type { OrganisationStatus } from "@/domain/programme";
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
  const within = await allow([
    { limit: LIMITS.staffLoginPerIp, key: await clientIp() },
    { limit: LIMITS.staffLoginPerEmail, key: parsed.data.email.toLowerCase() },
  ]);
  if (!within) return { ok: false, error: "too_many_requests" };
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

// ---------------------------------------------------------------- programme tools

export async function setOrganisationStatusAction(input: { id: string; status: OrganisationStatus }): Promise<MutationResult> {
  const session = await requireStaff(["iet_admin"]);
  const res = await setOrganisationStatus(session, input.id, input.status);
  revalidatePath("/portal/organisations");
  return res;
}

export async function setChampionActiveAction(input: { id: string; active: boolean }): Promise<MutationResult> {
  const session = await requireStaff(["iet_admin"]);
  const res = await setChampionActive(session, input.id, input.active);
  revalidatePath("/portal/champions");
  return res;
}

export async function setLeadHandledAction(input: { id: string; handled: boolean }): Promise<MutationResult> {
  const session = await requireStaff(["iet_admin", "partnerships"]);
  const res = await setLeadHandled(session, input.id, input.handled);
  revalidatePath("/portal/inbox");
  return res;
}

export async function changePriceAction(input: unknown): Promise<MutationResult> {
  const session = await requireStaff(["iet_admin"]);
  const res = await changeDevicePrice(session, input);
  if (res.ok) updateTag("devices"); // public pages show the new price on the next view
  revalidatePath("/portal/devices");
  return res;
}

export async function setDeviceActiveAction(input: { deviceId: string; active: boolean }): Promise<MutationResult> {
  const session = await requireStaff(["iet_admin"]);
  const res = await setDeviceActive(session, input.deviceId, input.active);
  if (res.ok) updateTag("devices");
  revalidatePath("/portal/devices");
  return res;
}

export async function createDeviceAction(input: unknown): Promise<MutationResult> {
  const session = await requireStaff(["iet_admin"]);
  const res = await createDevice(session, input);
  if (res.ok) updateTag("devices");
  revalidatePath("/portal/devices");
  return res;
}

export async function updateDeviceAction(input: unknown): Promise<MutationResult> {
  const session = await requireStaff(["iet_admin"]);
  const res = await updateDevice(session, input);
  if (res.ok) updateTag("devices");
  revalidatePath("/portal/devices");
  return res;
}

export async function deleteDeviceAction(input: { deviceId: string }): Promise<MutationResult> {
  const session = await requireStaff(["iet_admin"]);
  const res = await deleteDevice(session, input.deviceId);
  if (res.ok) updateTag("devices");
  revalidatePath("/portal/devices");
  return res;
}

export async function uploadDevicePhotoAction(formData: FormData): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  const session = await requireStaff(["iet_admin"]);
  return uploadDevicePhoto(session, formData.get("photo"));
}

export async function changePasswordAction(input: { password: string }): Promise<{ ok: boolean; message?: string }> {
  await requireStaff();
  const parsed = z.string().min(12, "Use at least 12 characters").max(100).safeParse(input.password);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message };
  const res = await changePassword(parsed.data);
  return res.ok ? { ok: true } : { ok: false, message: "Could not change the password. Please try again." };
}
