# Supabase

Database schema and tests live here so the whole backend can be rebuilt anywhere.

- `migrations/` : every schema change as an ordered SQL file. Never edit a migration that has been applied; add a new one.
- `seed.sql` : sample data for local development and demos (no real customer data).
- `tests/` : database and Row Level Security tests (each policy proves what a role can and cannot do).

No Supabase project has been created yet. Creating one needs approval (external account, possible cost).
The first migration is part of Phase 0 in `docs/technical-plan.md`.
