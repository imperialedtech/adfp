import type { Metadata } from "next";
import { PageHead } from "@/components/page-parts";
import { LEGAL } from "@/content/site";

export const metadata: Metadata = { title: "Privacy notice | ADFP" };

export default function PrivacyPage() {
  return (
    <main className="flex-1">
      <PageHead
        kicker="Privacy"
        title="Privacy notice"
        intro="How ADFP collects, uses and protects your personal data under the Nigeria Data Protection Act 2023."
      />
      <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-5 py-12 leading-relaxed text-brand-body">
        {LEGAL.privacy.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </section>
    </main>
  );
}
