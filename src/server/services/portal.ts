import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { canAddNotes, canManageTeam, canViewFullDetail } from "@/domain/permissions";
import { advance, decline, STAFF_ROLES, TransitionError } from "@/domain/status";
import type { StaffSession } from "@/server/auth/session";
import {
  type ApplicationDetail,
  type QueueRow,
  type StaffMember,
  supabaseStaffRepository as staff,
  teamAdmin,
} from "@/server/repositories/staff";

const CODE = /^ADFP-[A-HJ-NP-Z2-9]{6}$/;

export type ActionResult = { ok: true } | { ok: false; error: "not_found" | "not_allowed" | "invalid_input" | "failed" };

export async function listQueue(session: StaffSession): Promise<QueueRow[]> {
  return staff.listApplications(!canViewFullDetail(session.role));
}

/** Loads one application. Full-detail roles viewing personal data leave an audit entry. */
export async function getApplication(session: StaffSession, code: string): Promise<ApplicationDetail | null> {
  if (!CODE.test(code)) return null;
  const full = canViewFullDetail(session.role);
  const detail = await staff.findApplication(code, !full);
  if (detail && full) await staff.logAudit("viewed_application", "application", detail.id, { code });
  return detail;
}

/** The owning role advances (or, for LOTUS, declines) the application. Rules: src/domain/status.ts. */
export async function actOnApplication(
  session: StaffSession,
  code: string,
  action: "advance" | "decline",
  rawNote?: string,
): Promise<ActionResult> {
  if (!CODE.test(code)) return { ok: false, error: "invalid_input" };
  const note = z.string().trim().max(1000).optional().safeParse(rawNote);
  if (!note.success) return { ok: false, error: "invalid_input" };

  const detail = await staff.findApplication(code, !canViewFullDetail(session.role));
  if (!detail) return { ok: false, error: "not_found" };

  let target;
  try {
    target = action === "advance" ? advance(detail.status, session.role) : decline(detail.status, session.role);
  } catch (e) {
    if (e instanceof TransitionError) return { ok: false, error: "not_allowed" };
    throw e;
  }
  // The database repeats this check (trigger), so a bug here cannot let the wrong role through.
  try {
    await staff.advance(detail.id, target, note.data || undefined);
  } catch {
    return { ok: false, error: "failed" };
  }
  return { ok: true };
}

export async function addApplicationNote(session: StaffSession, code: string, rawBody: string): Promise<ActionResult> {
  if (!canAddNotes(session.role)) return { ok: false, error: "not_allowed" };
  const body = z.string().trim().min(1).max(1000).safeParse(rawBody);
  if (!body.success || !CODE.test(code)) return { ok: false, error: "invalid_input" };
  const detail = await staff.findApplication(code, false);
  if (!detail) return { ok: false, error: "not_found" };
  try {
    await staff.addNote(detail.id, session.userId, body.data);
  } catch {
    return { ok: false, error: "failed" };
  }
  return { ok: true };
}

// ---------------------------------------------------------------- team (IET administrators only)

const createStaffSchema = z.object({
  email: z.email().max(160).transform((v) => v.toLowerCase()),
  displayName: z.string().trim().min(1).max(120),
  role: z.enum(STAFF_ROLES),
});

export async function listTeam(session: StaffSession): Promise<StaffMember[]> {
  if (!canManageTeam(session.role)) return [];
  return staff.listStaff();
}

export type CreateStaffResult =
  | { ok: true; email: string; temporaryPassword: string }
  | { ok: false; error: "not_allowed" | "invalid_input" | "failed" };

/**
 * Creates a staff login with a one-time temporary password, shown once to the administrator.
 * The new person must enrol an authenticator app before they can do anything. (Email invitations
 * replace this when an email provider is configured.)
 */
export async function createStaff(session: StaffSession, raw: unknown): Promise<CreateStaffResult> {
  if (!canManageTeam(session.role)) return { ok: false, error: "not_allowed" };
  const parsed = createStaffSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid_input" };
  const temporaryPassword = randomBytes(12).toString("base64url");
  try {
    const id = await teamAdmin.createAccount({ ...parsed.data, password: temporaryPassword });
    await teamAdmin.audit(session.userId, session.role, "created_staff", id, { role: parsed.data.role });
  } catch {
    return { ok: false, error: "failed" };
  }
  return { ok: true, email: parsed.data.email, temporaryPassword };
}

export async function setStaffDisabled(session: StaffSession, userId: string, disabled: boolean): Promise<ActionResult> {
  if (!canManageTeam(session.role)) return { ok: false, error: "not_allowed" };
  if (!z.uuid().safeParse(userId).success) return { ok: false, error: "invalid_input" };
  if (userId === session.userId) return { ok: false, error: "not_allowed" }; // never lock yourself out
  try {
    await teamAdmin.setDisabled(userId, disabled);
    await teamAdmin.audit(session.userId, session.role, disabled ? "disabled_staff" : "enabled_staff", userId, {});
  } catch {
    return { ok: false, error: "failed" };
  }
  return { ok: true };
}
