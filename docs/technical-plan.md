# ADFP Technical Implementation Plan

Status: Draft 1 · 26 November 2026 · Owner: Imperial EdTech programme team

This plan covers how we build the ADFP website and partner portal on Supabase now, keep the option to move to a dedicated backend later, and avoid anything that delays a working, presentable product.

---

## 1. Goals and ground rules

**Goal.** Ship a working ADFP website, customer account and partner portal that can be shown to stakeholders and, if they approve, used for a pilot. Build it so that moving to a dedicated backend later is a planned migration, not a rewrite.

**Ground rules**

1. **Working beats perfect.** No paid infrastructure or servers to run until the programme needs them.
2. **Stay portable.** Plain Postgres, SQL migrations in the repo, and one narrow seam between the screens and the data.
3. **Partners are mocked, not guessed.** LOTUS Bank, T2 Mobile and SMS sit behind interfaces with fake versions until real answers arrive (see `ADFP-Partner-Information-Request.docx`).
4. **No real customer data until the Production Gate (section 12) is passed.** Until then every record is sample data and the site says so.
5. **Security on the server, never only in the screen.** The current design keeps everything in the browser; the real build must not.
6. **One developer plus Claude.** Every choice favours fewer moving parts and boring, well-documented tools.

---

## 2. Decisions

| Area | Decision | Why | Revisit when |
|---|---|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS | Fast public pages, good SEO, one language | Never planned |
| Backend now | Supabase: Postgres, Auth, Storage, Row Level Security | Real database and login with no servers to run or pay for | Migration triggers (section 11) |
| Server logic | Next.js server actions and route handlers calling a service layer | Keeps all rules in our code, not scattered in the UI | Moves to a standalone API at migration |
| Validation | Zod schemas shared by forms and server | One definition of every input rule | - |
| Hosting (web) | Cloudflare Pages, Netlify or Vercel | Free or cheap, global CDN. Vercel's free plan limits commercial use, so check each plan's current terms before picking | Before the first public link |
| Data region | Supabase region nearest Nigeria (South Africa, Cape Town, if offered) | Lowest latency available | Partner answer to item A2 |
| Tests | Vitest (unit), Playwright (end to end), pgTAP or SQL tests (database rules) | Covers rules, journeys and security | - |
| CI | GitHub Actions: lint, type check, tests, migration check | Catches breakage before deploy | - |

Costs: Supabase free tier for development; **Supabase Pro (about $25 a month) for any always-on demo or pilot**, because free projects pause when idle. Confirm current prices and limits before committing.

---

## 3. Architecture

```
 Browser (customer or partner staff)
        |
        v
 Next.js app  ---------------------------------------------
   Pages & components (UI only; no data logic)             |
        |                                                  |
        v                                                  |
   Server actions / route handlers (validate input, check role)
        |
        v
   Service layer  (business rules: eligibility, pricing,
        |          status workflow, permissions)
        |
   +----+--------------------+
   |                         |
   v                         v
 Repositories            Partner adapters
 (interfaces)            LotusAdapter  T2Adapter  SmsAdapter
   |                     (each: mock now, live later)
   v
 Supabase Postgres  (RLS as a second lock)
```

**The seam that makes migration cheap:** screens never talk to the database directly. They call server code, which calls *repository interfaces*. Today those interfaces are implemented with Supabase. At migration we implement them against another database or a separate API and the screens do not change.

Supabase features we use, and how we keep each replaceable:

| Feature | Use | Replacement path |
|---|---|---|
| Postgres | All data | Any managed Postgres (dump and restore) |
| Auth | Staff and customer login | Auth.js, Keycloak or a custom service, behind an `AuthService` interface |
| RLS | Second layer of defence | Rewrite as service-layer checks (already present) |
| Storage | Documents (later) | S3-compatible storage behind a `FileStore` interface |
| Realtime | Not used at first | - |

---

## 4. Repository layout

