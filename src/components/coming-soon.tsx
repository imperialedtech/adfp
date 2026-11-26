import { ButtonLink, PageHead } from "@/components/page-parts";

/** Keeps links from the public pages alive until the real feature ships (see docs/technical-plan.md, section 9). */
export function ComingSoon({ kicker, title, intro }: { kicker: string; title: string; intro: string }) {
  return (
    <main className="flex-1">
      <PageHead kicker={kicker} title={title} intro={intro} />
      <section className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-5 py-12">
        <p className="rounded-full bg-brand-sand px-4 py-2 font-bold text-brand-ink">This part opens soon.</p>
        <ButtonLink href="/devices" variant="indigo">
          Browse devices in the meantime
        </ButtonLink>
      </section>
    </main>
  );
}
