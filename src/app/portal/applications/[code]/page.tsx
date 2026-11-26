import Link from "next/link";
import { notFound } from "next/navigation";
import { NoteForm, StepPanel } from "@/components/portal/application-actions";
import { portalCard, StatusBadge } from "@/components/portal/ui";
import { canAddNotes, ROLE_LABELS } from "@/domain/permissions";
import { formatPhone } from "@/domain/phone";
import { formatNaira } from "@/domain/pricing";
import { canAdvance, canDecline, nextStep } from "@/domain/status";
import { formatDateTime } from "@/lib/format";
import { requireStaff } from "@/server/auth/session";
import { getApplication } from "@/server/services/portal";

type Props = { params: Promise<{ code: string }> };

export default async function ApplicationPage({ params }: Props) {
  const session = await requireStaff();
  const { code } = await params;
  const app = await getApplication(session, code.toUpperCase());
  if (!app) notFound();

  const step = nextStep(app.status);
  const mine = canAdvance(app.status, session.role);
  const monthly = app.items.reduce((sum, i) => sum + i.monthlyNaira, 0);

  const rows: [string, string][] = [
    ["Customer", app.customerName],
    ["Phone", app.masked ? app.customerPhone : formatPhone(app.customerPhone)],
    ["State", app.state],
    ["Devices", app.devices],
    ["Getting it", app.delivery === "delivery" ? "Delivery" : "Collection"],
    ["Received", formatDateTime(app.createdAt)],
  ];
  if (!app.masked) {
    rows.push(
      ["Email", app.email ?? ""],
      ["Address", app.address ?? ""],
      ["Employer or business", app.employer ?? ""],
      ["Repayment", app.repaymentRoute === "salary_deduction" ? "Salary deduction" : "LOTUS Bank direct debit"],
      ["Monthly payment", `${formatNaira(monthly)} for ${app.periodMonths} months`],
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <Link href="/portal/applications" className="font-extrabold text-brand-indigo">
        ← All applications
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold text-brand-ink">{app.code}</h1>
        <StatusBadge status={app.status} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="details" className={portalCard}>
            <h2 id="details" className="text-lg font-extrabold">
              Application
            </h2>
            {app.masked && (
              <p className="mt-1 text-sm text-brand-muted">Personal details are masked for {ROLE_LABELS[session.role]}.</p>
            )}
            <dl className="mt-3 divide-y divide-brand-line">
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2">
                  <dt className="text-brand-muted">{k}</dt>
                  <dd className="text-right font-bold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          {!app.masked && (
            <section aria-labelledby="notes" className={portalCard}>
              <h2 id="notes" className="text-lg font-extrabold">
                Internal notes
              </h2>
              {app.notes.length === 0 ? (
                <p className="mt-2 text-brand-muted">No notes yet.</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-3">
                  {app.notes.map((n) => (
                    <li key={n.at + n.body} className="rounded-xl bg-brand-soft p-3">
                      <p>{n.body}</p>
                      <p className="mt-1 text-xs text-brand-muted">{formatDateTime(n.at)}</p>
                    </li>
                  ))}
                </ul>
              )}
              {canAddNotes(session.role) && (
                <div className="mt-4">
                  <NoteForm code={app.code} />
                </div>
              )}
            </section>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <section aria-labelledby="next" className={portalCard}>
            <h2 id="next" className="text-lg font-extrabold">
              Next step
            </h2>
            {!step ? (
              <p className="mt-2 text-brand-muted">
                {app.status === "declined" ? "This application was declined." : "This application is complete."}
              </p>
            ) : mine ? (
              <div className="mt-3">
                <StepPanel code={app.code} label={step.label} canDecline={canDecline(app.status, session.role)} />
              </div>
            ) : (
              <p className="mt-2 text-brand-muted">
                Waiting for <b>{ROLE_LABELS[step.owner]}</b>: “{step.label}”. Your role cannot do this step.
              </p>
            )}
          </section>

          {!app.masked && (
            <section aria-labelledby="history" className={portalCard}>
              <h2 id="history" className="text-lg font-extrabold">
                Status history
              </h2>
              <ol className="mt-3 flex flex-col gap-3">
                {app.events.map((e, i) => (
                  <li key={i} className="flex flex-col">
                    <StatusBadge status={e.toStatus} />
                    <span className="mt-1 text-xs text-brand-muted">
                      {formatDateTime(e.at)} · {e.actorRole ? ROLE_LABELS[e.actorRole] : e.source === "server" ? "ADFP system" : "Portal"}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
