import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { MC_V1 } from "@/lib/templates";
import { fieldQuads } from "./homography";
import type { Frame } from "./qr";
import { findQrInCrops } from "./qr-search";
import {
  MAX_EDGE_MM,
  edgeWidthPx,
  printedEdgeMm,
  type RgbaFrame,
} from "./sharpness";

/** White page, `px` pixels per mm, black 0.4 mm vertical strokes inside every value box. */
function page(px: number, blurRadius: number): RgbaFrame {
  const width = Math.round(MC_V1.page.w * px);
  const height = Math.round(MC_V1.page.h * px);
  const gray = new Float32Array(width * height).fill(255);
  for (const f of MC_V1.fields) {
    const y0 = Math.round(f.box.y * px);
    const y1 = Math.round((f.box.y + f.box.h) * px);
    for (let x = f.box.x; x < f.box.x + f.box.w - 2; x += 1.6) {
      const a = Math.round(x * px);
      const b = Math.max(a + 1, Math.round((x + 0.4) * px));
      for (let y = y0; y < y1; y++) for (let i = a; i < b; i++) gray[y * width + i] = 0;
    }
  }
  // Box blur (horizontal then vertical) = a deterministic stand-in for a soft photo.
  let cur = gray;
  for (let pass = 0; pass < 2 && blurRadius > 0; pass++) {
    const out = new Float32Array(cur.length);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let n = 0;
        for (let k = -blurRadius; k <= blurRadius; k++) {
          const xx = pass === 0 ? x + k : x;
          const yy = pass === 0 ? y : y + k;
          if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
          sum += cur[yy * width + xx];
          n++;
        }
        out[y * width + x] = sum / n;
      }
    cur = out;
  }
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < cur.length; i++) {
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = cur[i];
    data[i * 4 + 3] = 255;
  }
  return { data, width, height };
}

/** The QR sits where templates.ts says, scaled by px per mm (a flat, upright photo). */
function qrCorners(px: number) {
  const { x, y, w, h } = MC_V1.qr;
  return {
    topLeft: { x: x * px, y: y * px },
    topRight: { x: (x + w) * px, y: y * px },
    bottomRight: { x: (x + w) * px, y: (y + h) * px },
    bottomLeft: { x: x * px, y: (y + h) * px },
  };
}

describe("printedEdgeMm", () => {
  it("is small for a sharp page and below the gate", () => {
    const px = 4;
    const mm = printedEdgeMm(page(px, 0), MC_V1, qrCorners(px));
    expect(mm).not.toBeNull();
    expect(mm!).toBeLessThan(0.5);
    expect(mm!).toBeLessThan(MAX_EDGE_MM);
  });

  it("grows with blur and passes the gate once the strokes are smeared", () => {
    const px = 4;
    const c = qrCorners(px);
    const sharp = printedEdgeMm(page(px, 0), MC_V1, c)!;
    const soft = printedEdgeMm(page(px, 3), MC_V1, c)!;
    const smeared = printedEdgeMm(page(px, 8), MC_V1, c)!;
    expect(soft).toBeGreaterThan(sharp);
    expect(smeared).toBeGreaterThan(soft);
    expect(smeared).toBeGreaterThan(MAX_EDGE_MM);
  });

  it("measures in mm of paper, so the same sharpness gives the same answer at another resolution", () => {
    const a = printedEdgeMm(page(4, 0), MC_V1, qrCorners(4))!;
    const b = printedEdgeMm(page(8, 0), MC_V1, qrCorners(8))!;
    expect(Math.abs(a - b)).toBeLessThan(0.2);
  });

  it("returns null when the boxes can't be mapped (no claim either way)", () => {
    const px = 4;
    const c = qrCorners(px);
    const tiny = {
      topLeft: c.topLeft,
      topRight: { x: c.topLeft.x + 5, y: c.topLeft.y },
      bottomRight: { x: c.topLeft.x + 5, y: c.topLeft.y + 5 },
      bottomLeft: { x: c.topLeft.x, y: c.topLeft.y + 5 },
    };
    expect(fieldQuads(MC_V1, tiny, page(px, 0))).toBeNull();
    expect(printedEdgeMm(page(px, 0), MC_V1, tiny)).toBeNull();
  });
});

describe("edgeWidthPx", () => {
  it("returns null for an empty (all white) or washed-out rectangle", () => {
    const white: RgbaFrame = {
      data: new Uint8ClampedArray(40 * 40 * 4).fill(255),
      width: 40,
      height: 40,
    };
    expect(edgeWidthPx(white, { x0: 0, y0: 0, x1: 39, y1: 39 })).toBeNull();
    const grey = {
      ...white,
      data: new Uint8ClampedArray(40 * 40 * 4).map((_, i) =>
        i % 4 === 3 ? 255 : 230 + ((i >> 2) % 2 ? 8 : 0),
      ),
    };
    expect(edgeWidthPx(grey, { x0: 0, y0: 0, x1: 39, y1: 39 })).toBeNull();
  });
});

// A real phone photo of certificate BMSCE-2026-000003 on a laptop screen (fixture from qr-search.test.ts).
const PHOTO = fileURLToPath(
  new URL(
    "../../../tests/fixtures/photos/screen-moire-000003.jpg",
    import.meta.url,
  ),
);

async function photoFrame(long: number, sigma: number): Promise<RgbaFrame> {
  let img = sharp(PHOTO).resize({
    width: long,
    height: long,
    fit: "inside",
    withoutEnlargement: true,
  });
  if (sigma > 0) img = img.blur(sigma);
  const { data, info } = await img
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    data: new Uint8ClampedArray(data),
    width: info.width,
    height: info.height,
  };
}

describe("printedEdgeMm on a real photo", () => {
  it("passes the real photo at the reader size and fails it once the text is blurred", async () => {
    const big = await photoFrame(3000, 0);
    const hit = await findQrInCrops({
      ...big,
      longSide: 3000,
      scale: 1,
    } as Frame);
    expect(hit).not.toBeNull();
    const k = 1600 / 3000;
    const at = (p: { x: number; y: number }) => ({ x: p.x * k, y: p.y * k });
    const c = hit!.corners;
    const corners = {
      topLeft: at(c.topLeft),
      topRight: at(c.topRight),
      bottomRight: at(c.bottomRight),
      bottomLeft: at(c.bottomLeft),
    };
    // Measured 5 Dec 2026: 0.40 mm sharp, 0.90 mm at blur 2, 1.39 mm at blur 3 (gate 1.2 mm).
    const sharpMm = printedEdgeMm(await photoFrame(1600, 0), MC_V1, corners);
    const blurMm = printedEdgeMm(await photoFrame(1600, 3), MC_V1, corners);
    expect(sharpMm!).toBeLessThan(MAX_EDGE_MM);
    expect(blurMm!).toBeGreaterThan(MAX_EDGE_MM);
  }, 60_000);
});
