import type { Metadata } from "next";
import { IssueConsole } from "./IssueConsole";

export const metadata: Metadata = {
  title: "Issue · Pinocchio",
  robots: { index: false, follow: false },
};

export default function IssuePage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-10">
      <IssueConsole />
    </main>
  );
}
