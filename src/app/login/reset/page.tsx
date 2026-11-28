import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/components/account-forms";
import { PageHead } from "@/components/page-parts";

export const metadata: Metadata = { title: "Reset password | ADFP", robots: { index: false } };

export default function ResetPage() {
  return (
    <main className="flex-1">
      <PageHead kicker="Account" title="Reset your password" intro="Prove it is you with the code of an application on your account." />
      <section className="mx-auto max-w-6xl px-5 py-12">
        <ResetForm />
        <p className="mt-6 max-w-md text-sm text-brand-muted">
          No application on your account yet? <Link href="/help" className="font-extrabold text-brand-indigo">Contact us</Link> and we will help.
        </p>
      </section>
    </main>
  );
}
