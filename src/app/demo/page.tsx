import type { Metadata } from "next";
import { SiteHeader } from "@/components/brand";
import { Demo } from "./Demo";

export const metadata: Metadata = {
  title: "Presenter · Pinocchio",
  description: "The demo running order, for whoever is presenting.",
  robots: { index: false, follow: false },
};

export default function DemoPage() {
  return (
    <main className="paper-grain flex flex-1 flex-col overflow-x-clip pb-16">
      <SiteHeader section="Presenter" />
      <Demo />
    </main>
  );
}
