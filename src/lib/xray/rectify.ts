// Cuts one printed value out of the photo as a flat, upright, grey strip, using the same ruler as the
// overlay: the QR's four corners give a homography from paper mm to photo px (homography.ts).
// Pure maths on an RGBA frame, no DOM: unit-tested in rectify.test.ts. The offline reader (tesseract)
// reads these strips one field at a time, so a tilted or rotated photo reads as well as a flat one.
import type { MmBox, Template } from "@/lib/templates";
import {
  boxCorners,
  cornersToQuad,
  project,
  solveHomography,
} from "./homography";
import type { QrCorners } from "./qr";
import type { RgbaFrame } from "./sharpness";

export interface GreyStrip {
  /** One byte per pixel, 0 = black, 255 = white. */
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/** Strip resolution. Printed values are ~5 mm tall, so 14 px/mm gives ~70 px letters: plenty for tesseract. */
export const STRIP_PX_PER_MM = 14;

/** Paper margin kept around the value box, in mm, so strokes never touch the strip edge. */
export const STRIP_PAD_MM = 1.5;

function sample(frame: RgbaFrame, x: number, y: number): number {
  // Bilinear on luma. Outside the photo counts as white paper.
  if (x < 0 || y < 0 || x > frame.width - 1 || y > frame.height - 1) return 255;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(frame.width - 1, x0 + 1);
  const y1 = Math.min(frame.height - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const l = (px: number, py: number) => {
    const i = (py * frame.width + px) * 4;
    return (
      0.299 * frame.data[i] +
      0.587 * frame.data[i + 1] +
      0.114 * frame.data[i + 2]
    );
  };
  return (
    l(x0, y0) * (1 - fx) * (1 - fy) +
    l(x1, y0) * fx * (1 - fy) +
    l(x0, y1) * (1 - fx) * fy +
    l(x1, y1) * fx * fy
  );
}

/** Stretches the strip so the darkest 1% maps to 0 and the lightest 1% to 255 (evens out dim light). */
function stretch(data: Uint8ClampedArray): void {
  const sorted = Array.from(data).sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.01)];
  const hi =
    sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))];
  if (hi - lo < 20) return; // nearly flat: stretching would only amplify noise
  for (let i = 0; i < data.length; i++)
    data[i] = ((data[i] - lo) * 255) / (hi - lo);
}

/**
 * The value box of every field as a flat grey strip, keyed by field key. Returns null when the QR
 * can't serve as a ruler (a degenerate quad). `corners` are in the same pixel space as `frame`.
 */
export function rectifyFields(
  frame: RgbaFrame,
  template: Template,
  corners: QrCorners,
  pxPerMm = STRIP_PX_PER_MM,
): Record<string, GreyStrip> | null {
  const H = solveHomography(boxCorners(template.qr), cornersToQuad(corners));
  if (!H) return null;
  const out: Record<string, GreyStrip> = {};
  for (const f of template.fields) {
    const box: MmBox = {
      x: f.box.x - STRIP_PAD_MM,
      y: f.box.y - STRIP_PAD_MM,
      w: f.box.w + 2 * STRIP_PAD_MM,
      h: f.box.h + 2 * STRIP_PAD_MM,
    };
    const width = Math.round(box.w * pxPerMm);
    const height = Math.round(box.h * pxPerMm);
    const data = new Uint8ClampedArray(width * height);
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) {
        const p = project(H, {
          x: box.x + (i + 0.5) / pxPerMm,
          y: box.y + (j + 0.5) / pxPerMm,
        });
        data[j * width + i] = p ? sample(frame, p.x, p.y) : 255;
      }
    }
    stretch(data);
    out[f.key] = { data, width, height };
  }
  return out;
}
