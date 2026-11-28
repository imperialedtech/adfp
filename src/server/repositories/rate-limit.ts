import "server-only";
import { createAdminClient } from "./supabase-clients";

/** Records an attempt and says whether it is within the limit. The key must already be hashed. */
export async function takeRateLimit(bucket: string, keyHash: string, max: number, windowSeconds: number): Promise<boolean> {
  const { data, error } = await createAdminClient().rpc("take_rate_limit", {
    p_bucket: bucket,
    p_key_hash: keyHash,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(`Rate limit check failed: ${error.message}`);
  return data === true;
}
