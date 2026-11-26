"use client";

import { useState, useTransition } from "react";
import type { PublicFormResult } from "@/app/programme/actions";

export type FormField = {
  name: string;
  label: string;
  type?: "text" | "tel" | "email" | "select" | "textarea";
  options?: readonly string[];
  autoComplete?: string;
  hint?: string;
};

const INPUT = "rounded-xl border-2 border-brand-line px-3 py-2 font-normal";

/**
 * One form for every public sign-up (organisation, Champion, help, interest). Values go to a server
 * action that validates them again; the hidden "website" field is a honeypot for bots.
 */
export function PublicForm({
  fields,
  action,
  submitLabel,
  successTitle,
  successBody,
  extra,
}: {
  fields: FormField[];
  action: (input: unknown) => Promise<PublicFormResult>;
  submitLabel: string;
  successTitle: string;
  /** Use {reference} where the generated reference or code should appear. */
  successBody: string;
  extra?: Record<string, string>;
}) {
  const [result, setResult] = useState<PublicFormResult | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const values: Record<string, string> = { ...extra };
    for (const [k, v] of f.entries()) values[k] = String(v);
    start(async () => setResult(await action(values)));
  }

  if (result?.ok) {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-3xl border border-brand-line bg-white p-6">
        <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-teal text-2xl font-extrabold text-white">
          ✓
        </span>
        <b className="text-xl">{successTitle}</b>
        <p className="text-brand-body">{successBody.replace("{reference}", result.reference ?? "")}</p>
      </div>
    );
  }

  return (
    // method="post": if scripts have not loaded, a submit must never put personal details in the URL.
    <form method="post" onSubmit={submit} className="flex max-w-xl flex-col gap-4 rounded-3xl border border-brand-line bg-white p-6">
      {fields.map((f) => (
        <label key={f.name} className="flex flex-col gap-1 text-sm font-bold">
          {f.label}
          {f.type === "select" ? (
            <select name={f.name} required defaultValue="" className={INPUT}>
              <option value="" disabled>
                Select…
              </option>
              {f.options?.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ) : f.type === "textarea" ? (
            <textarea name={f.name} required rows={4} maxLength={1500} className={INPUT} />
          ) : (
            <input name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} required className={INPUT} />
          )}
          {f.hint && <span className="text-xs font-normal text-brand-muted">{f.hint}</span>}
        </label>
      ))}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {result && !result.ok && (
        <p role="alert" className="text-sm font-bold text-brand-red">
          Please check your details. Phone numbers must be Nigerian mobiles, for example 0803 118 2290.
        </p>
      )}
      <button disabled={pending} className="w-fit rounded-full bg-brand-indigo px-6 py-3 font-extrabold text-white disabled:opacity-50">
        {pending ? "Sending…" : submitLabel}
      </button>
    </form>
  );
}
