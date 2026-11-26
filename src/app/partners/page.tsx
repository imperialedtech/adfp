import type { Metadata } from "next";
import { Band, PageHead, PartnerCards } from "@/components/page-parts";

export const metadata: Metadata = { title: "The partners | ADFP" };

export default function PartnersPage() {
  return (
    <main className="flex-1">
      <PageHead
        kicker="The partners"
        title="Three partners, one device offer"
        intro="ADFP is delivered under a signed tripartite agreement between Imperial EdTech, LOTUS Bank and T2 Mobile."
      />
      <Band>
        <PartnerCards />
      </Band>
    </main>
  );
}
