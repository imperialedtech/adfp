"use client";

import { useState, useTransition } from "react";
import { sendLoginCodeAction, verifyLoginAction } from "@/app/account/actions";

const ERRORS: Record<string, string> = {
  invalid_phone: "Enter a Nigerian mobile number, for example 0803 118 2290.",
  too_many_requests: "Too many codes requested. Please try again in an hour.",
  sms_unavailable: "Text messages are not available yet.",
  wrong_code: "That code is not right.",
  no_code: "Request a new code first.",
  expired: "That code has expired. Request a new one.",
  too_many_attempts: "Too many wrong attempts. Request a new code.",
};

export function CustomerLoginForm() {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState<{ demoCode?: string } | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function send() {
    setError("");
    start(async () => {
      const res = await sendLoginCodeAction({ phone });
      if (res.ok) setSent({ demoCode: res.demoCode });
      else setError(ERRORS[res.error] ?? "Something went wrong.");
    });
  }

  function verify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await verifyLoginAction({ phone, code });
      if (res && !res.ok) setError(ERRORS[res.error] ?? "Something went wrong.");
    });
  }

  return (
    // method="post": if scripts have not loaded, a submit must never put the phone number in the URL.
    <form method="post" onSubmit={verify} className="flex max-w-md flex-col gap-4 rounded-3xl border border-brand-line bg-white p-6">
      <label className="flex flex-col gap-1 text-sm font-bold">
        Phone number
        <input
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="rounded-xl border-2 border-brand-line px-3 py-2 font-normal"
        />
      </label>
      {!sent ? (
        <button type="button" disabled={pending || !phone} onClick={send} className="w-fit rounded-full bg-brand-indigo px-6 py-3 font-extrabold text-white disabled:opacity-50">
          {pending ? "Sending…" : "Send me a code"}
        </button>
      ) : (
        <>
          <p className="text-sm text-brand-body">
            Enter the 6-digit code we sent by SMS. {sent.demoCode && <b>Demo code: {sent.demoCode}</b>}
          </p>
          <label className="flex flex-col gap-1 text-sm font-bold">
            Code
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="w-40 rounded-xl border-2 border-brand-line px-3 py-2 text-xl font-extrabold tracking-widest"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button disabled={pending || code.length !== 6} className="rounded-full bg-brand-indigo px-6 py-3 font-extrabold text-white disabled:opacity-50">
              Log in
            </button>
            <button type="button" disabled={pending} onClick={send} className="px-3 font-extrabold text-brand-indigo">
              Resend code
            </button>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm font-bold text-brand-red">
          {error}
        </p>
      )}
    </form>
  );
}