```
adfp/
  design/                 reference design (HTML) and design exports
  docs/                   plans, partner document, decision records
  supabase/
    migrations/           every schema change, as SQL, in order
    seed.sql              sample data
    tests/                database and RLS tests
  src/
    app/                  routes (public site, account, /portal)
    components/           UI building blocks
    domain/               pure TypeScript: types, pricing, status rules
    server/
      services/           use-cases (applyForDevice, advanceStatus ...)
      repositories/       interfaces + supabase implementations
      adapters/           lotus/, t2/, sms/  (interface, mock, live)
      auth/               AuthService + role checks
    lib/                  validation schemas, formatting, config
  e2e/                    Playwright tests
```

Import rules (enforced by lint): `app` and `components` may import `server/services` only. `domain` imports nothing. Only `repositories` may import the Supabase client.

---

## 5. Data model (version 1)

Names are illustrative; final SQL lives in `supabase/migrations`.

**People and access**
- `profiles` (one per login): role, display name, linked organisation.
- `staff_roles`: `iet_admin`, `lotus_officer`, `t2_desk`, `partnerships`.
- `customers`: name, phone (verified), email, state, address, earning type, employer or business details. **No BVN, ID number or bank details are ever stored.**
- `consents`: what was agreed, which version of the text, when.

**Catalogue**
- `devices`: category, name, specs, images, flags.
- `device_prices`: price, monthly amount per period, stock, effective dates (history kept, so price changes are traceable).
- `pricing_rules`: how monthly amounts are derived once LOTUS confirms rates.

**Applications**
- `eligibility_checks`: the four answers and result, optionally linked to a customer.
- `applications`: customer, repayment route, period, delivery choice, status, application code.
- `application_items`: devices in the application with price snapshot.
- `application_events`: append-only history of every status change (who, what, when, from which partner). This is the audit trail.
- `application_notes`: internal notes.
- `repayment_schedules`, `repayments`: due dates, amounts, status (filled from LOTUS data in time).

**Programme**
- `organisations`, `organisation_codes`: employers and groups, repayment route, status.
- `champions`, `referrals`: Champions and attributed applications.
- `leads`: support messages, quote requests, device interest, waitlist.
- `locations`: T2 shops and LOTUS branches for collection.

**Platform**
- `audit_log`: staff actions on sensitive data (viewing, exporting, price changes).
- `outbox`: messages waiting to go to partners, with retry and idempotency key.
- `inbound_events`: partner callbacks received, stored before processing.
- `otp_challenges`: hashed code, expiry, attempt count.

### Status workflow

```
submitted -> with_lotus -> approved -> device_setup -> sim_active
                |                                         |
                +-> declined                               v
                          out_for_delivery | ready_for_collection -> delivered
```

Each transition is owned by exactly one role (LOTUS decides, IET sets up and delivers, T2 activates). The rule lives in `domain/` and is tested; the database also refuses illegal transitions.

---

## 6. Security design

| Concern | Approach |
|---|---|
| Who can see what | RLS on every table, default deny. Role comes from the signed-in profile, never from the browser. |
| Masking for T2 and partnerships | Views that return masked names and phones for those roles; they cannot read the base table. |
| Staff login | Email login with mandatory two-factor (authenticator app). Accounts are invited by an IET admin only. |
| Customer login | Phone number and one-time code. Until an SMS provider is chosen, use Supabase's test-number feature or a fixed demo code, clearly labelled. |
| OTP abuse | Hashed codes, short expiry, attempt limits, per-number and per-IP rate limits. |
| Secrets | Service-role keys exist only on the server. Never in client code or the repo. |
| Input | All input validated with Zod on the server. Output escaped (the demo builds HTML strings; the real build uses React). |
| Web hardening | Content Security Policy, secure cookies, CSRF protection on actions, dependency scanning. |
| Audit | `application_events` and `audit_log` are append-only. No one can edit or delete them through the app. |
| Data minimisation | Collect only what is needed. Retention rules set once partners answer item A1. |
| Backups | Daily backups on Pro, point-in-time recovery as an add-on once real data exists. Restore tested before the Production Gate. |

---

## 7. Partner adapters (the mock-to-live plan)

Each adapter has one interface, a **mock** (default now) and a **live** implementation added when the partner is ready. A config flag per adapter (`mock` or `live`) switches modes.

