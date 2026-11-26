"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type Result = { ok: true } | { ok: false; error: string; message?: string };

/**
 * A small button that runs a server action with fixed arguments (activate, hide, mark handled).
 * The server action re-checks the signed-in role; this component only decides how it looks.
 */
export function RowAction<A>({
  action,
  args,
  label,
  tone = "default",
}: {
  action: (args: A) => Promise<Result>;
  args: A;
  label: string;
  tone?: "default" | "danger";
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex flex-col items-end">
      <button
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError("");
            const res = await action(args);
            if (res.ok) router.refresh();
            else setError(res.message ?? "That did not work.");
          })
        }
        className={`font-extrabold disabled:opacity-50 ${tone === "danger" ? "text-brand-red" : "text-brand-indigo"}`}
      >
        {label}
      </button>
      {error && (
        <span role="alert" className="text-xs font-bold text-brand-red">
          {error}
        </span>
      )}
    </span>
  );
}
