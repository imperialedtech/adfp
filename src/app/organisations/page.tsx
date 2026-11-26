import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "For organisations | ADFP" };

export default function OrganisationsPage() {
  return (
    <ComingSoon
      kicker="For organisations"
      title="Bring ADFP to your staff or members"
      intro="Organisation registration is coming soon."
    />
  );
}
