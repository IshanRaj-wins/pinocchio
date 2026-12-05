import Link from "next/link";
import { PUBLIC_DOMAIN } from "@/lib/trust";
import { Seal } from "./Seal";

/** The thin top bar on every inner page: wordmark home link, an optional section name, the one true domain. */
export function SiteHeader({ section }: { section?: string }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center gap-3 px-5 pt-5 sm:px-8">
      <Link
        href="/"
        className="flex items-center gap-3"
        aria-label="Pinocchio home"
      >
        <Seal seed="pinocchio" size={32} label="Pinocchio" />
        <span className="font-display text-xl font-semibold tracking-tight">
          Pinocchio
        </span>
      </Link>
      {section && (
        <span className="border-l border-rule-strong pl-3 font-cond text-xs font-semibold tracking-[0.08em] text-ink-2 uppercase">
          {section}
        </span>
      )}
      <span className="ml-auto hidden font-mono text-[11px] text-ink-3 sm:inline">
        Verify only at {PUBLIC_DOMAIN}
      </span>
    </header>
  );
}
