// "Can the text be read at all?" Measured with plain maths on the photo, not asked of the AI.
// A vision model will happily guess values for text a person couldn't read, with full confidence,
// and a wrong guess would show a genuine certificate as FORGED. So before the reader's answer counts,
// we measure how soft the edges of the printed strokes are inside the field boxes the QR gives us.
// Pure maths on an RGBA frame: unit-tested in sharpness.test.ts.
import type { Template } from "@/lib/templates";
import { fieldQuads } from "./homography";
import type { QrCorners } from "./qr";

export interface RgbaFrame {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/**
 * Printed strokes softer than this (edge width in mm of paper) are too smeared to read for sure.
 * Measured at the 1600 px reader size on 5 Dec 2026 (PROGRESS 15:15): sharp pages 0.3-0.4 mm, a real
 * phone-on-screen photo 0.40 mm. On prod Gemini still read every field right at 1.7 mm and guessed
 * wrong ones at 2.5 mm, so 1.2 mm (about three stroke widths) leaves a margin below where it breaks.
 */
export const MAX_EDGE_MM = 1.2;

/** A box with less light/dark range than this (0..255) is empty or washed out: skip it. */
const MIN_CONTRAST = 40;
/** Per-box gradient percentile: text covers only part of a box, so not the median. */
const GRAD_PERCENTILE = 0.99;

function luma(d: Uint8ClampedArray, i: number): number {
  return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
}

function percentile(sorted: number[], p: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

/**
 * Edge width, in px, of the strokes inside the rectangle: the contrast divided by the steepest
 * (99th percentile) one-pixel step. A sharp step is about 1 px; a blurred one is many.
 * Returns null when the rectangle has no text-like contrast.
 */
export function edgeWidthPx(
  frame: RgbaFrame,
  rect: { x0: number; y0: number; x1: number; y1: number },
): number | null {
  const x0 = Math.max(0, Math.floor(rect.x0));
  const y0 = Math.max(0, Math.floor(rect.y0));
  const x1 = Math.min(frame.width - 1, Math.ceil(rect.x1));
  const y1 = Math.min(frame.height - 1, Math.ceil(rect.y1));
  if (x1 - x0 < 4 || y1 - y0 < 4) return null;
  const { data, width } = frame;
  const lum: number[] = [];
  const grad: number[] = [];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * width + x) * 4;
      const l = luma(data, i);
      lum.push(l);
      grad.push(
        Math.max(
          Math.abs(l - luma(data, i + 4)),
          Math.abs(l - luma(data, i + width * 4)),
        ),
      );
    }
  }
  lum.sort((a, b) => a - b);
  grad.sort((a, b) => a - b);
  const contrast = percentile(lum, 0.99) - percentile(lum, 0.01);
  if (contrast < MIN_CONTRAST) return null;
  const steepest = percentile(grad, GRAD_PERCENTILE);
  return steepest <= 0 ? null : contrast / steepest;
}

/** Median of the numbers, or null for none. */
function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * The typical edge width, in mm of paper, of the printed values: the median over the field boxes
 * (so one odd box can't decide). The boxes and the px-per-mm scale both come from the QR's corners.
 * null = can't measure (no usable boxes); the caller must then not claim the photo is sharp or blurry.
 */
export function printedEdgeMm(
  frame: RgbaFrame,
  template: Template,
  corners: QrCorners,
): number | null {
  const quads = fieldQuads(template, corners, frame);
  if (!quads) return null;
  const c = [
    corners.topLeft,
    corners.topRight,
    corners.bottomRight,
    corners.bottomLeft,
  ];
  let side = 0;
  for (let i = 0; i < 4; i++) {
    const a = c[i];
    const b = c[(i + 1) % 4];
    side += Math.hypot(b.x - a.x, b.y - a.y) / 4;
  }
  const pxPerMm = side / template.qr.w;
  if (!(pxPerMm > 0)) return null;
  const widths = quads.flatMap(({ quad }) => {
    const xs = quad.map((p) => p.x);
    const ys = quad.map((p) => p.y);
    const w = edgeWidthPx(frame, {
      x0: Math.min(...xs),
      y0: Math.min(...ys),
      x1: Math.max(...xs),
      y1: Math.max(...ys),
    });
    return w === null ? [] : [w];
  });
  const px = median(widths);
  return px === null ? null : px / pxPerMm;
}
