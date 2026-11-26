import type { Metadata } from "next";
import { PageHead } from "@/components/page-parts";
import { LEGAL } from "@/content/site";

export const metadata: Metadata = { title: "Terms of use | ADFP" };

export default function TermsPage() {
  return (
    <main className="flex-1">
      <PageHead
        kicker="Terms"
        title="Terms of use"
        intro="The terms that apply when you use the ADFP website and apply for a device."
      />
      <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-5 py-12 leading-relaxed text-brand-body">
        {LEGAL.terms.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </section>
    </main>
  );
}
