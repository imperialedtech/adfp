"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { sendOtpAction, submitApplicationAction, verifyOtpAction } from "@/app/apply/actions";
import { DeviceImage } from "@/components/device-image";
import { applicationRoute, quote, type Quote } from "@/domain/application";
import type { Device } from "@/domain/device";
import { LAUNCH_STATES } from "@/domain/eligibility";
import { normalisePhone } from "@/domain/phone";
import { formatNaira, REPAYMENT_PERIODS } from "@/domain/pricing";
import { type ApplyState, toggleDevice, updateApply, useApply } from "@/lib/apply-store";

type Employer = { id: string; name: string };
type Point = { id: string; kind: string; name: string; state: string };
export type ApplyStep = "review" | "details" | "repayment" | "lotus";

const STEPS: { id: ApplyStep; label: string }[] = [
  { id: "review", label: "Your device" },
  { id: "details", label: "Your details" },
  { id: "repayment", label: "Repayment" },
  { id: "lotus", label: "LOTUS Bank" },
];

const DELIVERY_OPTIONS = [
  { id: "home", title: "Deliver to my address", note: "Home or office · 3–5 working days" },
  { id: "t2", title: "Collect at a T2 shop", note: "Pick up and get your SIM activated in store" },
  { id: "lotus", title: "Collect at a LOTUS Bank branch", note: "Pick up when you visit the branch" },
] as const;

const PAYDAYS = ["25th of the month", "26th of the month", "27th of the month", "28th of the month", "Last working day"];

const card = "rounded-3xl border border-brand-line bg-white p-6";
const btnPrimary = "rounded-full bg-brand-red px-6 py-3 font-extrabold text-white hover:bg-brand-red-dark disabled:opacity-50";
const input = "w-full rounded-xl border-2 border-brand-line px-3 py-2 font-normal";

const noopSubscribe = () => () => {};
/** False during server render and hydration, true afterwards: the saved application is only known in the browser. */
function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

function isVerified(s: ApplyState): boolean {
  const phone = normalisePhone(s.phone);
  return Boolean(phone && s.phoneToken && s.verifiedPhone === phone);
}

export function ApplyFlow({
  step,
  devices,
  employers,
  points,
}: {
  step: ApplyStep;
  devices: Device[];
  employers: Employer[];
  points: Point[];
}) {
  const s = useApply();
  const router = useRouter();
  const hydrated = useHydrated();
  const chosen = s.bag.map((id) => devices.find((d) => d.id === id)).filter((d): d is Device => Boolean(d));

  let q: Quote | null = null;
  try {
    q = chosen.length ? quote(chosen, s.months) : null;
  } catch {
    q = null;
  }

  // Send people back to the step they have not finished yet.
  const stepIndex = STEPS.findIndex((x) => x.id === step);
  const blocked =
    hydrated &&
    ((stepIndex >= 1 && chosen.length === 0) ||
    (stepIndex >= 2 && !(s.details.fullName && isVerified(s))) ||
    (stepIndex >= 3 && !(s.consent.share && s.consent.terms)));
  const redirectTo = chosen.length === 0 ? "/apply" : !(s.details.fullName && isVerified(s)) ? "/apply/details" : "/apply/repayment";
  useEffect(() => {
    if (blocked) router.replace(redirectTo);
  }, [blocked, redirectTo, router]);

  return (
    <>
      <StepsBar current={stepIndex} />
      <section className="bg-brand-soft px-5 py-8 sm:py-12">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_360px]">
          <div className="flex flex-col gap-5">
            {step === "review" && <ReviewStep s={s} chosen={chosen} q={q} points={points} />}
            {step === "details" && !blocked && <DetailsStep s={s} employers={employers} />}
            {step === "repayment" && !blocked && <RepaymentStep s={s} q={q} employers={employers} />}
            {step === "lotus" && !blocked && <LotusStep s={s} chosen={chosen} />}
          </div>
          <Summary chosen={chosen} q={q} s={s} />
        </div>
      </section>
    </>
  );
}