| Adapter | Interface (examples) | Mock behaviour | Unblocked by |
|---|---|---|---|
| `LotusAdapter` | `submitApplication`, `receiveDecision`, `getRepaymentStatus` | LOTUS officer in the portal makes the decision; mock writes the result back | L1 to L10 |
| `T2Adapter` | `requestSimActivation`, `receiveActivationResult` | T2 desk user clicks activate in the portal | T1 to T6 |
| `SmsAdapter` | `sendOtp`, `sendStatusUpdate` | Logs messages; shows demo code | T4 |
| `PaymentFeed` | `receivePaymentEvents` | Generated sample schedule | L5, L6, L7 |

Reliability pattern for the live versions: write to `outbox`, send with retries, attach an idempotency key, store every inbound callback in `inbound_events` before acting on it, and reconcile daily. Building this pattern now means going live is configuration, not redesign.

The partner portal doubles as the simulator: because each partner role can perform its step by hand, the whole journey works end to end with no integrations.

---

## 8. Frontend plan

- Extract design tokens (colours, type, spacing, radius, shadows) from the reference design into Tailwind config. Brand colours: indigo, red, teal and orange accents; typeface Plus Jakarta Sans.
- Build a small component library first: buttons, fields, option cards, device card, step bar, timeline, table, tag, toast, drawer.
- Public pages use static generation with periodic refresh, so they load fast from a CDN even under heavy traffic.
- Performance budget for Nigerian mobile networks: small JavaScript, responsive optimised images, system font fallback, test on a throttled connection.
- Accessibility: keyboard use, visible focus, contrast checks, screen reader labels (the design already uses radio groups and ARIA).
- Language: English first; structure text so Hausa, Yoruba, Igbo and Pidgin can be added later.

Route map (from the reference design): `/`, `/how-it-works`, `/devices`, `/devices/[id]`, `/eligibility`, `/eligibility/result`, `/apply/*` (five steps), `/track`, `/login`, `/account`, `/organisations`, `/champions`, `/help`, `/faq`, `/privacy`, `/terms`, `/partners`, and `/portal/*` for staff (overview, applications, devices and prices, organisations, champions, leads, repayments, reports, team).

---

## 9. Build phases

Each phase ends with something demonstrable and a checklist that must pass.

**Phase 0: Foundation**
- Repository, CI, formatting, lint rules for the import boundaries.
- Supabase project (dev), local Supabase for development, migration workflow.
- Design tokens and base components.
- Exit: empty app deploys from CI to a preview link.

**Phase 1: Public site**
- Home, how it works, devices list and detail, FAQ, help, legal placeholders, partners.
- Devices and prices read from the database.
- Exit: full public site live on a preview link, mobile-first, passes accessibility checks.

**Phase 2: Eligibility and application**
- Eligibility check with waitlist, device bag, five-step application, consent record, phone verification.
- Application saved to the database; LOTUS step handled by the mock adapter.
- Exit: a person can go from home page to a submitted application, with data stored.

**Phase 3: Partner portal and roles**
- Staff invites, two-factor login, four roles, masking, RLS, audit log.
- Applications queue, detail, next-step buttons, notes, status history.
- Exit: LOTUS, IET and T2 roles each move an application through their own step, and cannot do anyone else's.

**Phase 4: Tracking and account**
- Track by code, customer login, account page, repayment schedule (sample), status updates visible live.
- Exit: a status change made in the portal appears for the customer.

**Phase 5: Programme tools**
- Organisation registration and activation, Champions, leads inbox, device and price admin, reports and CSV export.
- Exit: every page in the reference design has a working, database-backed equivalent.

**Phase 6: Hardening and demo polish**
- Rate limits, abuse tests, error and empty states, performance pass, security review, backup and restore test, demo script and clean sample data.
- Exit: demo-ready, with a written list of what is real and what is simulated.

**Phase 7: Production gate** (see section 12). Only after partner answers arrive.

---

## 10. Testing and quality

