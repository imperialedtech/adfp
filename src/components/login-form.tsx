"use client";

import { useState, useTransition } from "react";
import { loginAction } from "@/app/account/actions";

export function CustomerLoginForm() {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await loginAction({ code, phone });
      if (res && !res.ok)
        setError(
          res.error === "too_many_requests"
            ? "Too many attempts. Please wait 15 minutes and try again."
            : "We could not find an application with that code and phone number. Check both and try again.",
        );
    });
  }

  return (
    // method="post": if scripts have not loaded, a submit must never put the phone number in the URL.
    <form method="post" onSubmit={submit} className="flex max-w-md flex-col gap-4 rounded-3xl border border-brand-line bg-white p-6">
      <label className="flex flex-col gap-1 text-sm font-bold">
        Application code
        <input
          autoComplete="off"
          autoCapitalize="characters"
          placeholder="ADFP-XXXXXX"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="rounded-xl border-2 border-brand-line px-3 py-2 font-normal uppercase"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold">
        Phone number you applied with
        <input
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="rounded-xl border-2 border-brand-line px-3 py-2 font-normal"
        />
      </label>
      <button disabled={pending || !phone || !code} className="w-fit rounded-full bg-brand-indigo px-6 py-3 font-extrabold text-white disabled:opacity-50">
        {pending ? "Checking…" : "Log in"}
      </button>
      {error && (
        <p role="alert" className="text-sm font-bold text-brand-red">
          {error}
        </p>
      )}
    </form>
  );
}
