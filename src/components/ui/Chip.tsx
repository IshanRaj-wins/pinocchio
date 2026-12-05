import type { ReactNode } from "react";

export type ChipTone =
  "neutral" | "verified" | "seal" | "caution" | "void" | "ink";

// Full class strings so Tailwind sees them. Pair a tone with an icon: never colour alone.
const tones: Record<ChipTone, string> = {
  neutral: "border-rule bg-paper-3 text-ink-2",
  ink: "border-ink bg-ink text-paper-3",
  verified: "border-verified/40 bg-verified-wash text-verified",
  seal: "border-seal/40 bg-seal-wash text-seal",
  caution: "border-caution/40 bg-caution-wash text-caution",
  void: "border-void/40 bg-void-wash text-void",
};

/** Small status label: square, hairline border, condensed caps. */
export function Chip({
  tone = "neutral",
  icon,
  children,
  className = "",
}: {
  tone?: ChipTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex min-h-7 min-w-0 items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-cond text-xs leading-tight font-semibold tracking-[0.06em] uppercase [&>svg]:shrink-0 ${tones[tone]} ${className}`}
    >
      {icon}
      {children}
    </span>
  );
}
