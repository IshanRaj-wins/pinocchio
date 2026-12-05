"use client";

import { Check, Copy } from "lucide-react";
import { useCopy } from "@/components/ui/useCopy";

/** Split a hex string into groups of 4 (lowercase), so people can compare it aloud. */
export function hashGroups(hex: string): string[] {
  return hex.toLowerCase().match(/.{1,4}/g) ?? [];
}

/**
 * A hash, seal ID or key ID in mono groups of 4, with a copy button.
 * `compact` keeps the first 3 and last 2 groups (the full value stays in the title and the copy).
 */
export function HashChip({
  hex,
  label,
  compact = false,
  className = "",
}: {
  hex: string;
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  const { copied, failed, copy } = useCopy();
  const groups = hashGroups(hex);
  const shown =
    compact && groups.length > 6
      ? [...groups.slice(0, 3), "…", ...groups.slice(-2)]
      : groups;

  return (
    <div className={`flex items-start gap-2 ${className}`}>
      <div className="min-w-0 flex-1">
        {label && <p className="form-label">{label}</p>}
        <p
          className={`font-mono text-sm leading-6 text-ink select-all ${compact ? "" : "max-w-[20ch]"}`}
          translate="no"
          title={hex.toLowerCase()}
        >
          {shown.map((g, i) => (
            <span key={i} className="mr-[0.6ch] inline-block">
              {g}
            </span>
          ))}
        </p>
        {failed && (
          <p role="status" className="text-xs text-ink-3">
            Copy blocked. Select the text instead.
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => copy(hex.toLowerCase())}
        aria-label={label ? `Copy ${label}` : "Copy"}
        className="inline-flex h-10 shrink-0 items-center gap-1.5 border border-rule px-2.5 text-xs font-medium text-ink-2 transition-colors duration-200 ease-out hover:border-ink hover:text-ink"
      >
        {copied ? (
          <Check aria-hidden size={14} strokeWidth={2} />
        ) : (
          <Copy aria-hidden size={14} strokeWidth={1.75} />
        )}
        <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      </button>
    </div>
  );
}
