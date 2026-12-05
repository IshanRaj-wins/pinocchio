import type { Metadata } from "next";
import { SiteHeader } from "@/components/brand";
import { QuickCheck } from "./QuickCheck";

export const metadata: Metadata = {
  title: "Quick Check · Pinocchio",
  description:
    "What the issuer sealed, checked on this device. The seal never leaves your phone.",
  // The seal lives in the #fragment, but keep the page itself out of search results and referrers.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function QuickCheckPage() {
  return (
    <main className="paper-grain flex flex-1 flex-col overflow-x-clip pb-16">
      <SiteHeader section="Quick Check" />
      <QuickCheck />
    </main>
  );
}
