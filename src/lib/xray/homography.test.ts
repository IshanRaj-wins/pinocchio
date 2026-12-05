import { describe, expect, it } from "vitest";
import { MC_V1 } from "@/lib/templates";
import {
  boxCorners,
  fieldQuads,
  isConvex,
  project,
  solveHomography,
  type Quad,
} from "./homography";
import type { Pt, QrCorners } from "./qr";

const close = (a: Pt, b: Pt, tol: number) => {
  expect(Math.abs(a.x - b.x)).toBeLessThanOrEqual(tol);
  expect(Math.abs(a.y - b.y)).toBeLessThanOrEqual(tol);
};

/** Reference projective map written out by hand, independent of the code under test. */
const H0 = [8.8, 2, 320, -0.96, 7.6, 480, 0.0008, 0.0011, 1];
const ref = (p: Pt): Pt => {
  const w = H0[6] * p.x + H0[7] * p.y + H0[8];
  return {
    x: (H0[0] * p.x + H0[1] * p.y + H0[2]) / w,
    y: (H0[3] * p.x + H0[4] * p.y + H0[5]) / w,
  };
};

const toCorners = (q: Quad): QrCorners => ({
  topLeft: q[0],
  topRight: q[1],
  bottomRight: q[2],
  bottomLeft: q[3],
});

describe("solveHomography / project", () => {
  it("identity: four points mapped to themselves give the identity", () => {
    const q: Quad = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    const H = solveHomography(q, q)!;
    [1, 0, 0, 0, 1, 0, 0, 0, 1].forEach((v, i) =>
      expect(H[i]).toBeCloseTo(v, 9),
    );
  });

  it("scale x2 plus shift (10, 20): (0.5, 0.25) -> (11, 20.5)", () => {
    const H = solveHomography(
      [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ],
      [
        { x: 10, y: 20 },
        { x: 12, y: 20 },
        { x: 12, y: 22 },
        { x: 10, y: 22 },
      ],
    )!;
    close(project(H, { x: 0.5, y: 0.25 })!, { x: 11, y: 20.5 }, 1e-9);
  });

  it("round trip: the QR's own mm corners come back as the photo corners", () => {
    const src = boxCorners(MC_V1.qr);
    const dst: Quad = [
      { x: 874.66, y: 500.66 },
      { x: 1056.35, y: 500.65 },
      { x: 1056.65, y: 682.65 },
      { x: 874.65, y: 682.35 },
    ];
    const H = solveHomography(src, dst)!;
    src.forEach((p, i) => close(project(H, p)!, dst[i], 1e-6));
  });

  it("a known perspective is recovered from the 4 QR corners alone, out to every field box", () => {
    const dst = boxCorners(MC_V1.qr).map(ref) as Quad;
    const H = solveHomography(boxCorners(MC_V1.qr), dst)!;
    for (const f of MC_V1.fields)
      for (const p of boxCorners(f.box)) close(project(H, p)!, ref(p), 1e-6);
    // page corners too: the farthest extrapolation on the sheet
    for (const p of boxCorners({ x: 0, y: 0, w: 210, h: 297 }))
      close(project(H, p)!, ref(p), 1e-6);
  });

  it("returns null for three collinear points", () => {
    const sq: Quad = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    const bad: Quad = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: 1 },
    ];
    expect(solveHomography(bad, sq)).toBeNull();
  });

  it("project gives null behind the horizon", () => {
    expect(project([1, 0, 0, 0, 1, 0, 0, 1, 0], { x: 0, y: -1 })).toBeNull();
  });
});

describe("isConvex", () => {
  it("accepts a square, rejects a crossed (bow-tie) quad and a collinear one", () => {
    expect(
      isConvex([
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ]),
    ).toBe(true);
    expect(
      isConvex([
        { x: 0, y: 0 },
        { x: 1, y: 1 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ]),
    ).toBe(false);
    expect(
      isConvex([
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 2, y: 0 },
        { x: 0, y: 1 },
      ]),
    ).toBe(false);
  });
});

