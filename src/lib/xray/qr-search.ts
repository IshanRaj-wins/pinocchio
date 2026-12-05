// Second chance for photos jsQR cannot read whole. A seal QR is dense (about 89 modules), and moire,
// grain or a busy page defeats a whole-frame read. Cutting out the busiest squares, shrinking each with
// area averaging and blurring it lightly reads photos that fail otherwise. Pure pixel maths (no canvas),
// so the browser and the tests run the same code.
import jsQR from "jsqr";
import { findQr, type Frame, type Pt, type QrHit } from "./qr";

/** A box in ORIGINAL-photo pixels. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Grey {
  data: Float32Array;
  width: number;
  height: number;
}

/** A square in frame pixels. */
interface Square {
  x: number;
  y: number;
  side: number;
}

/** Window sides as a share of the photo's short side: a whole-page photo has the QR at about 0.23. */
const WINDOW_SHARES = [0.3, 0.38, 0.48];
const WINDOWS_PER_SHARE = 3;
/** Windows around a known QR box, as a multiple of its size. */
const HINT_MARGINS = [1.3, 1.5, 1.75, 1.15];
/** Output sides tried per window: about 5 to 8 px per module once the QR fills most of it. */
const OUTPUT_SIDES = [600, 750, 900];
/** Box-blur passes, ascending (each builds on the last). */
const BLURS = [0, 1, 2];

function toGrey(f: Frame): Grey {
  const data = new Float32Array(f.width * f.height);
  for (let i = 0; i < data.length; i++) {
    const k = i * 4;
    data[i] = 0.299 * f.data[k] + 0.587 * f.data[k + 1] + 0.114 * f.data[k + 2];
  }
  return { data, width: f.width, height: f.height };
}

/** Shrinks (or copies) a square to out x out, each output pixel the mean of the area it covers. */
function areaResize(g: Grey, s: Square, out: number): Float32Array {
  const step = s.side / out;
  const rows = new Float32Array(out * s.side);
  for (let y = 0; y < s.side; y++) {
    const line = (s.y + y) * g.width + s.x;
    for (let i = 0; i < out; i++) {
      const a = i * step;
      const b = a + step;
      let sum = 0;
      for (let x = Math.floor(a); x < b && x < s.side; x++) {
        sum += g.data[line + x] * (Math.min(b, x + 1) - Math.max(a, x));
      }
      rows[y * out + i] = sum / step;
    }
  }
  const result = new Float32Array(out * out);
  for (let j = 0; j < out; j++) {
    const a = j * step;
    const b = a + step;
    for (let y = Math.floor(a); y < b && y < s.side; y++) {
      const weight = (Math.min(b, y + 1) - Math.max(a, y)) / step;
      for (let i = 0; i < out; i++) {
        result[j * out + i] += rows[y * out + i] * weight;
      }
    }
  }
  return result;
}

/** One 3x3 box blur: two three-pixel passes. */
function blur(g: Float32Array, n: number): Float32Array {
  const pass = (src: Float32Array, stride: number, across: boolean) => {
    const dst = new Float32Array(src.length);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const at = y * n + x;
        const pos = across ? x : y;
        const before = pos > 0 ? src[at - stride] : src[at];
        const after = pos < n - 1 ? src[at + stride] : src[at];
        dst[at] = (before + src[at] + after) / 3;
      }
    }
    return dst;
  };
  return pass(pass(g, 1, true), n, false);
}

function decode(grey: Float32Array, n: number) {
  const rgba = new Uint8ClampedArray(n * n * 4);
  for (let i = 0; i < grey.length; i++) {
    rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = grey[i];
    rgba[i * 4 + 3] = 255;
  }
  const code = jsQR(rgba, n, n, { inversionAttempts: "dontInvert" });
  return code && code.data ? code : null;
}

