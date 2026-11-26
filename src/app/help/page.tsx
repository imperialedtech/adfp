import type { Metadata } from "next";
import Link from "next/link";
import { sendHelpMessageAction } from "@/app/programme/actions";
import { PageHead } from "@/components/page-parts";
import { PublicForm } from "@/components/public-form";

export const metadata: Metadata = { title: "Help and contact | ADFP" };

const TOPICS = [
  "A question before applying",
  "My application",
  "Delivery or collection",
  "Repayments",
  "Device problem or warranty",
  "Something else",
] as const;

export default function HelpPage() {
  return (
    <main className="flex-1">
      <PageHead kicker="Help" title="Help and contact" intro="Talk to a real person, Monday to Saturday, 8am to 6pm." />
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-brand-teal-tint p-6">
            <b>WhatsApp</b>
            <p>[WhatsApp number to be confirmed]</p>
            <p className="text-sm text-brand-muted">Fastest for questions about your application or delivery.</p>
          </div>
          <div className="rounded-2xl border border-brand-line p-6">
            <b>Phone</b>
            <p>[Support line to be confirmed]</p>
          </div>
          <div className="rounded-2xl border border-brand-line p-6">
            <b>Visit us</b>
            <p>Any T2 shop or LOTUS Bank branch can help with sign-up.</p>
          </div>
          <Link href="/faq" className="font-extrabold text-brand-indigo">
            Read the FAQ →
          </Link>
        </div>
        <PublicForm
          action={sendHelpMessageAction}
          submitLabel="Send message"
          successTitle="Message received"
          successBody="Thanks. We reply within one working day."
          fields={[
            { name: "name", label: "Your name", autoComplete: "name" },
            { name: "phone", label: "Phone number", type: "tel", autoComplete: "tel" },
            { name: "topic", label: "Topic", type: "select", options: TOPICS },
            { name: "message", label: "Message", type: "textarea" },
          ]}
        />
      </section>
    </main>
  );
}
