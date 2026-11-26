import type { Metadata } from "next";
import { registerChampionAction } from "@/app/programme/actions";
import { PageHead } from "@/components/page-parts";
import { PublicForm } from "@/components/public-form";
import { CHAMPION_REACH } from "@/domain/programme";

export const metadata: Metadata = { title: "ADFP Champions | ADFP" };

export default function ChampionsPage() {
  return (
    <main className="flex-1">
      <PageHead
        kicker="ADFP Champions"
        title="Become a Champion"
        intro="Union reps, school administrators, market leaders and HR officers help their people sign up, and earn a reward for every device that is funded."
      />
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-3 text-brand-body">
          <h2 className="text-xl font-extrabold text-brand-ink">How it works</h2>
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            <li>Tell us about yourself and the people you work with.</li>
            <li>We confirm you and send your Champion code.</li>
            <li>People enter your code when they apply. You are credited when their device is funded.</li>
          </ol>
          <p className="text-sm text-brand-muted">[Reward amount and terms to be confirmed by the partners.]</p>
        </div>
        <PublicForm
          action={registerChampionAction}
          submitLabel="Become a Champion"
          successTitle="Thanks, we have your details"
          successBody="Your reference is {reference}. We will contact you to confirm and activate your Champion code."
          fields={[
            { name: "fullName", label: "Full name", autoComplete: "name" },
            { name: "phone", label: "Phone number", type: "tel", autoComplete: "tel" },
            { name: "organisationName", label: "Organisation or group you represent" },
            { name: "state", label: "State", autoComplete: "address-level1" },
            { name: "reach", label: "How many people could you reach?", type: "select", options: CHAMPION_REACH },
          ]}
        />
      </section>
    </main>
  );
}
