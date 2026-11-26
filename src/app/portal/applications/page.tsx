import Link from "next/link";
import { StatusBadge } from "@/components/portal/ui";
import { canViewFullDetail, STATUS_LABELS } from "@/domain/permissions";
import { formatPhone } from "@/domain/phone";
import { STATUSES, type ApplicationStatus } from "@/domain/status";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/server/auth/session";
import { listQueue } from "@/server/services/portal";

type Props = { searchParams: Promise<{ status?: string }> };

export default async function ApplicationsPage({ searchParams }: Props) {
  const session = await requireStaff();
  const rows = await listQueue(session);
  const { status } = await searchParams;
  const filter = STATUSES.find((s) => s === status) as ApplicationStatus | undefined;
  const shown = filter ? rows.filter((r) => r.status === filter) : rows;
  const full = canViewFullDetail(session.role);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <h1 className="text-3xl font-extrabold text-brand-indigo">Applications</h1>
      {!full && (
        <p className="mt-2 text-sm text-brand-muted">
          Names and phone numbers are masked for your role. You see what you need to do your step.
        </p>
      )}
      <nav aria-label="Filter by status" className="mt-4 flex flex-wrap gap-2">
        <Link
          href="/portal/applications"
          className={`rounded-full px-4 py-1 text-sm font-extrabold ${!filter ? "bg-brand-indigo text-white" : "bg-brand-lilac text-brand-indigo"}`}
        >
          All ({rows.length})
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/portal/applications?status=${s}`}
            className={`rounded-full px-4 py-1 text-sm font-extrabold ${filter === s ? "bg-brand-indigo text-white" : "bg-brand-lilac text-brand-indigo"}`}
          >
            {STATUS_LABELS[s]} ({rows.filter((r) => r.status === s).length})
          </Link>
        ))}
      </nav>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-brand-line bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-brand-soft text-brand-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Code</th>
              <th className="font-semibold">Customer</th>
              <th className="font-semibold">Phone</th>
              <th className="font-semibold">Devices</th>
              <th className="font-semibold">Received</th>
              <th className="font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-brand-muted">
                  No applications here.
                </td>
              </tr>
            )}
            {shown.map((r) => (
              <tr key={r.code} className="border-t border-brand-line">
                <td className="px-4 py-3">
                  <Link href={`/portal/applications/${r.code}`} className="font-extrabold text-brand-indigo">
                    {r.code}
                  </Link>
                </td>
                <td>{r.customerName}</td>
                <td className="tabular-nums">{r.masked ? r.customerPhone : formatPhone(r.customerPhone)}</td>
                <td>{r.devices}</td>
                <td>{formatDate(r.createdAt)}</td>
                <td>
                  <StatusBadge status={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
