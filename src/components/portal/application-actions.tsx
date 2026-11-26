"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addNoteAction, advanceAction } from "@/app/portal/actions";
import { portalButton, portalInput } from "@/components/portal/ui";

const ERRORS: Record<string, string> = {
  not_allowed: "Your role cannot do this step, or the application has already moved on.",
  not_found: "Application not found.",
  invalid_input: "Please check what you entered.",
  failed: "That did not work. Refresh and try again.",
};

export function StepPanel({
  code,
  label,
  canDecline,
}: {
  code: string;
  label: string;
  canDecline: boolean;
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function run(action: "advance" | "decline") {
    setError("");
    start(async () => {
      const res = await advanceAction({ code, action, note: note || undefined });
      if (res.ok) {
        setNote("");
        router.refresh();
      } else setError(ERRORS[res.error] ?? "Something went wrong.");
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-bold">
        Note (optional)
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={2} className={portalInput} />
      </label>
      <div className="flex flex-wrap gap-3">
        <button disabled={pending} onClick={() => run("advance")} className={portalButton}>
          {label}
        </button>
        {canDecline && (
          <button
            disabled={pending}
            onClick={() => run("decline")}
            className="rounded-full border-2 border-brand-red px-5 py-2 font-extrabold text-brand-red hover:bg-brand-red-tint disabled:opacity-50"
          >
            Decline
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm font-bold text-brand-red">
          {error}
        </p>
      )}
    </div>
  );
}

export function NoteForm({ code }: { code: string }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await addNoteAction({ code, body });
      if (res.ok) {
        setBody("");
        router.refresh();
      } else setError(ERRORS[res.error] ?? "Something went wrong.");
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-sm font-bold">
        Add an internal note
        <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} rows={2} className={portalInput} />
      </label>
      <button disabled={pending || !body.trim()} className={`${portalButton} w-fit`}>
        Save note
      </button>
      {error && (
        <p role="alert" className="text-sm font-bold text-brand-red">
          {error}
        </p>
      )}
    </form>
  );
}
