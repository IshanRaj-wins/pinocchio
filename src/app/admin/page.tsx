import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SiteHeader } from "@/components/brand";
import { RegisterView } from "@/app/register/RegisterView";

export const metadata: Metadata = {
  title: "Admin · Pinocchio",
  robots: { index: false, follow: false },
};

const TOOLS = [
  {
    href: "/college",
    title: "College portal",
    body: "Enter a class's marks and issue every certificate in one go.",
  },
  {
    href: "/issue",
    title: "Issue one certificate",
    body: "Sign a single statement of grades by hand.",
  },
  {
    href: "/register",
    title: "Public register",
    body: "The page anyone can open: every certificate number, chained.",
  },
  {
    href: "/xray",
    title: "X-Ray",
    body: "Photograph a paper certificate and find the changed field.",
  },
  {
    href: "/mail",
    title: "Mail Seal",
    body: "Check that an emailed offer letter was not changed.",
  },
  {
    href: "/demo",
    title: "Demo script",
    body: "The nine-step presenter walk-through.",
  },
];

export default function AdminPage() {
  return (
    <main className="paper-grain flex flex-1 flex-col overflow-x-clip pb-16">
      <SiteHeader section="Admin" />
      <div className="mx-auto mt-8 flex w-full max-w-5xl flex-col gap-6 px-5 sm:px-8">
        <header className="flex max-w-2xl flex-col gap-2">
          <p className="font-cond text-xs font-semibold tracking-[0.12em] text-ink-2 uppercase">
            Form A-1 · Admin
          </p>
          <h1 className="font-display text-4xl leading-tight">
            The issuer&rsquo;s desk
          </h1>
          <p className="text-ink-2">
            Issue, list and revoke from here. Signing and revoking each ask for
            the console passcode, and the server checks it; the register below
            is public by design.
          </p>
        </header>
        <ul className="grid border border-ink bg-paper-3 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((t) => (
            <li
              key={t.href}
              className="-mt-px -ml-px border-t border-l border-rule"
            >
              <Link
                href={t.href}
                className="group flex h-full flex-col gap-1.5 p-5 hover:bg-paper-2 focus-visible:outline-2 focus-visible:outline-ink"
              >
                <span className="flex items-center gap-2 font-display text-xl">
                  {t.title}
                  <ArrowUpRight
                    aria-hidden
                    size={18}
                    className="text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </span>
                <span className="text-sm text-ink-2">{t.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <RegisterView />
    </main>
  );
}
