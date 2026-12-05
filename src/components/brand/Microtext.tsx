/**
 * Tiny repeating text along a rule (security-print microtext), e.g. the key fingerprint along a border.
 * Decorative: aria-hidden. Put the same information somewhere readable if it matters.
 */
export function Microtext({
  text,
  repeat = 24,
  rule = "both",
  className = "",
}: {
  text: string;
  repeat?: number;
  /** Hairlines above, below, both or none. */
  rule?: "top" | "bottom" | "both" | "none";
  className?: string;
}) {
  const borders =
    rule === "both"
      ? "border-y"
      : rule === "top"
        ? "border-t"
        : rule === "bottom"
          ? "border-b"
          : "";
  const unit = `${text.toUpperCase()} · `;
  return (
    <div
      aria-hidden
      className={`overflow-hidden whitespace-nowrap ${borders} border-rule py-[1px] font-mono text-[6px] leading-[8px] tracking-[0.12em] text-ink-3 select-none ${className}`}
    >
      {unit.repeat(repeat)}
    </div>
  );
}
