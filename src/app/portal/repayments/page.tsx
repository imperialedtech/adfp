import Link from "next/link";
import { portalCard } from "@/components/portal/ui";
import { formatNaira } from "@/domain/pricing";
import { requireStaff } from "@/server/auth/session";
import { listRepayments } from "@/server/services/portal-programme";

export default async function RepaymentsPage() {
  const session = await requireStaff(["iet_admin", "lotus_officer"]);
  const rows = await listRepayments(session);
  const monthlyTotal = rows.reduce((sum, r) => sum + r.monthlyNaira, 0);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <h1 className="text-3xl font-extrabold text-brand-indigo">Repayments</h1>
      <p className="mt-2 max-w-2xl rounded-xl bg-brand-sand p-3 text-sm">
        Expected figures only. They come from the agreed monthly amounts of delivered devices. Real collected, due and overdue
        amounts arrive when LOTUS Bank shares repayment data.
      </p>
      <dl className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className={portalCard}>
          <dt className="text-sm text-brand-muted">Devices in repayment</dt>
          <dd className="text-3xl font-extrabold">{rows.length}</dd>
        </div>
        <div className={portalCard}>
          <dt className="text-sm text-brand-muted">Expected each month (sample)</dt>
          <dd className="text-3xl font-extrabold">{formatNaira(monthlyTotal)}</dd>
        </div>
      </dl>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-brand-line bg-white">
        <table className="w-full min-w-[640px] text-left text-sm tabular-nums">
          <thead className="bg-brand-soft text-brand-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Application</th>
              <th className="font-semibold">Customer</th>
              <th className="font-semibold">Device</th>
              <th className="font-semibold">Monthly</th>
              <th className="font-semibold">Months</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-brand-muted">
                  No delivered devices yet.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.code} className="border-t border-brand-line">
                <td className="px-4 py-3">
                  <Link href={`/portal/applications/${r.code}`} className="font-extrabold text-brand-indigo">
                    {r.code}
                  </Link>
                </td>
                <td>{r.customer}</td>
                <td>{r.devices}</td>
                <td>{formatNaira(r.monthlyNaira)}</td>
                <td>{r.periodMonths}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
