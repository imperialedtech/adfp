import type { Metadata } from "next";
import { ButtonLink, FaqList, PageHead } from "@/components/page-parts";

export const metadata: Metadata = { title: "FAQ | ADFP" };

export default function FaqPage() {
  return (
    <main className="flex-1">
      <PageHead
        kicker="FAQ"
        title="Frequently asked questions"
        intro="Everything about eligibility, devices, repayments and your data."
      />
      <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-12">
        <FaqList />
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-line p-5">
          <b>Didn’t find your answer?</b>
          <ButtonLink href="/help" variant="teal">
            Contact us
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
