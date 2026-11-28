"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { type ApplicationStatus } from "@/domain/status";
import { customerTimeline, sampleSchedule } from "@/domain/tracking";
import { formatNaira } from "@/domain/pricing";
import { formatDate, formatDateTime } from "@/lib/format";

/** Re-reads the page every 30 seconds so a status change made in the portal shows up without a reload. */
export function AutoRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}

export function Timeline({
  status,
  delivery,
  events,
}: {
  status: ApplicationStatus;
  delivery: "delivery" | "collection";
  events: { status: ApplicationStatus; at: string }[];
}) {
  const steps = customerTimeline(status, delivery);
  const when = (key: string) => events.find((e) => e.status === key)?.at;
  return (
    <ol className="flex flex-col">
      {steps.map((s, i) => {
        const at = when(s.key);
        return (
          <li key={s.key} className="flex gap-4" aria-current={s.state === "now" ? "step" : undefined}>
            <div className="flex flex-col items-center">
              <span
                className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-extrabold ${
                  s.state === "done"
                    ? "bg-brand-teal text-white"
                    : s.state === "now"
                      ? "ring bg-brand-indigo text-white"
                      : "bg-brand-line text-brand-muted"
                }`}
              >
                {s.state === "done" ? "✓" : i + 1}
              </span>
              {i < steps.length - 1 && <span className={`w-0.5 flex-1 ${s.state === "done" ? "bg-brand-teal" : "bg-brand-line"}`} />}
            </div>
            <div className="pb-6">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <b className={s.state === "todo" ? "text-brand-muted" : "text-brand-ink"}>{s.title}</b>
                <span className="text-xs font-bold text-brand-muted">
                  {at ? formatDateTime(at) : s.state === "now" ? "In progress" : ""}
                </span>
              </div>
              <p className="text-sm text-brand-body">{s.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Sample repayment schedule, shown once a device is delivered. Real data comes from LOTUS later. */
export function ScheduleTable({ deliveredAt, months, monthlyNaira }: { deliveredAt: string; months: number; monthlyNaira: number }) {
  const rows = sampleSchedule(deliveredAt.slice(0, 10), months, monthlyNaira);
  return (
    <div>
      <p className="text-sm text-brand-muted">
        Sample schedule. LOTUS Bank confirms the real dates and amounts in your financing agreement.
      </p>
      <div className="mt-3 max-h-80 overflow-auto rounded-2xl border border-brand-line">
        <table className="w-full text-left text-sm tabular-nums">
          <thead className="sticky top-0 bg-brand-soft text-brand-muted">
            <tr>
              <th className="px-4 py-2 font-semibold">#</th>
              <th className="font-semibold">Due</th>
              <th className="pr-4 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.number} className="border-t border-brand-line">
                <td className="px-4 py-2">{r.number}</td>
                <td>{formatDate(r.dueDate + "T12:00:00Z")}</td>
                <td className="pr-4 text-right">{formatNaira(r.amountNaira)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TrackForm() {
  const router = useRouter();
  return (
    <form
      method="get"
      action="/track"
      onSubmit={(e) => {
        e.preventDefault();
        const code = String(new FormData(e.currentTarget).get("code") ?? "").trim();
        if (code) router.push(`/track/${encodeURIComponent(code.toUpperCase())}`);
      }}
      className="flex max-w-lg flex-col gap-3 rounded-3xl border border-brand-line bg-white p-6"
    >
      <label className="flex flex-col gap-1 text-sm font-bold">
        Application code
        <input
          name="code"
          required
          autoComplete="off"
          autoCapitalize="characters"
          placeholder="ADFP-7Q3K9X"
          className="rounded-xl border-2 border-brand-line px-3 py-2 font-normal uppercase"
        />
      </label>
      <button className="w-fit rounded-full bg-brand-indigo px-6 py-3 font-extrabold text-white">Track</button>
    </form>
  );
}
