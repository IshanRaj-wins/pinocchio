"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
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

type P = { x: number; y: number };
export type ViewRect = { x: number; y: number; w: number; h: number };

export type ScanQuad = {
  /** Four corners in the photo's own pixels, clockwise from top-left (from the X-Ray homography). */
  quad: [P, P, P, P];
  status: FieldStatus;
  /** For a mismatch: the sealed value, shown on a tag joined to the box by the "nose" line. */
  sealed?: string;
};

const STROKE: Record<FieldStatus, string> = {
  match: "var(--color-verified)",
  mismatch: "var(--color-seal)",
  unreadable: "var(--color-caution)",
  pending: "var(--color-ink-3)",
};
// Never colour alone: solid thin = match, dashed = can't read, dotted = pending, thick + filled + tag = changed.
const DASH: Record<FieldStatus, string | undefined> = {
  match: undefined,
  mismatch: undefined,
  unreadable: "7 4",
  pending: "2 3",
};

/**
 * UVScan on a real photo: boxes are polygons in the photo's pixel space (so a tilted photo gets
 * tilted boxes), drawn in an SVG laid exactly over the <img>. `view` crops/zooms to a region of the
 * photo (e.g. the fields and the QR). A mismatch gets a red box, a tag with the sealed value
 * floating above it (HTML, so the text keeps its size) and a red "nose" line between them.
 */
export function UVScanPhoto({
  src,
  alt,
  width,
  height,
  quads,
  view,
  durationMs = 1600,
  runKey = 0,
  className = "",
}: {
  src: string;
  alt: string;
  /** The photo's pixel size (after EXIF rotation): the space the quads are in. */
  width: number;
  height: number;
  quads: ScanQuad[];
  /** The part of the photo to show, in photo px. Default: all of it. */
  view?: ViewRect;
  durationMs?: number;
  runKey?: number | string;
  className?: string;
}) {
  // If the <img> decodes with a different shape than the bitmap the QR was found in (an EXIF
  // disagreement), the boxes would land in the wrong place: show the photo alone instead.
  const [aspectOk, setAspectOk] = useState(true);
  const v = view ?? { x: 0, y: 0, w: width, h: height };
  const px = (x: number) => `${((x - v.x) / v.w) * 100}%`;
  const py = (y: number) => `${((y - v.y) / v.h) * 100}%`;
  const reveal = (y: number, extra = 0): CSSProperties => ({
    animation: `uv-reveal 240ms var(--ease-out) both`,
    animationDelay: `${Math.round(Math.max(0, Math.min(1, (y - v.y) / v.h)) * durationMs) + extra}ms`,
  });

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ aspectRatio: `${v.w} / ${v.h}` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a local blob: URL, not a remote image */}
      <img
        src={src}
        alt={alt}
        className="absolute block h-auto max-w-none"
        style={{
          width: `${(width / v.w) * 100}%`,
          left: `${(-v.x / v.w) * 100}%`,
          top: `${(-v.y / v.h) * 100}%`,
        }}
        onLoad={(e) => {
          const im = e.currentTarget;
          const a = im.naturalWidth / im.naturalHeight;
          setAspectOk(Math.abs(a / (width / height) - 1) < 0.02);
        }}
      />
      {aspectOk && (
        <div key={runKey} className="pointer-events-none absolute inset-0">
          <svg
            viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`}
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden
          >
            {quads.map((q, i) => {
              const top = Math.min(...q.quad.map((p) => p.y));
              const bad = q.status === "mismatch";
              return (
                <g key={i}>
                  <polygon
                    points={q.quad.map((p) => `${p.x},${p.y}`).join(" ")}
                    fill={bad ? "var(--color-seal)" : "none"}
                    fillOpacity={bad ? 0.12 : 0}
                    stroke={STROKE[q.status]}
                    strokeWidth={bad ? 3 : 1.75}
                    strokeDasharray={DASH[q.status]}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    style={reveal(top)}
                  />
                  {bad && q.sealed && (
                    <line
                      {...nose(q.quad)}
                      stroke="var(--color-seal)"
                      strokeWidth={2}
                      vectorEffect="non-scaling-stroke"
                      style={reveal(top, 260)}
                    />
                  )}
                </g>
              );
            })}
          </svg>

          {quads.map((q, i) => {
            if (q.status !== "mismatch" || !q.sealed) return null;
            const top = Math.min(...q.quad.map((p) => p.y));
            const n = nose(q.quad);
            return (
              <span
                key={i}
                className="absolute -translate-x-1/2 -translate-y-full border-2 border-seal bg-paper-3 px-1.5 py-0.5 font-mono text-xs leading-4 font-semibold whitespace-nowrap text-seal shadow-sm"
                style={{ left: px(n.x2), top: py(n.y2), ...reveal(top, 360) }}
                translate="no"
              >
                sealed {q.sealed}
              </span>
            );
          })}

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
        </div>
      )}
    </div>
  );
}

/**
 * The nose line: from a point 75% along the box's top edge up to a tag ~1.3 box heights above.
 * Values are printed left-aligned, so the right part of the row above is usually blank paper.
 */
function nose(q: [P, P, P, P]) {
  const t = 0.75;
  const x1 = q[0].x + (q[1].x - q[0].x) * t;
  const y1 = q[0].y + (q[1].y - q[0].y) * t;
  // "up" on the paper, which is not always up on the photo (a tilted or rotated shot)
  const ux = q[0].x - q[3].x;
  const uy = q[0].y - q[3].y;
  const k = 1.3;
  return { x1, y1, x2: x1 + ux * k, y2: y1 + uy * k };
}
