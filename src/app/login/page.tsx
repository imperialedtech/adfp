import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CustomerLoginForm } from "@/components/login-form";
import { PageHead } from "@/components/page-parts";
import { getCustomerPhone } from "@/server/auth/customer-session";

export const metadata: Metadata = { title: "Log in | ADFP", robots: { index: false } };

export default function LoginPage() {
  return (
    <main className="flex-1">
      <PageHead
        kicker="Log in"
        title="Log in to your account"
        intro="Use your application code and phone number."
      />
      <section className="mx-auto max-w-6xl px-5 py-12">
        <Suspense fallback={null}>
          <Gate />
        </Suspense>
        <p className="mt-6 max-w-md text-sm text-brand-muted">
          No account to create. Your account opens when you apply: log in with the code from your confirmation.{" "}
          <Link href="/devices" className="font-extrabold text-brand-indigo">
            Browse devices
          </Link>
        </p>
      </section>
    </main>
  );
}

// Already signed in: go straight to the account.
async function Gate() {
  if (await getCustomerPhone()) redirect("/account");
  return <CustomerLoginForm />;
}