- **Domain tests:** pricing, eligibility routing, status transitions, masking rules.
- **Database tests:** every RLS policy has a test proving a role can and cannot read or write.
- **End-to-end:** the main customer journey, the three partner steps, and one failure path per area.
- **Accessibility and performance** checks in CI on key pages.
- **Definition of done:** typed, validated, tested, no console errors, works at phone width, no hard-coded partner promises that are still unconfirmed.

---

## 11. Migration plan: from Supabase to a dedicated backend

**Triggers. Start planning the move when any of these is true**

- Real customer data is about to be collected and partners or regulators require a specific hosting location or standard.
- A partner integration needs long-running or scheduled jobs that do not fit the current setup.
- Monthly cost or database limits approach a plan ceiling.
- Sustained traffic or database load causes slow pages.
- The programme moves from pilot to national rollout.

**Steps (in order, each reversible)**

1. **Freeze the contract.** Repository interfaces and service signatures are already the contract.
2. **Stand up the new Postgres** where partners require it. Restore from a database dump and run migrations.
3. **Swap repository implementations** to point at the new database. Screens do not change.
4. **Extract the service layer** into a standalone API (for example NestJS) if needed. The `domain` and `services` code moves as is.
5. **Replace Auth** behind `AuthService`; migrate users and require a password or code reset.
6. **Move files and jobs**, then retire Supabase.
7. **Cut over** with a rehearsal, a short read-only window, and a rollback plan.

**Lock-in inventory:** Auth, RLS policies, Storage. All three are behind interfaces or duplicated in service checks by design.

If the partners want a dedicated cloud before launch, steps 2 to 7 happen before any real customers join, which is the cheapest time to do it.

---

## 12. Production Gate

Real customer data is not accepted until **all** of these are true:

- [ ] Partners have answered data ownership, retention and location (A1, A2) and approved the privacy notice and terms.
- [ ] Hosting decision confirmed against those answers (stay on Supabase Pro, or migrate first).
- [ ] Data processing agreement in place with every service that touches personal data.
- [ ] Registration and obligations under the Nigeria Data Protection Act reviewed by the partners' data protection officers.
- [ ] Real SMS provider live with a registered sender name.
- [ ] LOTUS Bank connection live and tested, or a manual process agreed and documented.
- [ ] Two-factor enforced for all staff; roles reviewed by each partner.
- [ ] Backups with point-in-time recovery enabled, and a restore tested.
- [ ] Independent security review of authentication, RLS and file handling.
- [ ] Monitoring and alerts, an incident contact list and a breach response process.
- [ ] Approved credit disclosure and agreement wording live.

---

## 13. Dependency map: partner answers and what they unblock

| Partner item | Unblocks |
|---|---|
| L1, L2, L10 | Live `LotusAdapter` |
| L3, I2 | Real monthly amounts, pricing rules |
| L4, A1 | Legal text, consent wording, Production Gate |
| L5, L6, L7 | Repayment schedule, account page, reports |
| T1, T2, T3 | Live `T2Adapter`, SIM wording |
| T4 | Real OTP and status messages |
| I1 | Full device catalogue |
| A2 | Final hosting decision |
| A3, A4 | Audit scope, role review |

Nothing in phases 0 to 6 waits on any of these.

---

## 14. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Free tier pauses during a demo | Embarrassing outage | Pay for Pro in the demo window; keep a recorded walkthrough |
| Partners later require hosting in Nigeria | Rework | Portable design; migration is planned (section 11) |
| Pilot quietly collects real data before the gate | Compliance exposure | Banner on every page, sample-data-only rule, gate checklist |
| Business rules end up in the UI | Hard migration | Lint rules on imports, code review checklist |
| Partner answers arrive late or conflict | Rework in adapters only | Adapters isolate the change |
| One developer is a single point of failure | Delay | Documentation in `docs/`, decision records, CI, simple stack |
| Scope creep from the design | Delay | Phases above; anything outside the reference design goes to a backlog |

---

## 15. Next actions

1. Create the Supabase development project (needs your approval: it is an external account action and may carry cost).
2. Initialise the repository and Next.js app, set up CI.
3. Turn the reference design into Figma-style design screens (separate task, in progress).
4. Extract design tokens, then start Phase 1.
5. Send the partner document and start tracking replies against section 13.
