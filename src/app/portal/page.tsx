import Link from "next/link";
import { portalCard, StatusBadge } from "@/components/portal/ui";
import { ROLE_LABELS, STATUS_LABELS } from "@/domain/permissions";
import { nextStep, STATUSES } from "@/domain/status";
import { requireStaff } from "@/server/auth/session";
import { listQueue } from "@/server/services/portal";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function PortalHome({ searchParams }: Props) {
  const session = await requireStaff();
  const rows = await listQueue(session);
  const { error } = await searchParams;

  // "Your queue": applications waiting on a step this role owns.
  const mine = rows.filter((r) => nextStep(r.status)?.owner === session.role);
  const count = (s: string) => rows.filter((r) => r.status === s).length;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      {error === "forbidden" && (
        <p role="alert" className="mb-4 rounded-xl bg-brand-red-tint p-3 font-bold text-brand-red">
          Your role cannot open that page.
        </p>
      )}
      <h1 className="text-3xl font-extrabold text-brand-indigo">Welcome, {session.displayName}</h1>
      <p className="mt-1 text-brand-body">{ROLE_LABELS[session.role]}</p>

      <section aria-labelledby="queue" className={`${portalCard} mt-6`}>
        <h2 id="queue" className="text-lg font-extrabold">
          Waiting on you
        </h2>
        {mine.length === 0 ? (
          <p className="mt-2 text-brand-muted">Nothing is waiting on your team right now.</p>
        ) : (
          <ul className="mt-3 divide-y divide-brand-line">
            {mine.slice(0, 8).map((r) => (
              <li key={r.code} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  <Link href={`/portal/applications/${r.code}`} className="font-extrabold text-brand-indigo">
                    {r.code}
                  </Link>{" "}
                  · {r.customerName} · {r.devices}
                </span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        )}
        {mine.length > 0 && (
          <p className="mt-3 text-sm text-brand-muted">
            {mine.length} {mine.length === 1 ? "application" : "applications"} waiting.
          </p>
        )}
      </section>

      <section aria-labelledby="counts" className="mt-6">
        <h2 id="counts" className="text-lg font-extrabold">
          All applications by status
        </h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STATUSES.map((s) => (
            <div key={s} className={portalCard}>
              <dt className="text-sm text-brand-muted">{STATUS_LABELS[s]}</dt>
              <dd className="text-3xl font-extrabold text-brand-ink">{count(s)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4">
          <Link href="/portal/applications" className="font-extrabold text-brand-indigo">
            View all applications →
          </Link>
        </p>
      </section>
    </main>
  );
}
