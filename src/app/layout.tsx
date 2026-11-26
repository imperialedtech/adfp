import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SampleDataBanner, SiteFooter, SiteHeader } from "@/components/site-chrome";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "ADFP | Affordable Devices Financing Program",
  description:
    "Quality devices, fair monthly payments and data that works from day one, for every working Nigerian.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SampleDataBanner />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
