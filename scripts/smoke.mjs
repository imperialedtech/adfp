#!/usr/bin/env node
/**
 * Smoke test: every public page answers, shows its key text, and the security headers are present.
 *
 *   npm run test:smoke                      (against http://localhost:3000)
 *   BASE_URL=https://your-site npm run test:smoke
 *
 * Read-only: it only fetches pages.
 */
const base = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
let failures = 0;
const check = (name, ok, extra = "") => {
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${ok ? "" : "  " + extra}`);
  if (!ok) failures++;
};

const pages = [
  ["/", "Get the device you need now"],
  ["/eligibility", "See if you qualify"],
  ["/devices", "Search devices"],
  ["/devices/aelia", "Rev Aelia"],
  ["/how-it-works", "How ADFP works"],
  ["/partners", "Three partners"],
  ["/apply", "Your device"],
  ["/track", "Track your application"],
  ["/login", "Log in to your account"],
  ["/signup", "Create your account"],
  ["/login/reset", "Reset your password"],
  ["/organisations", "Bring ADFP to your people"],
  ["/champions", "Become a Champion"],
  ["/help", "Help and contact"],
  ["/faq", "Frequently asked questions"],
  ["/privacy", "Privacy"],
  ["/terms", "Terms"],
  ["/portal/login", "Sign in"],
];

for (const [path, text] of pages) {
  try {
    const res = await fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(60_000) });
    const body = await res.text();
    check(`${path} answers 200`, res.status === 200, `status ${res.status}`);
    check(`${path} shows "${text}"`, body.includes(text));
    if (path === "/") {
      for (const h of ["x-content-type-options", "x-frame-options", "referrer-policy"]) {
        check(`security header ${h}`, res.headers.has(h));
      }
      check("no demo banner", !body.includes("Demo version"));
    }
  } catch (e) {
    check(`${path} reachable`, false, String(e));
  }
}

const missing = await fetch(base + "/no-such-page", { signal: AbortSignal.timeout(60_000) });
check("unknown page is a 404", missing.status === 404, `status ${missing.status}`);
const portal = await (await fetch(base + "/portal", { signal: AbortSignal.timeout(60_000) })).text();
check("portal home sends visitors to sign in", portal.includes("/portal/login") && !portal.includes("Applications queue"));
const health = await fetch(base + "/api/health", { signal: AbortSignal.timeout(60_000) });
check("health check is ok", health.status === 200, `status ${health.status}`);

console.log(failures ? `\n${failures} check(s) failed` : "\nAll smoke checks passed");
process.exit(failures ? 1 : 0);
