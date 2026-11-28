#!/usr/bin/env node
/**
 * Turns two-factor sign-in for the partner portal on or off. One switch, kept in the database, so the website
 * and the database rules always agree.
 *
 *   npm run staff:mfa status
 *   npm run staff:mfa on     require an authenticator code at every staff sign-in (do this before real customer data)
 *   npm run staff:mfa off    password only
 *
 * When switching on, staff who have not set up an authenticator app are guided through it at their next sign-in.
 */
import pg from "pg";

const arg = process.argv[2];
if (!["on", "off", "status"].includes(arg ?? "")) {
  console.error("Usage: npm run staff:mfa -- on | off | status");
  process.exit(1);
}
const client = new pg.Client({ connectionString: process.env.SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  if (arg !== "status") {
    await client.query(
      "insert into public.app_settings (key, value) values ('staff_mfa_required', $1) on conflict (key) do update set value = excluded.value, updated_at = now()",
      [arg === "on" ? "true" : "false"],
    );
  }
  const { rows } = await client.query("select public.staff_mfa_required() as required");
  console.log(`Two-factor sign-in for staff is ${rows[0].required ? "ON (authenticator code required)" : "OFF (password only)"}.`);
} finally {
  await client.end();
}
