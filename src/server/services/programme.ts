import "server-only";
import { cacheLife } from "next/cache";
import { normalisePhone } from "@/domain/phone";
import { championSchema, helpMessageSchema, interestSchema, organisationSchema, waitlistSchema } from "@/lib/validation";
import { supabaseProgrammeRepository as programme } from "@/server/repositories/programme";

// Names only, cached for a few minutes: this data changes rarely and is read on every application.
export async function listEmployers() {
  "use cache";
  cacheLife("minutes");
  return programme.listActiveEmployers();
}

export async function listCollectionPoints() {
  "use cache";
  cacheLife("minutes");
  return programme.listCollectionPoints();
}

export type WaitlistResult = { ok: true } | { ok: false; error: "invalid_input" };

/** Someone outside the launch states leaves their number so we can text them when it opens. */
export async function joinWaitlist(raw: unknown): Promise<WaitlistResult> {
  const parsed = waitlistSchema.safeParse(raw);
  const phone = parsed.success ? normalisePhone(parsed.data.phone) : null;
  if (!parsed.success || !phone) return { ok: false, error: "invalid_input" };
  await programme.addLead({
    kind: "waitlist",
    name: parsed.data.name,
    phone,
    message: `State: ${parsed.data.state}`,
  });
  return { ok: true };
}

// ---------------------------------------------------------------- other public forms

export type FormResult<T = object> = ({ ok: true } & T) | { ok: false; error: "invalid_input" };
const INVALID = { ok: false, error: "invalid_input" } as const;

/** An organisation asks to join. It starts "pending" until an IET administrator activates it. */
export async function registerOrganisation(raw: unknown): Promise<FormResult<{ reference: string }>> {
  const parsed = organisationSchema.safeParse(raw);
  const phone = parsed.success ? normalisePhone(parsed.data.contactPhone) : null;
  if (!parsed.success || !phone) return INVALID;
  if (parsed.data.website) return { ok: true, reference: "ORG-RECEIVED" }; // honeypot: look successful, save nothing
  const reference = await programme.addOrganisation({ ...parsed.data, contactPhone: phone });
  return { ok: true, reference };
}

/** Someone applies to be a Champion. The code only works once an administrator activates them. */
export async function registerChampion(raw: unknown): Promise<FormResult<{ code: string }>> {
  const parsed = championSchema.safeParse(raw);
  const phone = parsed.success ? normalisePhone(parsed.data.phone) : null;
  if (!parsed.success || !phone) return INVALID;
  if (parsed.data.website) return { ok: true, code: "CH-RECEIVED" };
  const code = await programme.addChampion({ ...parsed.data, phone });
  return { ok: true, code };
}

export async function sendHelpMessage(raw: unknown): Promise<FormResult> {
  const parsed = helpMessageSchema.safeParse(raw);
  const phone = parsed.success ? normalisePhone(parsed.data.phone) : null;
  if (!parsed.success || !phone) return INVALID;
  if (parsed.data.website) return { ok: true };
  await programme.addLead({ kind: "support", name: parsed.data.name, phone, message: `${parsed.data.topic}: ${parsed.data.message}` });
  return { ok: true };
}

/** "Register interest" for devices not yet priced, or "request a quote" for business devices. */
export async function registerInterest(raw: unknown): Promise<FormResult> {
  const parsed = interestSchema.safeParse(raw);
  const phone = parsed.success ? normalisePhone(parsed.data.phone) : null;
  if (!parsed.success || !phone) return INVALID;
  if (parsed.data.website) return { ok: true };
  await programme.addLead({
    kind: parsed.data.kind,
    name: parsed.data.name,
    phone,
    message: parsed.data.message,
    deviceId: parsed.data.deviceId,
  });
  return { ok: true };
}
