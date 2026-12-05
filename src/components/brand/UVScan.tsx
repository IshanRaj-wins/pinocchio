import type { ReactNode } from "react";
import type { FieldStatus } from "./FieldRow";

export type ScanBox = {
  /** Position in % of the scanned area (0-100), from the X-Ray homography. */
  x: number;
  y: number;
  w: number;
  h: number;
  status: FieldStatus;
  /** Short tag drawn on the box, e.g. "SGPA". */
  label?: string;
};

const BOX: Record<FieldStatus, string> = {
  match: "border-verified",
  mismatch: "border-seal border-[3px] bg-seal-wash",
  unreadable: "border-caution border-dashed",
  pending: "border-ink-3 border-dotted",
};
const TAG: Record<FieldStatus, string> = {
  match: "bg-verified",
  mismatch: "bg-seal",
  unreadable: "bg-caution",
  pending: "bg-ink-3",
};

/**
 * X-Ray sweep: a violet "UV lamp" band moves down the photo; each box appears as the band passes it.
 * Re-run by changing `runKey`. Reduced motion: no sweep, the boxes are there at once (globals.css).
 * The photo (children) decides the size; boxes are positioned in % on top of it.
 */
export function UVScan({
  children,
  boxes,
  durationMs = 1600,
  runKey = 0,
  scanning = true,
  className = "",
}: {
  children: ReactNode;
  boxes: ScanBox[];
  durationMs?: number;
  runKey?: number | string;
  /** false: no band, boxes shown straight away. */
  scanning?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {children}
      <div key={runKey} className="pointer-events-none absolute inset-0">
        {boxes.map((b, i) => (
          <div
            key={i}
            className={`absolute border-2 ${BOX[b.status]}`}
            style={{
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: `${b.w}%`,
              height: `${b.h}%`,
              animation: scanning
                ? `uv-reveal 240ms var(--ease-out) both`
                : undefined,
              animationDelay: scanning
                ? `${Math.round((Math.max(0, b.y + b.h / 2) / 100) * durationMs)}ms`
                : undefined,
            }}
          >
            {b.label && (
              <span
                className={`absolute -top-[1.15rem] left-[-2px] px-1 font-cond text-[10px] leading-4 font-semibold tracking-wide text-paper-3 uppercase ${TAG[b.status]}`}
              >
                {b.label}
              </span>
            )}
          </div>
        ))}
        {scanning && (
          <div
            aria-hidden
            className="absolute inset-x-0 h-[18%] opacity-0"
            style={{
              animation: `uv-sweep ${durationMs}ms linear both, uv-band ${durationMs}ms linear both`,
              background:
                "linear-gradient(to bottom, transparent, color-mix(in srgb, var(--color-uv) 30%, transparent) 70%, color-mix(in srgb, var(--color-uv) 70%, white 10%) 99%, transparent)",
              mixBlendMode: "multiply",
            }}
          />
        )}
      </div>
    </div>
  );
}
