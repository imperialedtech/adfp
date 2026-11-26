#!/usr/bin/env node
/**
 * Creates a staff login and profile. Use it for the FIRST IET administrator; after that, administrators
 * add people from the portal's Team page.
 *
 *   npm run staff:create -- someone@example.com "Full Name" iet_admin
 *
 * Roles: iet_admin | lotus_officer | t2_desk | partnerships
 * Prints a one-time temporary password. The person must set up an authenticator app at first sign-in.
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const ROLES = ["iet_admin", "lotus_officer", "t2_desk", "partnerships"];
const [email, displayName, role] = process.argv.slice(2);

if (!email || !displayName || !ROLES.includes(role)) {
  console.error(`Usage: npm run staff:create -- <email> "<Full Name>" <${ROLES.join("|")}>`);
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local");
  process.exit(1);
}

const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const password = randomBytes(12).toString("base64url");

const { data, error } = await admin.auth.admin.createUser({ email: email.toLowerCase(), password, email_confirm: true });
if (error || !data.user) {
  console.error("Could not create the login:", error?.message);
  process.exit(1);
}

const { error: profileError } = await admin
  .from("profiles")
  .insert({ id: data.user.id, kind: "staff", staff_role: role, display_name: displayName });
if (profileError) {
  await admin.auth.admin.deleteUser(data.user.id);
  console.error("Could not create the profile:", profileError.message);
  process.exit(1);
}

console.log(`Created ${role}: ${email}`);
console.log(`Temporary password (shown once): ${password}`);
console.log("Sign in at /portal/login, then set up the authenticator app.");