/** The squares of one size with the most hard edges: a QR has far more than text or blank paper. */
function busySquares(g: Grey, share: number): Square[] {
  const short = Math.min(g.width, g.height);
  const side = Math.round(short * share);
  const scale = 300 / short;
  const w = Math.floor(g.width * scale);
  const h = Math.floor(g.height * scale);
  const small = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      small[y * w + x] =
        g.data[Math.floor(y / scale) * g.width + Math.floor(x / scale)];
    }
  }
  // Running totals of hard edges, so every window is scored in constant time.
  const sums = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = small[y * w + x];
      let edges = 0;
      if (x + 1 < w && Math.abs(v - small[y * w + x + 1]) > 40) edges++;
      if (y + 1 < h && Math.abs(v - small[(y + 1) * w + x]) > 40) edges++;
      sums[(y + 1) * (w + 1) + x + 1] =
        edges +
        sums[y * (w + 1) + x + 1] +
        sums[(y + 1) * (w + 1) + x] -
        sums[y * (w + 1) + x];
    }
  }
  const win = Math.min(w, h, Math.round(side * scale));
  const hop = Math.max(1, Math.round(win / 5));
  const scored: { x: number; y: number; score: number }[] = [];
  for (let y = 0; y + win <= h; y += hop) {
    for (let x = 0; x + win <= w; x += hop) {
      const score =
        sums[(y + win) * (w + 1) + x + win] -
        sums[y * (w + 1) + x + win] -
        sums[(y + win) * (w + 1) + x] +
        sums[y * (w + 1) + x];
      if (score > 0) scored.push({ x, y, score });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  const picked: Square[] = [];
  for (const c of scored) {
    const square = clamp(g, c.x / scale, c.y / scale, side);
    const apart = picked.every(
      (p) =>
        Math.abs(p.x - square.x) > side / 4 ||
        Math.abs(p.y - square.y) > side / 4,
    );
    if (apart) picked.push(square);
    if (picked.length === WINDOWS_PER_SHARE) break;
  }
  return picked;
}

function clamp(g: Grey, x: number, y: number, side: number): Square {
  const s = Math.min(Math.round(side), g.width, g.height);
  const at = (v: number, max: number) =>
    Math.max(0, Math.min(Math.round(v), max - s));
  return { x: at(x, g.width), y: at(y, g.height), side: s };
}

/** Squares to try, best first: around the hint if there is one, otherwise the busiest of each size. */
function candidates(g: Grey, scale: number, hint?: Box): Square[] {
  if (hint) {
    const size = Math.max(hint.width, hint.height) * scale;
    const cx = (hint.x + hint.width / 2) * scale;
    const cy = (hint.y + hint.height / 2) * scale;
    return HINT_MARGINS.map((m) =>
      clamp(g, cx - (size * m) / 2, cy - (size * m) / 2, size * m),
    );
  }
  const perShare = WINDOW_SHARES.map((share) => busySquares(g, share));
  const out: Square[] = [];
  for (let rank = 0; rank < WINDOWS_PER_SHARE; rank++) {
    for (const list of perShare) if (list[rank]) out.push(list[rank]);
  }
  return out;
}

/** Lets the page repaint between attempts. */
const breathe = () => new Promise<void>((done) => setTimeout(done, 0));

/**
 * Reads a QR from enhanced crops of a high-resolution frame. `hint` (original-photo pixels) limits the
 * search to that area. Corners come back in original-photo pixels, in the code's own orientation.
 */
export async function findQrInCrops(
  f: Frame,
  hint?: Box,
): Promise<QrHit | null> {
  const g = toGrey(f);
  for (const s of candidates(g, f.scale, hint)) {
    const sizes = [...new Set(OUTPUT_SIDES.map((n) => Math.min(n, s.side)))];
    for (const n of sizes) {
      let pixels = areaResize(g, s, n);
      let passes = 0;
      for (const wanted of BLURS) {
        for (; passes < wanted; passes++) pixels = blur(pixels, n);
        await breathe();
        const code = decode(pixels, n);
        if (!code) continue;
        const back = (p: Pt): Pt => ({
          x: (s.x + (p.x * s.side) / n) / f.scale,
          y: (s.y + (p.y * s.side) / n) / f.scale,
        });
        const l = code.location;
        return {
          text: code.data,
          foundAt: f.longSide,
          corners: {
            topLeft: back(l.topLeftCorner),
            topRight: back(l.topRightCorner),
            bottomRight: back(l.bottomRightCorner),
            bottomLeft: back(l.bottomLeftCorner),
          },
        };
      }
    }
  }
  return null;
}

export interface SearchDeps {
  /** The phone's own QR reader (BarcodeDetector), where the browser has one. */
  native(): Promise<QrHit | null>;
  /** Whole-photo frames for a plain read. */
  frames(): Iterable<Frame>;
  /** One high-resolution frame to cut crops from. */
  detail(): Frame;
}

function boundsOf(hit: QrHit): Box {
  const pts = Object.values(hit.corners) as Pt[];
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/**
 * Phone's reader first, then jsQR on the whole photo, then jsQR on enhanced crops. When the phone's
 * reader hits, jsQR is still run (around the phone's box, then everywhere) to get the corners: the
 * overlay and the blur check rely on jsQR's corners following the code's own orientation, and the
 * phone's own corners were seen far off the printed QR. If jsQR cannot re-read it, the phone's hit is
 * returned marked `approx`: its text is good for the seal check, its corners are not used.
 */
export async function findQrAnywhere(deps: SearchDeps): Promise<QrHit | null> {
  const seen = await deps.native().catch(() => null);
  if (!seen) {
    return findQr(deps.frames()) ?? (await findQrInCrops(deps.detail()));
  }
  const detail = deps.detail();
  const exact =
    (await findQrInCrops(detail, boundsOf(seen))) ??
    findQr(deps.frames()) ??
    (await findQrInCrops(detail));
  return exact && exact.text === seen.text ? exact : { ...seen, approx: true };
}
