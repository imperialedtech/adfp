import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PasswordLoginForm } from "@/components/account-forms";
import { CustomerLoginForm } from "@/components/login-form";
import { PageHead } from "@/components/page-parts";
import { getCustomerIdentity } from "@/server/auth/customer-session";

export const metadata: Metadata = { title: "Log in | ADFP", robots: { index: false } };

export default function LoginPage() {
  return (
    <main className="flex-1">
      <PageHead kicker="Log in" title="Log in to your account" intro="Use your email and password." />
      <section className="mx-auto max-w-6xl px-5 py-12">
        <Suspense fallback={null}>
          <Gate />
        </Suspense>
      </section>
    </main>
  );
}

// Already signed in: go straight to the account.
async function Gate() {
  if (await getCustomerIdentity()) redirect("/account");
  return (
    <div className="flex flex-col gap-6">
      <PasswordLoginForm />
      <p className="text-sm text-brand-body">
        <Link href="/login/reset" className="font-extrabold text-brand-indigo">
          Forgot your password?
        </Link>
        {" · "}
        <Link href="/signup" className="font-extrabold text-brand-indigo">
          Create an account
        </Link>
      </p>
      <details className="max-w-md rounded-3xl border border-brand-line bg-white p-5">
        <summary className="cursor-pointer font-extrabold text-brand-indigo">No account? Use your application code</summary>
        <div className="mt-4">
          <CustomerLoginForm />
        </div>
      </details>
    </div>
  );
}
