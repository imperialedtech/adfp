import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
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

/**
 * Client acting as the signed-in person (cookie session). RLS applies to every query, so this is
 * the one to use for staff reads and writes. Needs a request, so it cannot run in cached code.
 */
export async function createUserClient() {
  const env = publicEnv();
  const store = await cookies();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component, which cannot set cookies. proxy.ts refreshes sessions.
        }
      },
    },
  });
}
