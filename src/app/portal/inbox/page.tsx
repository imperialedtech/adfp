import { RowAction } from "@/components/portal/row-action";
import { formatPhone } from "@/domain/phone";
import { formatDateTime } from "@/lib/format";
import { requireStaff } from "@/server/auth/session";
import { listLeads } from "@/server/services/portal-programme";
import { setLeadHandledAction } from "../actions";

const KIND_LABEL = { support: "Support", quote: "Quote", device_interest: "Interest", waitlist: "Waitlist" } as const;

export default async function InboxPage() {
  const session = await requireStaff(["iet_admin", "partnerships"]);
  const leads = await listLeads(session);
  const open = leads.filter((l) => !l.handled).length;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <h1 className="text-3xl font-extrabold text-brand-indigo">Inbox</h1>
      <p className="mt-2 text-brand-body">
        Messages from the website: help requests, quote requests, device interest and the state waitlist. {open} open.
      </p>
      <ul className="mt-6 flex flex-col gap-3">
        {leads.length === 0 && <li className="rounded-2xl border border-brand-line bg-white p-8 text-center text-brand-muted">Nothing here yet.</li>}
        {leads.map((l) => (
          <li key={l.id} className={`flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-brand-line p-4 ${l.handled ? "bg-brand-soft opacity-70" : "bg-white"}`}>
            <div className="min-w-60 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-brand-lilac px-3 py-1 text-xs font-extrabold text-brand-indigo">{KIND_LABEL[l.kind]}</span>
                <b>{l.name ?? "Unknown"}</b>
                {l.phone && <span className="tabular-nums text-brand-body">{l.phone.startsWith("+234") ? formatPhone(l.phone) : l.phone}</span>}
              </div>
              {l.deviceName && <p className="mt-1 text-sm text-brand-body">Device: {l.deviceName}</p>}
              {l.message && <p className="mt-1 whitespace-pre-wrap text-sm">{l.message}</p>}
              <p className="mt-1 text-xs text-brand-muted">{formatDateTime(l.createdAt)}</p>
            </div>
            <RowAction action={setLeadHandledAction} args={{ id: l.id, handled: !l.handled }} label={l.handled ? "Reopen" : "Mark handled"} />
          </li>
        ))}
      </ul>
    </main>
  );
}
