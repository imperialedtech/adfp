import { CreateStaffForm, DisableButton } from "@/components/portal/team-forms";
import { ROLE_LABELS } from "@/domain/permissions";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/server/auth/session";
import { listTeam } from "@/server/services/portal";

export default async function TeamPage() {
  const session = await requireStaff(["iet_admin"]);
  const team = await listTeam(session);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <h1 className="text-3xl font-extrabold text-brand-indigo">Team</h1>
      <p className="mt-2 max-w-2xl text-brand-body">
        Every account needs two-factor sign-in. Each partner role can do only its own step: LOTUS decides, IET sets up
        and delivers, T2 activates SIMs.
      </p>
      <div className="mt-6">
        <CreateStaffForm />
      </div>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-brand-line bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-brand-soft text-brand-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="font-semibold">Email</th>
              <th className="font-semibold">Role</th>
              <th className="font-semibold">Added</th>
              <th className="font-semibold">Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {team.map((m) => (
              <tr key={m.id} className="border-t border-brand-line">
                <td className="px-4 py-3 font-bold">{m.displayName}</td>
                <td>{m.email}</td>
                <td>{ROLE_LABELS[m.role]}</td>
                <td>{formatDate(m.createdAt)}</td>
                <td>{m.disabled ? "Disabled" : "Active"}</td>
                <td className="pr-4 text-right">{m.id !== session.userId && <DisableButton userId={m.id} disabled={m.disabled} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
