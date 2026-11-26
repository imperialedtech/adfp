import "server-only";
import { createAdminClient } from "./supabase-clients";

export type OtpChallenge = { id: string; code_hash: string; expires_at: string; attempts: number };

export interface OtpRepository {
  create(input: { phone: string; codeHash: string; expiresAt: Date }): Promise<void>;
  countSince(phone: string, since: Date): Promise<number>;
  latestOpen(phone: string): Promise<OtpChallenge | null>;
  recordAttempt(id: string, attempts: number): Promise<void>;
  consume(id: string): Promise<void>;
}

function fail(what: string, message: string): never {
  throw new Error(`${what}: ${message}`);
}

export const supabaseOtpRepository: OtpRepository = {
  async create({ phone, codeHash, expiresAt }) {
    const { error } = await createAdminClient()
      .from("otp_challenges")
      .insert({ phone, code_hash: codeHash, expires_at: expiresAt.toISOString() });
    if (error) fail("Could not store code", error.message);
  },

  async countSince(phone, since) {
    const { count, error } = await createAdminClient()
      .from("otp_challenges")
      .select("id", { count: "exact", head: true })
      .eq("phone", phone)
      .gte("created_at", since.toISOString());
    if (error) fail("Could not count codes", error.message);
    return count ?? 0;
  },

  async latestOpen(phone) {
    const { data, error } = await createAdminClient()
      .from("otp_challenges")
      .select("id, code_hash, expires_at, attempts")
      .eq("phone", phone)
      .is("consumed_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<OtpChallenge>();
    if (error) fail("Could not read code", error.message);
    return data;
  },

  async recordAttempt(id, attempts) {
    const { error } = await createAdminClient().from("otp_challenges").update({ attempts }).eq("id", id);
    if (error) fail("Could not record attempt", error.message);
  },

  async consume(id) {
    const { error } = await createAdminClient()
      .from("otp_challenges")
      .update({ consumed_at: new Date().toISOString() })
      .eq("id", id);
    if (error) fail("Could not consume code", error.message);
  },
};
