import type { ComponentProps, ReactNode } from "react";

/**
 * A sheet of paper: warm white, faint grain, hairline border, square corners.
 * `form` puts a form number in the top corner ("Form P-1 · §2"). Set grain={false} behind
 * anything OCR must read (certificate values).
 */
export function PaperCard({
  form,
  grain = true,
  children,
  className = "",
  ...rest
}: {
  form?: ReactNode;
  grain?: boolean;
  children: ReactNode;
} & ComponentProps<"section">) {
  return (
    <section
      className={`relative rounded-[2px] border border-rule bg-paper-3 ${grain ? "paper-grain" : ""} ${className}`}
      {...rest}
    >
      {form && (
        <p className="absolute top-2 right-3 font-mono text-[10px] tracking-[0.14em] text-ink-3 uppercase">
          {form}
        </p>
      )}
      {children}
    </section>
  );
}
