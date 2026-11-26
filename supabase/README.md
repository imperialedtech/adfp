# Supabase

Database schema and tests live here so the whole backend can be rebuilt anywhere.

- `migrations/` : every schema change as an ordered SQL file. Never edit a migration that has been applied; add a new one.
- `seed.sql` : sample catalogue for development and demos (no real customer data). Safe to re-run.
- `tests/` : database and Row Level Security tests, run in a transaction that is rolled back.

## Workflow

All commands read `SUPABASE_DB_URL` from `.env.local`.

| Command | What it does |
|---|---|
| `npm run db:status` | Lists applied and pending migrations |
| `npm run db:migrate` | Applies pending migrations in order, one transaction each |
| `npm run db:seed` | Loads the sample catalogue |
| `npm run db:test` | Runs `tests/*.sql` (RLS, role ownership, append-only history, price history) |
| `npm run test:portal` | Integration check against the real project: creates four temporary staff accounts, enrols two-factor, walks an application through every role, then deletes the accounts |
| `npm run test:programme` | Integration check of organisation, Champion, inbox and price permissions, and price history; cleans up after itself |
| `npm run staff:create -- <email> "<Name>" <role>` | Creates a staff login (use for the first IET administrator) |

Applied versions are recorded in `supabase_migrations.schema_migrations`, the table the Supabase CLI
and dashboard use, so the CLI can be adopted later without re-running anything.

## Migrations so far

| File | Purpose |
|---|---|
| `20261126200000_core_schema` | Tables, enums and constraints for people, catalogue, applications, programme and platform |
| `20261126200100_rules_and_guards` | Application codes, status-transition guard, automatic history events, append-only tables, price history |
| `20261126200200_row_level_security` | Default deny, per-role policies, `advance_application()`, masked view for T2 and partnerships |
| `20261126200300_price_history_same_instant` | Allows a price replaced within the same transaction |
| `20261127090000_submit_application` / `..090100_repayment_details` | Atomic application submission for server code (service role only) |
| `20261127100000_mask_canonical_phone` | Masks stored +234 numbers as 0803****290 |
| `20261128090000_staff_security` | Staff powers require two-factor (aal2); `log_audit()`; masked view lists devices |
| `20261128100000_advance_rejects_no_change` | Refuses a "step" to the status an application already has |
| `20261129090000_referrals_on_submit` | Applications can carry a Champion; a referral row is recorded |
| `20261129090100_programme_forms` | Columns for the public organisation and Champion forms; new Champions start inactive |

## Access model in one paragraph

Public visitors (publishable key) read the active catalogue and nothing else. Signed-in customers read only
their own records. LOTUS officers and IET admins read full application detail; T2 desk and partnerships read
only the masked view `applications_masked`. Nobody changes an application's status directly: staff call
`advance_application()`, and a trigger refuses any move the caller's role does not own. Anonymous applicants,
OTP and partner callbacks go through server code using the secret key.
