import type { Metadata } from "next";
import { EligibilityQuiz } from "@/components/eligibility-quiz";

export const metadata: Metadata = { title: "Eligibility check | ADFP" };

export default function EligibilityPage() {
  return (
    <main className="flex-1 bg-brand-indigo px-5 py-12 sm:py-16">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4 text-white">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-wide text-brand-teal-bright">Eligibility check</p>
            <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">See if you qualify in about two minutes.</h1>
          </div>
          <p className="max-w-sm text-brand-lilac">No ID, BVN or bank details needed. This won’t affect your credit record.</p>
        </div>
        <EligibilityQuiz />
      </div>
    </main>
  );
}
