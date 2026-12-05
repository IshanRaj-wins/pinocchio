// "The seal is also the ruler": the QR's four corners in the photo, plus where the QR sits on the
// page in mm (templates.ts), give a homography from paper mm to photo px. Every field's value box
// is mapped through it, so boxes land on the paper even when the photo is tilted.
// Pure maths, no DOM: unit-tested in homography.test.ts. AI never draws these boxes.
import type { MmBox, Template } from "@/lib/templates";
import type { Pt, QrCorners } from "./qr";

/** Row-major 3x3, h[8] = 1. */
export type Homography = readonly number[];
export type Quad = [Pt, Pt, Pt, Pt];

/**
 * Solves H with H·src[i] ~ dst[i] for 4 point pairs (no 3 collinear), by Gaussian elimination
 * with partial pivoting on the standard 8x8 system. Returns null if the system is singular.
 */
export function solveHomography(src: Quad, dst: Quad): Homography | null {
  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: u, y: v } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++)
      if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-12) return null;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      if (f === 0) continue;
      for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k];
    }
  }
  const h = A.map((row, i) => row[8] / row[i]);
  return [...h, 1];
}

/** Maps a point through H. Returns null for a point on or behind the horizon (w <= 0). */
export function project(H: Homography, p: Pt): Pt | null {
  const w = H[6] * p.x + H[7] * p.y + H[8];
  if (!(w > 1e-9)) return null;
  return {
    x: (H[0] * p.x + H[1] * p.y + H[2]) / w,
    y: (H[3] * p.x + H[4] * p.y + H[5]) / w,
  };
}

/** Corners of an mm box, clockwise from top-left (the same order as QrCorners). */
export function boxCorners(b: MmBox, pad = 0): Quad {
  const x0 = b.x - pad;
  const y0 = b.y - pad;
  const x1 = b.x + b.w + pad;
  const y1 = b.y + b.h + pad;
  return [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ];
}

export function cornersToQuad(c: QrCorners): Quad {
  return [c.topLeft, c.topRight, c.bottomRight, c.bottomLeft];
}

const cross = (o: Pt, a: Pt, b: Pt) =>
  (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

/** True for a strictly convex quad (all turns the same way): rules out crossed and collinear corners. */
export function isConvex(q: Quad): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const z = cross(q[i], q[(i + 1) % 4], q[(i + 2) % 4]);
    if (Math.abs(z) < 1e-9) return false;
    const s = Math.sign(z);
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return true;
}

/** Shortest side of the QR in the photo below this: too small to trust as a ruler. */
export const MIN_QR_SIDE_PX = 40;
/** How far (fraction of the photo) a field box may hang outside the photo before we give up. */
const OUTSIDE_SLACK = 0.1;
/** Padding around each value box, so the box frames the text instead of touching it. */
export const BOX_PAD_MM = 1.5;

export interface FieldQuad {
  key: string;
  quad: Quad;
}

/**
 * Maps every field's value box (mm) onto the photo (px) using only the QR's corners.
 * Returns null when the projection can't be trusted: a tiny, crossed or flipped QR, or boxes that
 * land far outside the photo. The caller then shows the photo without boxes; the verdict is unaffected.
 */
export function fieldQuads(
  template: Template,
  corners: QrCorners,
  photo: { width: number; height: number },
  padMm = BOX_PAD_MM,
): FieldQuad[] | null {
  const dst = cornersToQuad(corners);
  if (!isConvex(dst)) return null;
  for (let i = 0; i < 4; i++) {
    const a = dst[i];
    const b = dst[(i + 1) % 4];
    if (Math.hypot(b.x - a.x, b.y - a.y) < MIN_QR_SIDE_PX) return null;
  }
  const H = solveHomography(boxCorners(template.qr), dst);
  if (!H) return null;

  const minX = -OUTSIDE_SLACK * photo.width;
  const maxX = (1 + OUTSIDE_SLACK) * photo.width;
  const minY = -OUTSIDE_SLACK * photo.height;
  const maxY = (1 + OUTSIDE_SLACK) * photo.height;

  const out: FieldQuad[] = [];
  for (const f of template.fields) {
    const pts = boxCorners(f.box, padMm).map((p) => project(H, p));
    if (pts.some((p) => p === null)) return null;
    const quad = pts as Quad;
    if (!isConvex(quad)) return null;
    if (quad.some((p) => p.x < minX || p.x > maxX || p.y < minY || p.y > maxY))
      return null;
    out.push({ key: f.key, quad });
  }
  return out;
}
