"use client";

import { useState, useTransition } from "react";
import { changePasswordAction } from "@/app/portal/actions";
import { portalButton, portalInput } from "@/components/portal/ui";

export function PasswordForm() {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await changePasswordAction({ password });
          setMessage(res.ok ? { ok: true, text: "Password changed." } : { ok: false, text: res.message ?? "Could not change it." });
          if (res.ok) setPassword("");
        });
      }}
      className="flex max-w-md flex-col gap-3"
    >
      <label className="flex flex-col gap-1 text-sm font-bold">
        New password (at least 12 characters)
        <input type="password" required minLength={12} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={portalInput} />
      </label>
      <div className="flex items-center gap-4">
        <button disabled={pending} className={portalButton}>
          {pending ? "Saving…" : "Change password"}
        </button>
        {message && (
          <p role={message.ok ? "status" : "alert"} className={`text-sm font-bold ${message.ok ? "text-brand-teal" : "text-brand-red"}`}>
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}
