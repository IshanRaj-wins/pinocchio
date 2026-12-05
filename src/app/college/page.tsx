import type { Metadata } from "next";
import { SiteHeader } from "@/components/brand";
import { CollegeConsole } from "./CollegeConsole";

export const metadata: Metadata = {
  title: "College portal · Pinocchio",
  robots: { index: false, follow: false },
};

export default function CollegePage() {
  return (
    <main className="paper-grain flex flex-1 flex-col pb-16">
      <SiteHeader section="College" />
      <div className="mx-auto mt-8 w-full max-w-6xl px-5 sm:px-8">
        <CollegeConsole />
      </div>
    </main>
  );
}
