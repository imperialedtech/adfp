import { RowAction } from "@/components/portal/row-action";
import { canManageProgramme } from "@/domain/permissions";
import { formatPhone } from "@/domain/phone";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/server/auth/session";
import { listChampions } from "@/server/services/portal-programme";
import { setChampionActiveAction } from "../actions";

export default async function ChampionsAdminPage() {
  const session = await requireStaff(["iet_admin", "partnerships"]);
  const champions = await listChampions(session);
  const canManage = canManageProgramme(session.role);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <h1 className="text-3xl font-extrabold text-brand-indigo">Champions</h1>
      <p className="mt-2 max-w-2xl text-brand-body">
        People who help others sign up. A Champion’s code works only while they are active; applications that use it are
        counted as their referrals.
      </p>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-brand-line bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-brand-soft text-brand-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Champion</th>
              <th className="font-semibold">Group</th>
              <th className="font-semibold">State / reach</th>
              <th className="font-semibold">Code</th>
              <th className="font-semibold">Referrals</th>
              <th className="font-semibold">Status</th>
              {canManage && <th />}
            </tr>
          </thead>
          <tbody>
            {champions.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-brand-muted">
                  No Champions yet.
                </td>
              </tr>
            )}
            {champions.map((c) => (
              <tr key={c.id} className="border-t border-brand-line align-top">
                <td className="px-4 py-3">
                  <b>{c.fullName}</b>
                  <div className="text-xs text-brand-muted">
                    {c.phone?.startsWith("+234") ? formatPhone(c.phone) : c.phone} · joined {formatDate(c.createdAt)}
                  </div>
                </td>
                <td>{c.organisationName}</td>
                <td>
                  {c.state}
                  <div className="text-xs text-brand-muted">{c.reach}</div>
                </td>
                <td className="font-mono">{c.code}</td>
                <td>{c.referrals}</td>
                <td>{c.active ? "Active" : "Pending"}</td>
                {canManage && (
                  <td className="pr-4 text-right">
                    <RowAction
                      action={setChampionActiveAction}
                      args={{ id: c.id, active: !c.active }}
                      label={c.active ? "Deactivate" : "Activate"}
                      tone={c.active ? "danger" : "default"}
                    />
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