describe("fieldQuads", () => {
  // Measured on .playwright-mcp/cert-genuine.png (1425x1241, a screenshot of /c at 96 dpi):
  // jsQR corners below; the A4 sheet's edges in the image sit at x 322 / 1117 and y 92 / 1216, and
  // the printed "9.90" (SGPA) is centred near (585, 694).
  const real: QrCorners = {
    topLeft: { x: 874.66, y: 500.66 },
    topRight: { x: 1056.35, y: 500.65 },
    bottomRight: { x: 1056.65, y: 682.65 },
    bottomLeft: { x: 874.65, y: 682.35 },
  };
  const photo = { width: 1425, height: 1241 };

  it("maps every field of a real render, with the SGPA box around the printed SGPA", () => {
    const q = fieldQuads(MC_V1, real, photo)!;
    expect(q.map((f) => f.key)).toEqual(MC_V1.fields.map((f) => f.key));
    const sgpa = q.find((f) => f.key === "sgpa")!.quad;
    expect(sgpa[0].x).toBeLessThan(585);
    expect(sgpa[1].x).toBeGreaterThan(585);
    expect(sgpa[0].y).toBeLessThan(694);
    expect(sgpa[3].y).toBeGreaterThan(694);
  });

  // jsQR ESTIMATES the bottom-right corner (from the alignment pattern); its 0.3 px of noise here
  // becomes ~6 px at the sheet's far corners, 3+ QR-widths away. Fields sit closer (<= 1.5 QR-widths)
  // and move <= 1.6 px, well inside BOX_PAD_MM (1.5 mm = 5.7 px at this scale).
  it("the same ruler finds the sheet's corners within 8 px (2 mm)", () => {
    const H = solveHomography(boxCorners(MC_V1.qr), [
      real.topLeft,
      real.topRight,
      real.bottomRight,
      real.bottomLeft,
    ])!;
    const page = boxCorners({ x: 0, y: 0, w: 210, h: 297 }).map((p) =>
      project(H, p)!,
    );
    close(page[0], { x: 322, y: 92 }, 8);
    close(page[1], { x: 1117, y: 92 }, 8);
    close(page[2], { x: 1117, y: 1216 }, 8);
    close(page[3], { x: 322, y: 1216 }, 8);
  });

  it("works on a tilted, perspective photo (boxes follow the known map)", () => {
    const corners = toCorners(boxCorners(MC_V1.qr).map(ref) as Quad);
    const q = fieldQuads(MC_V1, corners, { width: 2000, height: 2000 }, 0)!;
    MC_V1.fields.forEach((f, i) =>
      boxCorners(f.box).forEach((p, j) => close(q[i].quad[j], ref(p), 1e-6)),
    );
  });

  it("refuses a QR smaller than 40 px", () => {
    const s = 30;
    const tiny = toCorners([
      { x: 500, y: 500 },
      { x: 500 + s, y: 500 },
      { x: 500 + s, y: 500 + s },
      { x: 500, y: 500 + s },
    ]);
    expect(fieldQuads(MC_V1, tiny, photo)).toBeNull();
  });

  it("refuses crossed corners", () => {
    const crossed: QrCorners = {
      ...real,
      topRight: real.bottomRight,
      bottomRight: real.topRight,
    };
    expect(fieldQuads(MC_V1, crossed, photo)).toBeNull();
  });

  it("refuses when the field boxes would land far outside the photo", () => {
    // QR at the left edge of a photo that is only the QR: the fields (left of the QR) fall off-image.
    const corners = toCorners([
      { x: 10, y: 10 },
      { x: 190, y: 10 },
      { x: 190, y: 190 },
      { x: 10, y: 190 },
    ]);
    expect(fieldQuads(MC_V1, corners, { width: 200, height: 200 })).toBeNull();
  });
});
