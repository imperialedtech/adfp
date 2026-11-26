import { RowAction } from "@/components/portal/row-action";
import { canManageProgramme } from "@/domain/permissions";
import { formatPhone } from "@/domain/phone";
import { ORG_STATUS_LABELS } from "@/domain/programme";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/server/auth/session";
import { listOrganisations } from "@/server/services/portal-programme";
import { setOrganisationStatusAction } from "../actions";

export default async function OrganisationsAdminPage() {
  const session = await requireStaff(["iet_admin", "lotus_officer", "partnerships"]);
  const orgs = await listOrganisations(session);
  const canManage = canManageProgramme(session.role);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <h1 className="text-3xl font-extrabold text-brand-indigo">Organisations</h1>
      <p className="mt-2 max-w-2xl text-brand-body">
        Employers, schools and groups that asked to join. Activating one gives it a sign-up code that works when people apply.
      </p>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-brand-line bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-brand-soft text-brand-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Organisation</th>
              <th className="font-semibold">Contact</th>
              <th className="font-semibold">Size / repayment</th>
              <th className="font-semibold">Registered</th>
              <th className="font-semibold">Status</th>
              <th className="font-semibold">Code</th>
              {canManage && <th />}
            </tr>
          </thead>
          <tbody>
            {orgs.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-brand-muted">
                  No organisations yet.
                </td>
              </tr>
            )}
            {orgs.map((o) => (
              <tr key={o.id} className="border-t border-brand-line align-top">
                <td className="px-4 py-3">
                  <b>{o.name}</b>
                  <div className="text-xs text-brand-muted">
                    {o.reference} · {o.type}
                  </div>
                </td>
                <td>
                  {o.contactName}
                  <div className="text-xs text-brand-muted">
                    {o.contactPhone ? (o.contactPhone.startsWith("+234") ? formatPhone(o.contactPhone) : o.contactPhone) : ""}
                    {o.contactEmail ? ` · ${o.contactEmail}` : ""}
                  </div>
                </td>
                <td>
                  {o.size}
                  <div className="text-xs text-brand-muted">{o.route}</div>
                </td>
                <td>{formatDate(o.createdAt)}</td>
                <td>
                  <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${o.status === "active" ? "bg-brand-teal-tint text-brand-teal" : o.status === "suspended" ? "bg-brand-red-tint text-brand-red" : "bg-brand-sand text-brand-ink"}`}>
                    {ORG_STATUS_LABELS[o.status]}
                  </span>
                </td>
                <td className="font-mono">{o.code ?? "–"}</td>
                {canManage && (
                  <td className="pr-4 text-right">
                    <div className="flex flex-col items-end gap-1">
                      {o.status !== "active" && (
                        <RowAction action={setOrganisationStatusAction} args={{ id: o.id, status: "active" as const }} label="Activate" />
                      )}
                      {o.status === "active" && (
                        <RowAction action={setOrganisationStatusAction} args={{ id: o.id, status: "suspended" as const }} label="Suspend" tone="danger" />
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
