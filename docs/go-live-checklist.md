# Go-live checklist

What is built into the code is ticked. What still needs a person, an account or a decision is not.

## In the code (done)
- [x] Rate limits on login, applications and public forms
- [x] Security headers on every page (no framing, no MIME sniffing, HSTS, referrer and permissions policies)
- [x] Friendly error pages (`error.tsx`, `global-error.tsx`); details stay in server logs
- [x] Health check at `/api/health` (reads the catalogue from the database)
- [x] Smoke test of every public page: `npm run test:smoke` (set `BASE_URL` to test a live site)
- [x] Database security tests (`npm run db:test`) and programme permission tests (`npm run test:programme`, `npm run test:portal`)
- [x] Uploads checked by file contents, limited to 2 MB, staff-only

## Needs you
- [ ] Real device prices and stock (portal > Devices and prices)
- [ ] Support WhatsApp number and phone line (Help page placeholders)
- [ ] Privacy notice, terms, FAQ answers and credit wording from LOTUS Bank and the partners (the `[bracketed]` text)
- [ ] Hosting and domain chosen; production environment variables set (see `.env.example`); `DEMO_OTP` left unset
- [ ] Supabase on a paid plan (free projects pause when idle) with daily backups; do one test restore
- [ ] Error monitoring (for example Sentry) and an uptime check on `/api/health`, with alerts to a named person
- [ ] A named person who checks the portal queue and calls applicants every working day
- [ ] **Turn two-factor sign-in back on** before real customer data: `npm run staff:mfa -- on` (it is OFF for now, so staff sign in with a password only; staff are then guided through setting up an authenticator app)
- [ ] Staff accounts created for IET, LOTUS and T2, each with two-factor set up (`npm run staff:create`)
- [ ] Remove or archive test applications before launch
- [ ] Content Security Policy added once the production host is known (needs a per-request nonce with this Next.js setup)
- [ ] Independent security review before real customer data is collected (see the Production Gate in `technical-plan.md`)
