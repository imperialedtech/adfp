import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "ADFP Champions | ADFP" };

export default function ChampionsPage() {
  return (
    <ComingSoon
      kicker="ADFP Champions"
      title="Become a Champion"
      intro="Help your people get a device and earn a reward for every device funded. Sign-up opens soon."
    />
  );
}
