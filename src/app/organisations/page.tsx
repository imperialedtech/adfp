import type { Metadata } from "next";
import { PageHead } from "@/components/page-parts";
import { PublicForm } from "@/components/public-form";
import { ORG_REPAYMENT_ROUTES, ORG_SIZES, ORG_TYPES } from "@/domain/programme";
import { registerOrganisationAction } from "@/app/programme/actions";

export const metadata: Metadata = { title: "For organisations | ADFP" };

export default function OrganisationsPage() {
  return (
    <main className="flex-1">
      <PageHead
        kicker="For organisations"
        title="Bring ADFP to your staff or members"
        intro="Employers, associations, HR platforms, schools, universities and public bodies register once, free. We agree how repayments are collected, then give you a sign-up code for your people."
      />
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-3 text-brand-body">
          <h2 className="text-xl font-extrabold text-brand-ink">What your organisation gets</h2>
          <ul className="flex flex-col gap-2">
            <li>✓ Your own sign-up code for your people</li>
            <li>✓ Repayments through payroll, HR app, bursary or IPPIS</li>
            <li>✓ Monthly reports on sign-ups and deliveries</li>
          </ul>
          <p className="text-sm text-brand-muted">Registration is a request: an IET administrator reviews it and gets in touch before it is activated.</p>
        </div>
        <PublicForm
          action={registerOrganisationAction}
          submitLabel="Register my organisation"
          successTitle="Thanks, we have your request"
          successBody="Your reference is {reference}. We will call you within two working days to agree how repayments are collected."
          fields={[
            { name: "name", label: "Organisation name", autoComplete: "organization" },
            { name: "type", label: "Type of organisation", type: "select", options: ORG_TYPES },
            { name: "contactName", label: "Contact person", autoComplete: "name" },
            { name: "contactPhone", label: "Contact phone", type: "tel", autoComplete: "tel" },
            { name: "contactEmail", label: "Contact email", type: "email", autoComplete: "email" },
            { name: "size", label: "How many people?", type: "select", options: ORG_SIZES },
            { name: "route", label: "How could repayments be collected?", type: "select", options: ORG_REPAYMENT_ROUTES },
          ]}
        />
      </section>
    </main>
  );
}
