#!/usr/bin/env node
/**
 * Minimal, dependency-light database workflow for the ADFP Supabase project.
 *
 *   npm run db:status    show applied and pending migrations
 *   npm run db:migrate   apply pending migrations, in order, one transaction each
 *   npm run db:seed      load sample data (supabase/seed.sql). Sample data only.
 *   npm run db:test      run supabase/tests/*.sql, each inside a transaction that is rolled back
 *
 * Reads SUPABASE_DB_URL from the environment (npm scripts load .env.local).
 * Applied versions are recorded in supabase_migrations.schema_migrations, the same table the
 * Supabase CLI and dashboard use, so both tools stay in agreement.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = join(root, "supabase", "migrations");
const testsDir = join(root, "supabase", "tests");

const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("SUPABASE_DB_URL is not set. Add it to .env.local (see .env.example).");
  process.exit(1);
}

const sqlFiles = (dir) =>
  readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

const parse = (file) => {
  const m = /^(\d+)_(.+)\.sql$/.exec(file);
  if (!m) throw new Error(`Migration "${file}" must be named <timestamp>_<name>.sql`);
  return { file, version: m[1], name: m[2] };
};

// Supabase serves a certificate chain Node does not trust by default, so TLS is used without
// verifying the CA. Credentials are still encrypted in transit.
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });

async function ensureTable() {
  await client.query(`
    create schema if not exists supabase_migrations;
    create table if not exists supabase_migrations.schema_migrations (
      version text primary key, statements text[], name text
    );`);
}

async function applied() {
  const { rows } = await client.query("select version from supabase_migrations.schema_migrations");
  return new Set(rows.map((r) => r.version));
}

async function status() {
  await ensureTable();
  const done = await applied();
  for (const f of sqlFiles(migrationsDir)) {
    const { version, name } = parse(f);
    console.log(`${done.has(version) ? "applied " : "PENDING "} ${version}_${name}`);
  }
}

async function migrate() {
  await ensureTable();
  const done = await applied();
  let count = 0;
  for (const f of sqlFiles(migrationsDir)) {
    const { version, name } = parse(f);
    if (done.has(version)) continue;
    const sql = readFileSync(join(migrationsDir, f), "utf8");
    console.log(`applying ${version}_${name} ...`);
    try {
      await client.query("begin");
      await client.query(sql);
      await client.query(
        "insert into supabase_migrations.schema_migrations (version, name, statements) values ($1, $2, $3)",
        [version, name, [sql]],
      );
      await client.query("commit");
      count++;
    } catch (e) {
      await client.query("rollback");
      console.error(`FAILED ${f}: ${e.message}`);
      process.exit(1);
    }
  }
  console.log(count ? `Applied ${count} migration(s).` : "Database is up to date.");
}

async function seed() {
  await client.query(readFileSync(join(root, "supabase", "seed.sql"), "utf8"));
  console.log("Seed data loaded.");
}

async function test() {
  let failed = 0;
  for (const f of sqlFiles(testsDir)) {
    const sql = readFileSync(join(testsDir, f), "utf8");
    try {
      await client.query("begin");
      await client.query(sql);
      console.log(`pass  ${f}`);
    } catch (e) {
      failed++;
      console.error(`FAIL  ${f}: ${e.message}`);
    } finally {
      await client.query("rollback");
    }
  }
  if (failed) process.exit(1);
}

const commands = { status, migrate, seed, test };
const run = commands[process.argv[2]];
if (!run) {
  console.error(`Usage: node scripts/db.mjs <${Object.keys(commands).join("|")}>`);
  process.exit(1);
}

await client.connect();
try {
  await run();
} finally {
  await client.end();
}
