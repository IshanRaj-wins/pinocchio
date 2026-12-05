import type { Metadata } from "next";
import { SiteHeader } from "@/components/brand";
import { XRay } from "./XRay";

export const metadata: Metadata = {
  title: "X-Ray · Pinocchio",
  description:
    "One photo of a sealed certificate shows exactly which printed field was changed.",
};

export default function XRayPage() {
  return (
    <main className="paper-grain flex flex-1 flex-col overflow-x-clip pb-16">
      <SiteHeader section="X-Ray" />
      <XRay />
    </main>
  );
}
