# ADFP: Affordable Devices Financing Program

Website, customer account and partner portal for the ADFP programme, a partnership of Imperial EdTech, LOTUS Bank and T2 Mobile.

**Status:** Phase 0 (foundation). Nothing here handles real customer data yet. See the Production Gate in the technical plan.

## Where to look

| Path | What it holds |
|---|---|
| `docs/technical-plan.md` | Architecture, data model, security, build phases, migration plan |
| `docs/ADFP-Partner-Information-Request.docx` | The document sent to partners for the information we are blocked on |
| `design/adfp-website-design.html` | Original clickable HTML reference design (open in a browser) |
| Design canvas | https://claude.ai/artifact/Tw1gVJ72PZDhbfxNuJBoB4 (screens) |
| `src/domain` | Pure TypeScript rules: pricing, status workflow |
| `src/server` | Services, repositories, partner adapters, auth |
| `src/app`, `src/components` | Screens and UI. They call services only |
| `supabase/` | Database migrations, seed data and tests (added from Phase 0 onward) |

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · Supabase (Postgres, Auth) · Vitest

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in values
npm run db:migrate            # create the schema
npm run db:seed               # sample catalogue
npm run dev                   # http://localhost:3000
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint, including the architecture boundary rules |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests |
| `npm run db:status` / `db:migrate` / `db:seed` / `db:test` | Database workflow (see `supabase/README.md`) |

## Rules that keep migration cheap

1. Screens (`src/app`, `src/components`) never import Supabase, repositories or adapters. They call `src/server/services`.
2. Only `src/server/repositories` (and `src/server/auth`) import Supabase.
3. `src/domain` imports nothing from the framework or the database.
4. Every schema change is a SQL file in `supabase/migrations`.
5. LOTUS, T2 and SMS stay behind adapters in `src/server/adapters` (mock by default).

ESLint enforces rules 1 to 3.
