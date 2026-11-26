import { ScheduleTable, Timeline } from "@/components/tracking";
import { STATUS_LABELS } from "@/domain/permissions";
import { formatNaira } from "@/domain/pricing";
import { formatDate } from "@/lib/format";
import type { TrackedApplication } from "@/server/services/tracking";

/** Customer view of one application: what it is, where it is, and (once delivered) the repayments. */
export function ApplicationProgress({ app, showRepayments = false }: { app: TrackedApplication; showRepayments?: boolean }) {
  const monthly = app.items.reduce((sum, i) => sum + i.monthlyNaira, 0);
  const delivered = app.events.find((e) => e.status === "delivered");

  return (
    <article className="flex flex-col gap-5 rounded-3xl border border-brand-line bg-white p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-brand-muted">Application</p>
          <h2 className="text-xl font-extrabold tracking-wide text-brand-ink">{app.code}</h2>
          <p className="mt-1 text-brand-body">{app.items.map((i) => i.name).join(", ")}</p>
        </div>
        <span className="rounded-full bg-brand-lilac px-3 py-1 text-sm font-extrabold text-brand-indigo">
          {STATUS_LABELS[app.status]}
        </span>
      </header>

      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-brand-muted">Monthly payment</dt>
          <dd className="font-extrabold">
            {formatNaira(monthly)} × {app.periodMonths}
          </dd>
        </div>
        <div>
          <dt className="text-brand-muted">Repayment</dt>
          <dd className="font-extrabold">{app.repaymentRoute === "salary_deduction" ? "Salary deduction" : "Direct debit"}</dd>
        </div>
        <div>
          <dt className="text-brand-muted">Applied</dt>
          <dd className="font-extrabold">{formatDate(app.createdAt)}</dd>
        </div>
      </dl>

      <Timeline status={app.status} delivery={app.delivery} events={app.events} />

      {showRepayments && (
        <section aria-label="Repayments">
          <h3 className="text-lg font-extrabold">Repayments</h3>
          {delivered ? (
            <div className="mt-2">
              <ScheduleTable deliveredAt={delivered.at} months={app.periodMonths} monthlyNaira={monthly} />
            </div>
          ) : (
            <p className="mt-1 text-sm text-brand-muted">Your repayment schedule appears here once your device is delivered.</p>
          )}
        </section>
      )}
    </article>
  );
}
