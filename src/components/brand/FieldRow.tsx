import { Check, CircleHelp, X } from "lucide-react";
import type { FieldResult } from "@/lib/seal";

export type FieldStatus = FieldResult | "pending";

const STATUS: Record<
  FieldStatus,
  { text: string; tone: string; Icon: typeof Check | null }
> = {
  match: { text: "Matches seal", tone: "text-verified", Icon: Check },
  mismatch: { text: "Changed", tone: "text-seal", Icon: X },
  unreadable: {
    text: "Can't read · retake",
    tone: "text-caution",
    Icon: CircleHelp,
  },
  pending: { text: "Reading…", tone: "text-ink-3", Icon: null },
};

/**
 * One field of a checked certificate: label · printed · sealed · status.
 * On a mismatch the printed value is struck through in seal red and the sealed value is written
 * above it, like a teacher's correction. Screen readers hear "Printed 9.20. Sealed 7.20."
 */
export function FieldRow({
  label,
  printed,
  sealed,
  status,
  className = "",
}: {
  label: string;
  /** What the photo shows (OCR). null when nothing could be read. */
  printed: string | null;
  /** What the seal says. */
  sealed: string;
  status: FieldStatus;
  className?: string;
}) {
  const s = STATUS[status];
  const Icon = s.Icon;
  const srText =
    status === "mismatch"
      ? `Printed ${printed ?? "nothing"}. Sealed ${sealed}.`
      : status === "unreadable"
        ? `Could not read the printed value. Sealed ${sealed}.`
        : status === "pending"
          ? "Reading."
          : `Printed and sealed: ${sealed}.`;

  return (
    <div
      className={`grid grid-cols-[minmax(5.5rem,0.8fr)_minmax(0,1.6fr)] items-end gap-x-4 gap-y-1 sm:grid-cols-[minmax(5.5rem,0.8fr)_minmax(0,1.6fr)_auto] border-b border-rule py-3 ${
        status === "mismatch" ? "bg-seal-wash" : ""
      } ${className}`}
    >
      <span className="form-label pb-0.5">{label}</span>

      <span className="min-w-0">
        <span className="sr-only">{srText}</span>
        <span aria-hidden className="block">
          {status === "mismatch" ? (
            <>
              <span className="block font-display text-lg leading-tight text-seal italic">
                <span className="mr-1 font-sans text-xs not-italic">‸</span>
                {sealed}
              </span>
              <span className="block text-base [overflow-wrap:anywhere] font-semibold text-ink-2 line-through decoration-seal decoration-2">
                {printed ?? "—"}
              </span>
            </>
          ) : status === "unreadable" ? (
            <span className="dots block text-base [overflow-wrap:anywhere] font-semibold text-caution">
              <span className="bg-paper-3 px-0.5">{printed ?? "?"}</span>
            </span>
          ) : status === "pending" ? (
            <span className="block h-6 w-24 animate-pulse bg-paper-2" />
          ) : (
            <span className="block text-base [overflow-wrap:anywhere] font-semibold text-ink">
              {sealed}
            </span>
          )}
        </span>
      </span>

      <span
        className={`col-start-2 inline-flex items-center gap-1 pb-0.5 font-cond sm:col-start-auto text-xs font-semibold tracking-wide uppercase ${s.tone}`}
      >
        {Icon && <Icon aria-hidden size={14} strokeWidth={2.25} />}
        <span aria-hidden>{s.text}</span>
      </span>
    </div>
  );
}
