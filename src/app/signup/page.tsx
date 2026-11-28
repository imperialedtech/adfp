import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/account-forms";
import { PageHead } from "@/components/page-parts";
import { getCustomerIdentity } from "@/server/auth/customer-session";

export const metadata: Metadata = { title: "Create an account | ADFP", robots: { index: false } };

export default function SignupPage() {
  return (
    <main className="flex-1">
      <PageHead kicker="Account" title="Create your account" intro="Track your applications in one place." />
      <section className="mx-auto max-w-6xl px-5 py-12">
        <Suspense fallback={null}>
          <Gate />
        </Suspense>
        <p className="mt-6 text-sm text-brand-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-extrabold text-brand-indigo">
            Log in
          </Link>
        </p>
      </section>
    </main>
  );
}

async function Gate() {
  if (await getCustomerIdentity()) redirect("/account");
  return <SignupForm />;
}