function StepsBar({ current }: { current: number }) {
  return (
    <nav aria-label="Application progress" className="border-b border-brand-line bg-white px-5 py-4">
      <ol className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 text-sm font-bold">
        {STEPS.map((st, i) => (
          <li
            key={st.id}
            aria-current={i === current ? "step" : undefined}
            className={i === current ? "text-brand-indigo" : i < current ? "text-brand-teal" : "text-brand-muted"}
          >
            <span className="mr-1">{i < current ? "✓" : i + 1}</span>
            {st.label}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Summary({ chosen, q, s }: { chosen: Device[]; q: Quote | null; s: ApplyState }) {
  const delivery = DELIVERY_OPTIONS.find((o) => o.id === s.delivery)?.title ?? "";
  return (
    <aside className={`${card} flex h-fit flex-col gap-4`} aria-label="Summary">
      <b className="text-base">Summary</b>
      {chosen.length === 0 && <p className="text-sm text-brand-muted">No devices yet.</p>}
      {chosen.map((d) => (
        <div key={d.id} className="flex items-center gap-3">
          <div className="w-20 flex-none overflow-hidden rounded-xl">
            <DeviceImage device={d} heightClass="h-14" />
          </div>
          <div>
            <b className="text-sm">{d.name}</b>
            <p className="text-xs text-brand-muted">+ T2 SIM and data</p>
          </div>
        </div>
      ))}
      {q && (
        <>
          <div className="rounded-2xl bg-brand-indigo p-4 text-white">
            <p className="text-xs font-bold text-brand-lilac">You pay</p>
            <p className="text-3xl font-extrabold">
              {formatNaira(q.monthlyTotal)}
              <span className="text-sm font-semibold text-brand-lilac"> / month</span>
            </p>
            <p className="text-sm text-brand-lilac">for {q.months} months</p>
          </div>
          <dl className="text-sm">
            {[
              ["Device price", q.cashTotal > 0 ? formatNaira(q.cashTotal) : "Fixed monthly plan"],
              ["Total you’ll repay", formatNaira(q.repayableTotal)],
              ["Getting it", delivery],
              ["Collateral", "None"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-brand-line py-2 last:border-0">
                <dt className="text-brand-muted">{k}</dt>
                <dd className="text-right font-bold">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-brand-muted">
            Sample amounts. LOTUS Bank confirms your rate and monthly payment before you sign.
          </p>
        </>
      )}
    </aside>
  );
}

function ReviewStep({ s, chosen, q, points }: { s: ApplyState; chosen: Device[]; q: Quote | null; points: Point[] }) {
  if (chosen.length === 0) {
    return (
      <div className={`${card} flex flex-col items-center gap-3 py-12 text-center`}>
        <b className="text-xl">Your application is empty</b>
        <p className="text-brand-body">Add a device to start your application.</p>
        <Link href="/devices" className="rounded-full bg-brand-indigo px-6 py-3 font-extrabold text-white">
          Browse devices
        </Link>
      </div>
    );
  }
  const collectKind = s.delivery === "t2" ? "t2_shop" : "lotus_branch";
  const options = points.filter((p) => p.kind === collectKind);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-brand-ink">Review your application</h1>
        <Link href="/devices" className="font-extrabold text-brand-indigo">
          + Add another device
        </Link>
      </div>
      {chosen.map((d) => (
        <div key={d.id} className={`${card} flex flex-wrap items-center gap-4`}>
          <div className="w-24 flex-none overflow-hidden rounded-xl">
            <DeviceImage device={d} heightClass="h-16" />
          </div>
          <div className="min-w-40 flex-1">
            <b className="text-lg">{d.name}</b>
            <p className="text-sm text-brand-muted">Includes T2 SIM + data · 1-year warranty</p>
          </div>
          <div className="text-right">
            <b className="text-lg text-brand-indigo">
              {formatNaira(q?.lines.find((l) => l.deviceId === d.id)?.monthlyNaira ?? 0)}
              <span className="text-xs text-brand-muted">/mo</span>
            </b>
            <button type="button" onClick={() => toggleDevice(d.id)} className="block text-sm font-bold text-brand-red">
              Remove
            </button>
          </div>
        </div>
      ))}

      <fieldset className={card}>
        <legend className="sr-only">Repayment period</legend>
        <b className="text-base">How long do you want to pay over?</b>
        <div role="radiogroup" aria-label="Repayment period" className="mt-3 grid grid-cols-3 gap-3">
          {REPAYMENT_PERIODS.map((m) => {
            let monthly = 0;
            try {
              monthly = quote(chosen, m).monthlyTotal;
            } catch {}
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={s.months === m}
                onClick={() => updateApply({ months: m })}
                className={`rounded-2xl border-2 p-3 text-center ${s.months === m ? "border-brand-teal bg-brand-teal-tint" : "border-brand-line"}`}
              >
                <b className="block">{m} months</b>
                <span className="text-sm">{formatNaira(monthly)}/mo</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-sm text-brand-muted">Shorter plans cost less overall. Longer plans have smaller monthly payments.</p>
      </fieldset>

      <fieldset className={card}>
        <legend className="sr-only">How would you like to get it?</legend>
        <b className="text-base">How would you like to get it?</b>
        <div role="radiogroup" aria-label="Delivery" className="mt-3 flex flex-col gap-3">
          {DELIVERY_OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={s.delivery === o.id}
              onClick={() => updateApply({ delivery: o.id, locationId: "" })}
              className={`rounded-2xl border-2 p-3 text-left ${s.delivery === o.id ? "border-brand-teal bg-brand-teal-tint" : "border-brand-line"}`}
            >
              <b className="block">{o.title}</b>
              <span className="text-sm text-brand-body">{o.note}</span>
            </button>
          ))}
        </div>
        {s.delivery !== "home" && (
          <label className="mt-4 flex flex-col gap-1 text-sm font-bold">
            {s.delivery === "t2" ? "Choose a T2 shop" : "Choose a LOTUS Bank branch"}
            <select className={input} value={s.locationId} onChange={(e) => updateApply({ locationId: e.target.value })}>
              <option value="">Select…</option>
              {options.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <span className="text-xs font-normal text-brand-muted">[Locations to be confirmed]</span>
          </label>
        )}
      </fieldset>

      <div className="flex items-center justify-between">
        <Link href="/devices" className="font-extrabold text-brand-indigo">
          ← Back to devices
        </Link>
        {s.delivery !== "home" && !s.locationId ? (
          <button disabled className={btnPrimary}>
            Choose a collection point
          </button>
        ) : (
          <Link href="/apply/details" className={btnPrimary}>
            Continue to your details →
          </Link>
        )}
      </div>
    </>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-bold">
      {label}
      {children}
      {error && (
        <span role="alert" className="text-xs font-bold text-brand-red">
          {error}
        </span>
      )}
    </label>
  );
}

function DetailsStep({ s, employers }: { s: ApplyState; employers: Employer[] }) {
  const router = useRouter();
  const d = s.details;
  const set = (patch: Partial<ApplyState["details"]>) => updateApply((cur) => ({ details: { ...cur.details, ...patch } }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [otp, setOtp] = useState<{ sent: boolean; demoCode?: string; code: string; message: string }>({
    sent: false,
    code: "",
    message: "",
  });
  const [pending, start] = useTransition();
  const verified = isVerified(s);
  const salary = d.earning === "salary";

  const OTP_ERRORS: Record<string, string> = {
    invalid_phone: "Enter a Nigerian mobile number, for example 0803 118 2290.",
    too_many_requests: "Too many codes requested. Please try again in an hour.",
    sms_unavailable: "Text messages are not available yet.",
    wrong_code: "That code is not right.",
    no_code: "Request a new code first.",
    expired: "That code has expired. Request a new one.",
    too_many_attempts: "Too many wrong attempts. Request a new code.",
  };

  function sendCode() {
    start(async () => {
      const res = await sendOtpAction({ phone: s.phone });
      setOtp(res.ok ? { sent: true, demoCode: res.demoCode, code: "", message: "" } : { ...otp, message: OTP_ERRORS[res.error] ?? "Something went wrong." });
    });
  }

  function verifyCode() {
    start(async () => {
      const res = await verifyOtpAction({ phone: s.phone, code: otp.code });
      if (res.ok) {
        updateApply({ verifiedPhone: res.phone, phoneToken: res.token });
        setOtp({ sent: false, code: "", message: "" });
      } else setOtp({ ...otp, message: OTP_ERRORS[res.error] ?? "Something went wrong." });
    });
  }

  function next(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!d.fullName.trim()) err.fullName = "Enter your full name";
    if (!/^\S+@\S+\.\S+$/.test(d.email)) err.email = "Enter a valid email";
    if (!d.state) err.state = "Choose your state";
    if (!d.address.trim()) err.address = "Enter your address";
    if (salary && !d.employerId && !d.employerName.trim()) err.employer = "Choose or enter your employer";
    if (!salary && !d.businessName.trim()) err.businessName = "Enter your business name";
    if (!verified) err.phone = "Verify your phone number";
    setErrors(err);
    if (Object.keys(err).length === 0) router.push("/apply/repayment");
  }

  return (
    <form onSubmit={next} noValidate className="flex flex-col gap-5">
      <h1 className="text-3xl font-extrabold text-brand-ink">Tell us about you</h1>

      <fieldset className={card}>
        <b className="text-base">How do you earn?</b>
        <div role="radiogroup" aria-label="How do you earn" className="mt-3 grid gap-3 sm:grid-cols-2">
          {(
            [
              ["salary", "I earn a salary"],
              ["business", "I run my own business"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={d.earning === v}
              onClick={() => set({ earning: v })}
              className={`rounded-2xl border-2 px-4 py-3 text-left font-bold ${d.earning === v ? "border-brand-teal bg-brand-teal-tint" : "border-brand-line"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className={`${card} grid gap-4 sm:grid-cols-2`}>
        <Field label="Full name (as on your ID)" error={errors.fullName}>
          <input className={input} autoComplete="name" value={d.fullName} onChange={(e) => set({ fullName: e.target.value })} />
        </Field>
        <Field label="Email" error={errors.email}>
          <input className={input} type="email" autoComplete="email" value={d.email} onChange={(e) => set({ email: e.target.value })} />
        </Field>
        <Field label="State" error={errors.state}>
          <select className={input} value={d.state} onChange={(e) => set({ state: e.target.value })}>
            <option value="">Select…</option>
            {LAUNCH_STATES.map((st) => (
              <option key={st}>{st}</option>
            ))}
          </select>
        </Field>
        <Field label="Address" error={errors.address}>
          <input className={input} autoComplete="street-address" value={d.address} onChange={(e) => set({ address: e.target.value })} />
        </Field>
        {salary ? (
          <>
            <Field label="Employer" error={errors.employer}>
              <select
                className={input}
                value={d.employerId || (d.employerUnlisted ? "other" : "")}
                onChange={(e) => {
                  const v = e.target.value;
                  const emp = employers.find((x) => x.id === v);
                  if (emp) set({ employerId: emp.id, employerName: emp.name, employerUnlisted: false });
                  else set({ employerId: "", employerName: "", employerUnlisted: v === "other" });
                }}
              >
                <option value="">Choose from organisations registered with ADFP</option>
                {employers.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
                <option value="other">My employer is not listed</option>
              </select>
            </Field>
            {d.employerUnlisted && (
              <Field label="Your employer’s name">
                <input className={input} value={d.employerName} onChange={(e) => set({ employerName: e.target.value })} />
              </Field>
            )}
            <Field label="Job title">
              <input className={input} value={d.jobTitle} onChange={(e) => set({ jobTitle: e.target.value })} />
            </Field>
          </>
        ) : (
          <>
            <Field label="Business name" error={errors.businessName}>
              <input className={input} value={d.businessName} onChange={(e) => set({ businessName: e.target.value })} />
            </Field>
            <Field label="CAC number (optional)">
              <input className={input} value={d.cac} onChange={(e) => set({ cac: e.target.value })} />
            </Field>
          </>
        )}
      </div>

      <div className={card}>
        <Field label="Organisation or Champion code (optional)">
          <input
            className={`${input} uppercase`}
            autoComplete="off"
            value={s.referralCode}
            onChange={(e) => updateApply({ referralCode: e.target.value })}
          />
        </Field>
        <p className="mt-1 text-xs text-brand-muted">If your employer, group or an ADFP Champion gave you a code, enter it here.</p>
      </div>

      <fieldset className={`${card} flex flex-col gap-3`}>
        <b className="text-base">Verify your phone number</b>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <Field label="Phone number" error={errors.phone}>
              <input className={input} type="tel" autoComplete="tel" value={s.phone} onChange={(e) => updateApply({ phone: e.target.value })} />
            </Field>
          </div>
          {verified ? (
            <span className="rounded-full bg-brand-teal-tint px-4 py-3 font-extrabold text-brand-teal">✓ Verified</span>
          ) : (
            <button type="button" disabled={pending || !s.phone} onClick={sendCode} className="rounded-full bg-brand-indigo px-5 py-3 font-extrabold text-white disabled:opacity-50">
              {otp.sent ? "Resend" : "Send code"}
            </button>
          )}
        </div>
        {otp.sent && !verified && (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-brand-body">
              Enter the 6-digit code we sent by SMS.{" "}
              {otp.demoCode && <b>Demo code: {otp.demoCode}</b>}
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-sm font-bold">
                Code
                <input
                  className="w-40 rounded-xl border-2 border-brand-line px-3 py-2 text-xl font-extrabold tracking-widest"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="one-time-code"
                  value={otp.code}
                  onChange={(e) => setOtp({ ...otp, code: e.target.value.replace(/\D/g, "") })}
                />
              </label>
              <button type="button" disabled={pending || otp.code.length !== 6} onClick={verifyCode} className="rounded-full bg-brand-indigo px-5 py-3 font-extrabold text-white disabled:opacity-50">
                Verify
              </button>
            </div>
          </div>
        )}
        {otp.message && (
          <p role="alert" className="text-sm font-bold text-brand-red">
            {otp.message}
          </p>
        )}
      </fieldset>

      <div className="flex items-center justify-between">
        <Link href="/apply" className="font-extrabold text-brand-indigo">
          ← Back
        </Link>
        <button type="submit" className={btnPrimary}>
          Continue to repayment →
        </button>
      </div>
    </form>
  );
}

function RepaymentStep({ s, q, employers }: { s: ApplyState; q: Quote | null; employers: Employer[] }) {
  const router = useRouter();
  const registered = Boolean(s.details.employerId && employers.some((e) => e.id === s.details.employerId));
  const route = applicationRoute(s.details.earning, registered);
  const [error, setError] = useState("");

  function next(e: React.FormEvent) {
    e.preventDefault();
    if (route === "salary_deduction" && (!s.repayment.staffId.trim() || !s.repayment.payday)) {
      setError("Enter your staff ID and choose your payday.");
      return;
    }
    if (!s.consent.share || !s.consent.terms) {
      setError("Please tick both boxes to continue.");
      return;
    }
    router.push("/apply/lotus");
  }

  return (
    <form onSubmit={next} noValidate className="flex flex-col gap-5">
      <h1 className="text-3xl font-extrabold text-brand-ink">How you’ll repay</h1>
      <div className={`${card} border-2 !border-brand-teal`}>
        {route === "salary_deduction" ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b className="text-lg">Monthly deduction from your salary</b>
              <span className="rounded-full bg-brand-teal-tint px-3 py-1 text-sm font-extrabold text-brand-teal">Recommended</span>
            </div>
            <p className="mt-2 text-brand-body">
              {formatNaira(q?.monthlyTotal ?? 0)} is taken from your salary each payday, so you never miss a payment.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Staff ID">
                <input className={input} value={s.repayment.staffId} onChange={(e) => updateApply((cur) => ({ repayment: { ...cur.repayment, staffId: e.target.value } }))} />
              </Field>
              <Field label="Payday">
                <select className={input} value={s.repayment.payday} onChange={(e) => updateApply((cur) => ({ repayment: { ...cur.repayment, payday: e.target.value } }))}>
                  <option value="">Select…</option>
                  {PAYDAYS.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </Field>
            </div>
            <p className="mt-3 text-sm font-bold text-brand-teal">✓ {s.details.employerName} is registered with ADFP</p>
          </>
        ) : (
          <>
            <b className="text-lg">LOTUS Bank direct debit</b>
            <p className="mt-2 text-brand-body">
              {formatNaira(q?.monthlyTotal ?? 0)} is collected from your account on the same day each month. You will
              choose the account and set up the mandate on LOTUS Bank’s secure page.
            </p>
            {s.details.earning === "salary" && (
              <p className="mt-3 rounded-xl bg-brand-sand p-3 text-sm">
                Your employer isn’t registered with ADFP yet, so salary deduction isn’t available. You can still apply
                with direct debit, or{" "}
                <Link href="/organisations" className="font-bold underline">
                  ask your employer to register
                </Link>
                .
              </p>
            )}
          </>
        )}
      </div>

      <fieldset className={`${card} flex flex-col gap-3`}>
        <b className="text-base">Your consent</b>
        <label className="flex gap-3 text-sm">
          <input type="checkbox" checked={s.consent.share} onChange={(e) => updateApply((cur) => ({ consent: { ...cur.consent, share: e.target.checked } }))} className="mt-1 h-4 w-4" />
          <span>I agree that ADFP may share my details with LOTUS Bank so it can assess my application, and with T2 Mobile to activate my SIM.</span>
        </label>
        <label className="flex gap-3 text-sm">
          <input type="checkbox" checked={s.consent.terms} onChange={(e) => updateApply((cur) => ({ consent: { ...cur.consent, terms: e.target.checked } }))} className="mt-1 h-4 w-4" />
          <span>
            I have read the{" "}
            <Link href="/terms" className="font-bold underline" target="_blank">Terms</Link> and{" "}
            <Link href="/privacy" className="font-bold underline" target="_blank">Privacy Notice</Link>.
          </span>
        </label>
        {error && (
          <p role="alert" className="text-sm font-bold text-brand-red">
            {error}
          </p>
        )}
      </fieldset>

      <div className="flex items-center justify-between">
        <Link href="/apply/details" className="font-extrabold text-brand-indigo">
          ← Back
        </Link>
        <button type="submit" className={btnPrimary}>
          Continue to LOTUS Bank →
        </button>
      </div>
    </form>
  );
}

function LotusStep({ s, chosen }: { s: ApplyState; chosen: Device[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  const ERRORS: Record<string, string> = {
    invalid_input: "Some details are missing or not valid. Please go back and check them.",
    phone_not_verified: "Your phone verification has expired. Please go back and verify again.",
    device_unavailable: "One of your devices is no longer available. Please review your application.",
    employer_unknown: "Your employer could not be found. Please go back and choose again.",
  };

  function submit() {
    setError("");
    start(async () => {
      try {
        const res = await submitApplicationAction({
          deviceIds: chosen.map((d) => d.id),
          months: s.months,
          delivery: s.delivery === "home" ? "delivery" : "collection",
          deliveryAddress: s.delivery === "home" ? s.details.address : undefined,
          locationId: s.delivery === "home" ? undefined : s.locationId || undefined,
          details: {
            earning: s.details.earning,
            fullName: s.details.fullName,
            email: s.details.email,
            state: s.details.state,
            address: s.details.address,
            employerId: s.details.employerId || undefined,
            employerName: s.details.employerName.trim() || undefined,
            jobTitle: s.details.jobTitle || undefined,
            businessName: s.details.businessName || undefined,
            cac: s.details.cac || undefined,
          },
          phone: s.verifiedPhone,
          phoneToken: s.phoneToken,
          repayment: { staffId: s.repayment.staffId || undefined, payday: s.repayment.payday || undefined },
          consents: { share: s.consent.share, terms: s.consent.terms },
          referralCode: s.referralCode.trim() || undefined,
          answers: Object.keys(s.answers).length === 4 ? s.answers : undefined,
        });
        if (res.ok) {
          router.push(`/apply/confirmation?code=${encodeURIComponent(res.code)}`);
        } else setError(ERRORS[res.error] ?? "Something went wrong. Please try again.");
      } catch {
        setError("We could not reach the server. Please check your connection and try again.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className={`${card} flex flex-col items-center gap-4 text-center`}>
        <b className="text-2xl text-brand-teal">LOTUS Bank</b>
        <h1 className="max-w-lg text-3xl font-extrabold text-brand-ink">Next, LOTUS Bank checks your application.</h1>
        <p className="max-w-lg text-brand-body">
          In the live service you continue on LOTUS Bank’s secure site, where they ask for your BVN, a valid ID and the
          account you’ll repay from. ADFP never sees these details.
        </p>
        <button type="button" disabled={pending} onClick={submit} className="rounded-full bg-brand-teal px-8 py-4 text-lg font-extrabold text-white disabled:opacity-50">
          {pending ? "Sending…" : "Send my application →"}
        </button>
        {error && (
          <p role="alert" className="text-sm font-bold text-brand-red">
            {error}
          </p>
        )}
        <p className="text-sm text-brand-muted">
          Demo: this sends your application to a simulated LOTUS Bank. A LOTUS officer approves it in the partner portal.
        </p>
      </div>
      <Link href="/apply/repayment" className="font-extrabold text-brand-indigo">
        ← Back
      </Link>
    </div>
  );
}
