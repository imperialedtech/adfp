import { portalCard } from "@/components/portal/ui";
import { ROLE_LABELS, STATUS_LABELS } from "@/domain/permissions";
import { requireStaff } from "@/server/auth/session";
import { getReport } from "@/server/services/portal-programme";

function Bars({ items }: { items: { label: string; count: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <ul className="flex flex-col gap-2">
      {items.length === 0 && <li className="text-brand-muted">No data yet.</li>}
      {items.map((i) => (
        <li key={i.label} className="grid grid-cols-[minmax(0,10rem)_1fr_2.5rem] items-center gap-3 text-sm">
          <span className="truncate">{i.label}</span>
          <span className="h-3 rounded-full bg-brand-line">
            <span className="block h-3 rounded-full bg-brand-indigo" style={{ width: `${(i.count / max) * 100}%` }} />
          </span>
          <span className="text-right font-bold tabular-nums">{i.count}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function ReportsPage() {
  const session = await requireStaff();
  const r = await getReport(session);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-indigo">Reports</h1>
          <p className="mt-1 text-sm text-brand-muted">Based on the applications visible to {ROLE_LABELS[session.role]}.</p>
        </div>
        <a href="/portal/export/applications" className="rounded-full bg-brand-indigo px-5 py-2 font-extrabold text-white hover:bg-brand-indigo-dark">
          Download applications (CSV)
        </a>
      </div>

      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className={portalCard}>
          <dt className="text-sm text-brand-muted">Applications</dt>
          <dd className="text-3xl font-extrabold">{r.total}</dd>
        </div>
        <div className={portalCard}>
          <dt className="text-sm text-brand-muted">Delivered</dt>
          <dd className="text-3xl font-extrabold">{r.byStatus.find((s) => s.status === "delivered")?.count ?? 0}</dd>
        </div>
        <div className={portalCard}>
          <dt className="text-sm text-brand-muted">Approval rate</dt>
          <dd className="text-3xl font-extrabold">{r.approvalRate === null ? "–" : `${Math.round(r.approvalRate * 100)}%`}</dd>
        </div>
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="r-status" className={portalCard}>
          <h2 id="r-status" className="mb-3 text-lg font-extrabold">
            By status
          </h2>
          <Bars items={r.byStatus.map((s) => ({ label: STATUS_LABELS[s.status], count: s.count }))} />
        </section>
        <section aria-labelledby="r-day" className={portalCard}>
          <h2 id="r-day" className="mb-3 text-lg font-extrabold">
            Received, last 14 days
          </h2>
          <Bars items={r.perDay.map((d) => ({ label: d.date.slice(5), count: d.count }))} />
        </section>
        <section aria-labelledby="r-device" className={portalCard}>
          <h2 id="r-device" className="mb-3 text-lg font-extrabold">
            By device
          </h2>
          <Bars items={r.byDevice} />
        </section>
        <section aria-labelledby="r-state" className={portalCard}>
          <h2 id="r-state" className="mb-3 text-lg font-extrabold">
            By state
          </h2>
          <Bars items={r.byState} />
        </section>
      </div>
    </main>
  );
}
