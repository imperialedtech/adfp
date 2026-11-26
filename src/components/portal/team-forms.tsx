"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createStaffAction, setStaffDisabledAction } from "@/app/portal/actions";
import { portalButton, portalCard, portalInput } from "@/components/portal/ui";
import { ROLE_LABELS } from "@/domain/permissions";
import { STAFF_ROLES } from "@/domain/status";

export function CreateStaffForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ email: string; temporaryPassword: string } | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setError("");
    start(async () => {
      const res = await createStaffAction({
        email: String(f.get("email") ?? ""),
        displayName: String(f.get("displayName") ?? ""),
        role: String(f.get("role") ?? ""),
      });
      if (res.ok) {
        setCreated({ email: res.email, temporaryPassword: res.temporaryPassword });
        form.reset();
        router.refresh();
      } else setError(res.error === "invalid_input" ? "Check the name, email and role." : "Could not create the account.");
    });
  }

  return (
    <div className={`${portalCard} flex flex-col gap-4`}>
      <h2 className="text-lg font-extrabold">Add a team member</h2>
      <form method="post" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-bold">
          Name
          <input name="displayName" required className={portalInput} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          Email
          <input name="email" type="email" required className={portalInput} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          Role
          <select name="role" required className={portalInput} defaultValue="">
            <option value="" disabled>
              Choose a role
            </option>
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <button disabled={pending} className={portalButton}>
            {pending ? "Creating…" : "Create account"}
          </button>
        </div>
      </form>
      {error && (
        <p role="alert" className="text-sm font-bold text-brand-red">
          {error}
        </p>
      )}
      {created && (
        <div role="status" className="rounded-xl bg-brand-sand p-4">
          <p className="font-bold">Account created for {created.email}</p>
          <p className="mt-1 text-sm">
            Temporary password (shown once, share it privately):{" "}
            <code className="font-extrabold">{created.temporaryPassword}</code>
          </p>
          <p className="mt-1 text-sm text-brand-muted">They must set up an authenticator app at first sign-in.</p>
        </div>
      )}
    </div>
  );
}

export function DisableButton({ userId, disabled }: { userId: string; disabled: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setStaffDisabledAction({ userId, disabled: !disabled });
          router.refresh();
        })
      }
      className="font-extrabold text-brand-indigo disabled:opacity-50"
    >
      {disabled ? "Enable" : "Disable"}
    </button>
  );
}
