import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ApplicationProgress } from "@/components/application-progress";
import { PageHead } from "@/components/page-parts";
import { AutoRefresh } from "@/components/tracking";
import { formatPhone } from "@/domain/phone";
import { getAccount } from "@/server/services/tracking";
import { logoutAction } from "./actions";

export const metadata: Metadata = { title: "My account | ADFP", robots: { index: false } };

export default function AccountPage() {
  return (
    <main className="flex-1">
      <PageHead kicker="My account" title="Your applications" />
      <section className="mx-auto max-w-3xl px-5 py-10">
        <Suspense fallback={<p className="text-brand-muted">Loading your account…</p>}>
          <Account />
        </Suspense>
      </section>
    </main>
  );
}

async function Account() {
  const account = await getAccount();
  if (!account) redirect("/login");

  return (
    <div className="flex flex-col gap-5">
      <AutoRefresh />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-brand-body">
          Signed in as <b>{formatPhone(account.phone)}</b>
        </p>
        <form action={logoutAction}>
          <button className="rounded-full border-2 border-brand-line px-4 py-2 text-sm font-extrabold text-brand-indigo">
            Log out
          </button>
        </form>
      </div>
      {account.applications.length === 0 ? (
        <div className="rounded-3xl border border-brand-line bg-white p-8">
          <h2 className="text-xl font-extrabold">No applications yet</h2>
          <p className="mt-2 text-brand-body">When you apply, your application and repayments appear here.</p>
          <Link href="/devices" className="mt-4 inline-block font-extrabold text-brand-indigo">
            Browse devices →
          </Link>
        </div>
      ) : (
        account.applications.map((app) => <ApplicationProgress key={app.code} app={app} showRepayments />)
      )}
    </div>
  );
}
