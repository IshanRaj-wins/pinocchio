import type { Metadata } from "next";
import { SiteHeader } from "@/components/brand";
import { MailSeal } from "./MailSeal";

export const metadata: Metadata = {
  title: "Mail Seal · Pinocchio",
  description:
    "Check which domain's mail server signed an email, and whether the email or its attachment changed since.",
};

export default function MailPage() {
  return (
    <main className="paper-grain flex flex-1 flex-col overflow-x-clip pb-16">
      <SiteHeader section="Mail Seal" />
      <MailSeal />
    </main>
  );
}
