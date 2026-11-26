import { ButtonLink, PageHead } from "@/components/page-parts";

export default function NotFound() {
  return (
    <main className="flex-1">
      <PageHead kicker="Page not found" title="We can’t find that page" intro="The link may be old or mistyped." />
      <section className="mx-auto max-w-6xl px-5 py-10">
        <ButtonLink href="/" variant="indigo">
          Go to the home page
        </ButtonLink>
      </section>
    </main>
  );
}
