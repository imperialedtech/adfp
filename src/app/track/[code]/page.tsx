import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ApplicationProgress } from "@/components/application-progress";
import { PageHead } from "@/components/page-parts";
import { AutoRefresh } from "@/components/tracking";
import { trackByCode } from "@/server/services/tracking";

export const metadata: Metadata = { title: "Track my application | ADFP", robots: { index: false } };

type Props = { params: Promise<{ code: string }> };

export default function TrackCodePage({ params }: Props) {
  return (
    <main className="flex-1">
      <PageHead kicker="Track my application" title="Track your device" />
      <section className="mx-auto max-w-3xl px-5 py-10">
        <Suspense fallback={<p className="text-brand-muted">Looking up your application…</p>}>
          <Result params={params} />
        </Suspense>
      </section>
    </main>
  );
}

async function Result({ params }: Props) {
  const { code } = await params;
  const app = await trackByCode(decodeURIComponent(code));

  if (!app) {
    return (
      <div className="rounded-3xl border border-brand-line bg-white p-8">
        <h2 className="text-xl font-extrabold">We couldn’t find that code</h2>
        <p className="mt-2 text-brand-body">Check it for typos. It looks like ADFP-7Q3K9X.</p>
        <Link href="/track" className="mt-4 inline-block font-extrabold text-brand-indigo">
          Try again
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <AutoRefresh />
      <ApplicationProgress app={app} />
      <p className="text-sm text-brand-muted">
        This page updates by itself. Hi {app.firstName}: to see your repayments,{" "}
        <Link href="/login" className="font-extrabold text-brand-indigo">
          log in to your account
        </Link>
        .
      </p>
    </div>
  );
}
