import type { Metadata } from "next";
import { SiteHeader } from "@/components/brand";
import { RegisterView } from "./RegisterView";

export const metadata: Metadata = {
  title: "Public register · Pinocchio",
  description:
    "Every issued certificate number and hash, chained. The chain is recomputed on your device.",
};

export default function RegisterPage() {
  return (
    <main className="paper-grain flex flex-1 flex-col overflow-x-clip pb-16">
      <SiteHeader section="Register" />
      <RegisterView />
    </main>
  );
}
