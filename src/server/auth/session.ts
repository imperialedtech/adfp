import "server-only";
import { redirect } from "next/navigation";
import type { StaffRole } from "@/domain/status";
import { createUserClient } from "@/server/repositories/supabase-clients";

export type StaffSession = { userId: string; email: string; role: StaffRole; displayName: string };

/** Where a visitor to the portal stands. Only "ready" may see or change staff data. */
export type AuthState =
  | { state: "anonymous" }
  | { state: "not_staff" }
  | { state: "needs_mfa_enrol" }
  | { state: "needs_mfa_verify" }
  | { state: "ready"; session: StaffSession };

export async function getAuthState(): Promise<AuthState> {
  const supabase = await createUserClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return { state: "anonymous" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("kind, staff_role, display_name, disabled")
    .eq("id", user.id)
    .maybeSingle<{ kind: string; staff_role: StaffRole | null; display_name: string; disabled: boolean }>();
  if (!profile || profile.kind !== "staff" || !profile.staff_role || profile.disabled) return { state: "not_staff" };

  // Two-factor is a switch kept in the database (see staff_mfa_required). When it is off, a password is enough.
  const { data: mfaRequired } = await supabase.rpc("staff_mfa_required");
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (mfaRequired === false || aal?.currentLevel === "aal2") {
    return {
      state: "ready",
      session: {
        userId: user.id,
        email: user.email ?? "",
        role: profile.staff_role,
        displayName: profile.display_name || user.email || "Staff",
      },
    };
  }
  return { state: aal?.nextLevel === "aal2" ? "needs_mfa_verify" : "needs_mfa_enrol" };
}

const SIGN_IN_PATH: Record<Exclude<AuthState["state"], "ready">, string> = {
  anonymous: "/portal/login",
  not_staff: "/portal/login?error=not_staff",
  needs_mfa_enrol: "/portal/mfa/enrol",
  needs_mfa_verify: "/portal/mfa",
};

/** Use at the top of every portal page and action. Redirects anyone who is not fully signed in. */
export async function requireStaff(allowed?: readonly StaffRole[]): Promise<StaffSession> {
  const auth = await getAuthState();
  if (auth.state !== "ready") redirect(SIGN_IN_PATH[auth.state]);
  if (allowed && !allowed.includes(auth.session.role)) redirect("/portal?error=forbidden");
  return auth.session;
}

export type SignInResult = { ok: true } | { ok: false; error: "invalid_credentials" };

export async function signInWithPassword(email: string, password: string): Promise<SignInResult> {
  const supabase = await createUserClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? { ok: false, error: "invalid_credentials" } : { ok: true };
}

/** Sets a new password for the signed-in staff member. */
export async function changePassword(newPassword: string): Promise<{ ok: boolean }> {
  const supabase = await createUserClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  return { ok: !error };
}

export async function signOut(): Promise<void> {
  const supabase = await createUserClient();
  await supabase.auth.signOut();
}

// ---------------------------------------------------------------- two-factor (authenticator app)

export type EnrolStart = { ok: true; factorId: string; qrCode: string; secret: string } | { ok: false };

/** Starts enrolment for the signed-in staff member, clearing any half-finished attempt first. */
export async function startMfaEnrolment(): Promise<EnrolStart> {
  const supabase = await createUserClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false };

  const { data: factors } = await supabase.auth.mfa.listFactors();
  for (const f of factors?.all ?? []) {
    if (f.factor_type === "totp" && f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "ADFP portal" });
  if (error || !data) return { ok: false };
  return { ok: true, factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

export async function finishMfaEnrolment(factorId: string, code: string): Promise<{ ok: boolean }> {
  const supabase = await createUserClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  return { ok: !error };
}

/** Second step of every sign-in: the 6-digit code from the authenticator app. */
export async function verifyMfaCode(code: string): Promise<{ ok: boolean }> {
  const supabase = await createUserClient();
  const { data } = await supabase.auth.mfa.listFactors();
  const factor = data?.totp.find((f) => f.status === "verified");
  if (!factor) return { ok: false };
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  return { ok: !error };
}
