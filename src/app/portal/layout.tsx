import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  canManageProgramme,
  canManageTeam,
  canReadChampionsAndInbox,
  canReadOrganisations,
  canViewRepayments,
  ROLE_LABELS,
} from "@/domain/permissions";
import { getAuthState } from "@/server/auth/session";
import { signOutAction } from "./actions";

export const metadata: Metadata = {
  title: "Partner portal | ADFP",
  robots: { index: false, follow: false },
};

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="h-12 border-b border-brand-line bg-brand-indigo-dark" />}>
        <PortalBar />
      </Suspense>
      <Suspense fallback={<p className="p-8 text-brand-muted">Loading…</p>}>{children}</Suspense>
    </>
  );
}

async function PortalBar() {
  const auth = await getAuthState();
  if (auth.state !== "ready") {
    return (
      <div className="bg-brand-indigo-dark px-5 py-3 text-sm font-bold text-white">
        <div className="mx-auto max-w-6xl">ADFP partner portal</div>
      </div>
    );
  }
  const { session } = auth;
  return (
    <div className="bg-brand-indigo-dark px-5 py-3 text-sm text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <nav aria-label="Portal" className="flex flex-wrap items-center gap-5 font-bold">
          <span className="text-brand-teal-bright">Partner portal</span>
          <Link href="/portal">Overview</Link>
          {canManageTeam(session.role) && <Link href="/portal/admin">Admin</Link>}
          <Link href="/portal/applications">Applications</Link>
          {canManageProgramme(session.role) && <Link href="/portal/devices">Devices</Link>}
          {canReadOrganisations(session.role) && <Link href="/portal/organisations">Organisations</Link>}
          {canReadChampionsAndInbox(session.role) && <Link href="/portal/champions">Champions</Link>}
          {canReadChampionsAndInbox(session.role) && <Link href="/portal/inbox">Inbox</Link>}
          {canViewRepayments(session.role) && <Link href="/portal/repayments">Repayments</Link>}
          <Link href="/portal/reports">Reports</Link>
          {canManageTeam(session.role) && <Link href="/portal/team">Team</Link>}
        </nav>
        <div className="flex items-center gap-4">
          <Link href="/portal/account" className="hover:underline">
            {session.displayName} · {ROLE_LABELS[session.role]}
          </Link>
          <form action={signOutAction}>
            <button className="rounded-full border border-white/40 px-3 py-1 font-bold hover:bg-white/10">Sign out</button>
          </form>
        </div>
      </div>
    </div>
  );
}
