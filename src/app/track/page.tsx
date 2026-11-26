import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/page-parts";
import { TrackForm } from "@/components/tracking";

export const metadata: Metadata = { title: "Track my application | ADFP" };

export default function TrackPage() {
  return (
    <main className="flex-1">
      <PageHead
        kicker="Track my application"
        title="Track your application"
        intro="Enter the application code from your confirmation, or log in to see everything in your account."
      />
      <section className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-12">
        <TrackForm />
        <p className="text-sm text-brand-muted">
          No application yet?{" "}
          <Link href="/eligibility" className="font-extrabold text-brand-indigo">
            Check if you qualify
          </Link>
          . Or{" "}
          <Link href="/login" className="font-extrabold text-brand-indigo">
            log in
          </Link>{" "}
          to see all your applications.
        </p>
      </section>
    </main>
  );
}
