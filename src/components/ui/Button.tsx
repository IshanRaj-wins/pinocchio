import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "quiet";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2.5 font-medium tracking-[0.01em] transition-[transform,background-color,border-color,color] duration-200 ease-out active:translate-y-px disabled:pointer-events-none aria-disabled:pointer-events-none";
// Full class strings so Tailwind sees them. Square corners (DESIGN.md): 2 px at most.
const variants: Record<Variant, string> = {
  primary: "rounded-[2px] bg-ink px-5 text-paper-3 hover:bg-ink-2",
  secondary:
    "rounded-[2px] border border-ink bg-paper-3 px-5 text-ink hover:bg-paper-2",
  quiet:
    "px-1 text-ink underline decoration-1 underline-offset-4 hover:decoration-2",
};

type Common = {
  variant?: Variant;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** Primary (solid ink), secondary (ink outline) or quiet (text link). Use ButtonLink for navigation.
 *  `busy` disables it (no double taps) but keeps full colour with a spinner, so it reads "working". */
export function Button({
  variant = "primary",
  icon,
  children,
  className = "",
  busy,
  disabled,
  ...rest
}: Common & { busy?: boolean } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={`${base} ${variants[variant]} ${disabled && !busy ? "opacity-45" : ""} ${className}`}
      {...rest}
      aria-busy={busy || undefined}
      disabled={busy || disabled}
    >
      {busy ? (
        <LoaderCircle
          aria-hidden
          size={18}
          strokeWidth={2}
          className="animate-spin"
        />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  icon,
  children,
  className = "",
  ...rest
}: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
