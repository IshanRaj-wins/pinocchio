import Link from "next/link";
import { Guilloche } from "./Guilloche";
import { Seal } from "./Seal";

/**
 * A bound volume drawn in CSS 3D: cover, spine and a page block. It rests turned to show its spine
 * and swings round to face you on hover or keyboard focus. Reduced motion: it stays still, facing you.
 * Sizes in px; depth is the thickness of the book.
 */
export function Book3D({
  href,
  title,
  kicker,
  body,
  seed,
  tone = "ink",
}: {
  href: string;
  title: string;
  kicker: string;
  body: string;
  seed: string;
  tone?: "ink" | "paper";
}) {
  const W = 200;
  const H = 280;
  const D = 34;
  const dark = tone === "ink";
  return (
    <Link
      href={href}
      aria-label={`${title}: ${body}`}
      className="group block w-fit [perspective:1200px] focus-visible:outline-none"
    >
      <div
        className="book3d relative [transform-style:preserve-3d]"
        style={{ width: W, height: H }}
      >
        {/* page block, seen from the fore-edge */}
        <div
          aria-hidden
          className="absolute top-[3px] bg-paper-3 [background-image:repeating-linear-gradient(90deg,var(--color-rule)_0_1px,transparent_1px_3px)]"
          style={{
            width: D - 4,
            height: H - 6,
            left: W - 1 - (D - 4) / 2,
            transform: `rotateY(90deg)`,
          }}
        />
        {/* back cover */}
        <div
          aria-hidden
          className={`absolute inset-0 ${dark ? "bg-ink" : "bg-paper-2"}`}
          style={{ transform: `translateZ(${-D / 2}px)` }}
        />
        {/* spine */}
        <div
          aria-hidden
          className={`absolute top-0 flex items-center justify-center overflow-hidden ${dark ? "bg-ink-2 text-paper-3" : "border border-ink bg-paper-2 text-ink"}`}
          style={{
            width: D,
            height: H,
            left: -D / 2,
            transform: "rotateY(-90deg)",
          }}
        >
          <span className="font-cond text-[11px] font-semibold tracking-[0.18em] whitespace-nowrap uppercase [writing-mode:vertical-rl]">
            {title} · Pinocchio
          </span>
        </div>
        {/* front cover */}
        <div
          className={`absolute inset-0 flex flex-col overflow-hidden p-5 shadow-[0_24px_40px_-24px_rgb(20_33_61/0.6)] ${dark ? "bg-ink text-paper-3" : "border border-ink bg-paper-3 text-ink"}`}
          style={{ transform: `translateZ(${D / 2}px)` }}
        >
          <Guilloche
            variant="rosette"
            seed={seed}
            size={220}
            intensity={dark ? 0.22 : 0.12}
            className={`pointer-events-none absolute -right-20 -bottom-20 ${dark ? "text-paper-3" : ""}`}
          />
          <span
            aria-hidden
            className="absolute inset-y-0 left-3 w-px bg-current opacity-25"
          />
          <p className="relative font-cond text-[11px] font-semibold tracking-[0.16em] uppercase opacity-75">
            {kicker}
          </p>
          <p className="relative mt-3 font-display text-[1.7rem] leading-[1.05] font-medium">
            {title}
          </p>
          <p className="relative mt-3 text-sm leading-snug opacity-80">
            {body}
          </p>
          <div
            className={`relative mt-auto w-fit rounded-full ${dark ? "bg-paper-3 p-1" : ""}`}
          >
            <Seal seed={seed} size={44} label="" />
          </div>
        </div>
      </div>
    </Link>
  );
}
