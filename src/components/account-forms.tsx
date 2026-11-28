"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { linkApplicationAction, passwordLoginAction, resetPasswordAction, signUpAction } from "@/app/account/actions";

const field = "rounded-xl border-2 border-brand-line px-3 py-2 font-normal";
const labelClass = "flex flex-col gap-1 text-sm font-bold";
const primary = "w-fit rounded-full bg-brand-indigo px-6 py-3 font-extrabold text-white transition active:scale-95 disabled:opacity-50";
const formClass = "flex max-w-md flex-col gap-4 rounded-3xl border border-brand-line bg-white p-6";

type Result = { ok: true } | { ok: false; error: string; message?: string };

const MESSAGES: Record<string, string> = {
  invalid_input: "Please check the details and try again.",
  email_taken: "That email already has an account. Log in instead.",
  bad_credentials: "Wrong email or password.",
  not_found: "We could not find an application with that code and phone number.",
  too_many_requests: "Too many attempts. Please wait a while and try again.",
};
const messageFor = (r: Extract<Result, { ok: false }>) => (r.error === "invalid_input" && r.message ? r.message : (MESSAGES[r.error] ?? "Something went wrong."));

/** Shared submit handling: a successful action redirects on the server, so only failures come back here. */
function useSubmit(action: (input: never) => Promise<Result>) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (input: unknown, onOk?: () => void) =>
    start(async () => {
      setError("");
      try {
        const res = await (action as (i: unknown) => Promise<Result>)(input);
        if (res && !res.ok) setError(messageFor(res));
        else if (res?.ok) onOk?.();
      } catch (e) {
        // A successful action redirects on the server; that arrives here as a special error and is not a failure.
        if (String((e as { digest?: unknown })?.digest ?? "").startsWith("NEXT_REDIRECT")) return;
        setError("We could not reach the server. Please try again.");
      }
    });
  return { error, pending, run };
}

function Error({ text }: { text: string }) {
  return text ? (
    <p role="alert" className="text-sm font-bold text-brand-red">
      {text}
    </p>
  ) : null;
}

export function SignupForm() {
  const [v, setV] = useState({ fullName: "", email: "", password: "", code: "", phone: "" });
  const { error, pending, run } = useSubmit(signUpAction);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        run({ ...v, code: v.code.trim() || undefined, phone: v.phone.trim() || undefined });
      }}
      className={formClass}
    >
      <label className={labelClass}>
        Full name
        <input required autoComplete="name" value={v.fullName} onChange={set("fullName")} className={field} />
      </label>
      <label className={labelClass}>
        Email
        <input required type="email" autoComplete="email" value={v.email} onChange={set("email")} className={field} />
      </label>
      <label className={labelClass}>
        Password
        <input required type="password" minLength={8} autoComplete="new-password" value={v.password} onChange={set("password")} className={field} />
        <span className="text-xs font-normal text-brand-muted">At least 8 characters.</span>
      </label>
      <details className="rounded-2xl bg-brand-soft p-4">
        <summary className="cursor-pointer text-sm font-extrabold text-brand-indigo">Already applied? Add your application</summary>
        <div className="mt-3 flex flex-col gap-3">
          <label className={labelClass}>
            Application code
            <input placeholder="ADFP-XXXXXX" autoCapitalize="characters" value={v.code} onChange={(e) => setV({ ...v, code: e.target.value.toUpperCase() })} className={`${field} uppercase`} />
          </label>
          <label className={labelClass}>
            Phone number you applied with
            <input type="tel" autoComplete="tel" value={v.phone} onChange={set("phone")} className={field} />
          </label>
        </div>
      </details>
      <button disabled={pending} className={primary}>
        {pending ? "Creating…" : "Create account"}
      </button>
      <Error text={error} />
    </form>
  );
}

export function PasswordLoginForm() {
  const [v, setV] = useState({ email: "", password: "" });
  const { error, pending, run } = useSubmit(passwordLoginAction);
  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        run(v);
      }}
      className={formClass}
    >
      <label className={labelClass}>
        Email
        <input required type="email" autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className={field} />
      </label>
      <label className={labelClass}>
        Password
        <input required type="password" autoComplete="current-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} className={field} />
      </label>
      <button disabled={pending} className={primary}>
        {pending ? "Checking…" : "Log in"}
      </button>
      <Error text={error} />
    </form>
  );
}

export function ResetForm() {
  const [v, setV] = useState({ email: "", code: "", phone: "", password: "" });
  const { error, pending, run } = useSubmit(resetPasswordAction);
  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        run(v);
      }}
      className={formClass}
    >
      <label className={labelClass}>
        Account email
        <input required type="email" autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className={field} />
      </label>
      <label className={labelClass}>
        Code of an application on your account
        <input required placeholder="ADFP-XXXXXX" autoCapitalize="characters" value={v.code} onChange={(e) => setV({ ...v, code: e.target.value.toUpperCase() })} className={`${field} uppercase`} />
      </label>
      <label className={labelClass}>
        Phone number on that application
        <input required type="tel" autoComplete="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} className={field} />
      </label>
      <label className={labelClass}>
        New password
        <input required type="password" minLength={8} autoComplete="new-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} className={field} />
      </label>
      <button disabled={pending} className={primary}>
        {pending ? "Saving…" : "Set new password"}
      </button>
      <Error text={error} />
    </form>
  );
}

/** On the account page: add an application made earlier, using its code and phone number. */
export function LinkApplicationForm() {
  const router = useRouter();
  const [v, setV] = useState({ code: "", phone: "" });
  const [done, setDone] = useState(false);
  const { error, pending, run } = useSubmit(linkApplicationAction);
  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        setDone(false);
        run(v, () => {
          setV({ code: "", phone: "" });
          setDone(true);
          router.refresh();
        });
      }}
      className="flex flex-col gap-3 rounded-3xl border border-brand-line bg-white p-6"
    >
      <b>Add an application</b>
      <p className="text-sm text-brand-muted">Applied before you had an account? Add it with its code and phone number.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Application code
          <input required placeholder="ADFP-XXXXXX" autoCapitalize="characters" value={v.code} onChange={(e) => setV({ ...v, code: e.target.value.toUpperCase() })} className={`${field} uppercase`} />
        </label>
        <label className={labelClass}>
          Phone number
          <input required type="tel" autoComplete="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} className={field} />
        </label>
      </div>
      <button disabled={pending} className={primary}>
        {pending ? "Adding…" : "Add application"}
      </button>
      {done && <p role="status" className="text-sm font-bold text-brand-teal">Added.</p>}
      <Error text={error} />
    </form>
  );
}
