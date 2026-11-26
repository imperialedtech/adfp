import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv, serverEnv } from "@/lib/env";

const noSession = { auth: { persistSession: false, autoRefreshToken: false } } as const;

/** Anonymous client: sees only what RLS allows the public (the catalogue). Safe for cached reads. */
export function createPublicClient() {
  const env = publicEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, noSession);
}

/**
 * Service-role client. Bypasses RLS: use only in trusted server code (applications from
 * anonymous visitors, OTP, partner callbacks) and always validate input first.
 */
export function createAdminClient() {
  const env = serverEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, noSession);
}
