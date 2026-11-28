import type { Metadata } from "next";
import { Band, PageHead, PartnerCards } from "@/components/page-parts";

export const metadata: Metadata = { title: "The partners | ADFP" };

export default function PartnersPage() {
  return (
    <main className="flex-1">
      <PageHead
        kicker="The partners"
        title="Three partners, one offer"
        intro="A partnership of Imperial EdTech, LOTUS Bank and T2 Mobile."
      />
      <Band>
        <PartnerCards />
      </Band>
    </main>
  );
}
