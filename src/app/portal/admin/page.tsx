import Link from "next/link";
import { portalCard, StatusBadge } from "@/components/portal/ui";
import { ROLE_LABELS } from "@/domain/permissions";
import { formatDateTime } from "@/lib/format";
import { requireStaff } from "@/server/auth/session";
import { getAdminOverview } from "@/server/services/portal-admin";

const ACTION_LABELS: Record<string, string> = {
  viewed_application: "Viewed an application",
  exported_applications: "Exported applications",
  changed_price: "Changed a price",
  device_added: "Added a device",
  device_edited: "Edited a device",
  device_deleted: "Deleted a device",
  device_shown: "Showed a device",
  device_hidden: "Hid a device",
  device_photo_uploaded: "Uploaded a device photo",
  champion_activated: "Activated a Champion",
  champion_deactivated: "Deactivated a Champion",
};
const actionLabel = (a: string) => ACTION_LABELS[a] ?? a.replace(/_/g, " ");

export default async function AdminOverviewPage() {
  const session = await requireStaff(["iet_admin"]);
  const data = await getAdminOverview(session);
  if (!data) return null;
  const { totals, accounts, events, audit } = data;

  const tiles: [string, number, string?][] = [
    ["Applications, all time", totals.applications, "/portal/applications"],
    ["Applications, last 7 days", totals.applicationsLast7Days],
    ["Waiting on LOTUS Bank", totals.awaitingLotus, "/portal/applications"],
    ["Customer accounts", accounts.total],
    ["Unhandled messages", totals.unhandledMessages, "/portal/inbox"],
    ["Organisations to review", totals.pendingOrganisations, "/portal/organisations"],
    ["Devices out of stock", totals.outOfStockDevices, "/portal/devices"],
  ];

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <h1 className="text-3xl font-extrabold text-brand-indigo">Admin overview</h1>
      <p className="mt-2 max-w-2xl text-brand-body">Everything across ADFP in one place. Only IET administrators can see this page.</p>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(([label, value, href]) => (
          <div key={label} className={portalCard}>
            <dt className="text-sm text-brand-muted">{label}</dt>
            <dd className="text-3xl font-extrabold text-brand-ink">{value}</dd>
            {href && (
              <Link href={href} className="text-sm font-extrabold text-brand-indigo">
                Open →
              </Link>
            )}
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="events" className={portalCard}>
          <h2 id="events" className="text-lg font-extrabold">
            Latest application activity
          </h2>
          {events.length === 0 ? (
            <p className="mt-2 text-brand-muted">Nothing yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-brand-line text-sm">
              {events.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    <Link href={`/portal/applications/${e.code}`} className="font-extrabold text-brand-indigo">
                      {e.code}
                    </Link>{" "}
                    <span className="text-brand-muted">
                      {e.role ? ROLE_LABELS[e.role] : e.source === "customer" ? "Customer" : e.source} · {formatDateTime(e.at)}
                    </span>
                  </span>
                  <StatusBadge status={e.to} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="accounts" className={portalCard}>
          <h2 id="accounts" className="text-lg font-extrabold">
            Newest customer accounts
          </h2>
          {accounts.recent.length === 0 ? (
            <p className="mt-2 text-brand-muted">No customer accounts yet.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-brand-muted">
                  <tr>
                    <th className="py-1 font-semibold">Account</th>
                    <th className="font-semibold">Applications</th>
                    <th className="font-semibold">Last login</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.recent.map((a) => (
                    <tr key={a.id} className="border-t border-brand-line">
                      <td className="py-2">
                        <b>{a.fullName}</b>
                        <br />
                        <span className="text-brand-muted">{a.email}</span>
                      </td>
                      <td>{a.applications}</td>
                      <td className="text-brand-muted">{a.lastLoginAt ? formatDateTime(a.lastLoginAt) : "Never"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section aria-labelledby="audit" className={`${portalCard} mt-6`}>
        <h2 id="audit" className="text-lg font-extrabold">
          Audit log
        </h2>
        <p className="text-sm text-brand-muted">Every staff action on sensitive data. It cannot be edited or deleted.</p>
        {audit.length === 0 ? (
          <p className="mt-2 text-brand-muted">Nothing recorded yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="text-brand-muted">
                <tr>
                  <th className="py-1 font-semibold">When</th>
                  <th className="font-semibold">Who</th>
                  <th className="font-semibold">Action</th>
                  <th className="font-semibold">On</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((a) => (
                  <tr key={a.id} className="border-t border-brand-line">
                    <td className="py-2 text-brand-muted">{formatDateTime(a.at)}</td>
                    <td>{a.role ? ROLE_LABELS[a.role] : "System"}</td>
                    <td className="font-bold">{actionLabel(a.action)}</td>
                    <td className="text-brand-muted">{a.entity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
