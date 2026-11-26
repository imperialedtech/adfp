import "server-only";
import { cacheLife } from "next/cache";
import { normalisePhone } from "@/domain/phone";
import { waitlistSchema } from "@/lib/validation";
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
