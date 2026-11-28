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
        title="Bring ADFP to your people"
        intro="Register free. We agree how repayments work, then give you a sign-up code."
      />
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-3 text-brand-body">
          <h2 className="text-xl font-extrabold text-brand-ink">What you get</h2>
          <ul className="flex flex-col gap-2">
            <li>✓ Your own sign-up code</li>
            <li>✓ Repayment by payroll or HR app</li>
            <li>✓ Monthly sign-up reports</li>
          </ul>
          <p className="text-sm text-brand-muted">We review every request and call you before activating.</p>
        </div>
        <PublicForm
          action={registerOrganisationAction}
          submitLabel="Register my organisation"
          successTitle="Thanks, we have your request"
          successBody="Your reference is {reference}. We will call you within two working days."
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
