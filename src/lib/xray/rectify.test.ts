import { describe, expect, it } from "vitest";
import { MC_V1 } from "@/lib/templates";
import { rectifyFields, STRIP_PAD_MM, STRIP_PX_PER_MM } from "./rectify";
import type { RgbaFrame } from "./sharpness";

const PX = 6; // photo pixels per mm of paper

/** White page; the "sgpa" value box is filled black, so its strip must come out dark inside the padding. */
function page(): {
  frame: RgbaFrame;
  corners: Parameters<typeof rectifyFields>[2];
} {
  const w = Math.round(MC_V1.page.w * PX);
  const h = Math.round(MC_V1.page.h * PX);
  const black = MC_V1.fields.find((f) => f.key === "sgpa")!.box;
  const data = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = Math.round(black.y * PX); y < (black.y + black.h) * PX; y++)
    for (let x = Math.round(black.x * PX); x < (black.x + black.w) * PX; x++) {
      const i = (y * w + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 0;
    }
  const q = MC_V1.qr;
  const pt = (x: number, y: number) => ({ x: x * PX, y: y * PX });
  const corners = {
    topLeft: pt(q.x, q.y),
    topRight: pt(q.x + q.w, q.y),
    bottomRight: pt(q.x + q.w, q.y + q.h),
    bottomLeft: pt(q.x, q.y + q.h),
  };
  return { frame: { data, width: w, height: h }, corners };
}

describe("rectifyFields", () => {
  it("cuts each value box out flat, at the strip resolution, with a paper margin", () => {
    const { frame, corners } = page();
    const strips = rectifyFields(frame, MC_V1, corners)!;
    expect(Object.keys(strips)).toEqual(MC_V1.fields.map((f) => f.key));
    const f = MC_V1.fields.find((x) => x.key === "sgpa")!;
    const s = strips.sgpa;
    expect(s.width).toBe(
      Math.round((f.box.w + 2 * STRIP_PAD_MM) * STRIP_PX_PER_MM),
    );
    expect(s.data).toHaveLength(s.width * s.height);
    const at = (xmm: number, ymm: number) =>
      s.data[
        Math.round(ymm * STRIP_PX_PER_MM) * s.width +
          Math.round(xmm * STRIP_PX_PER_MM)
      ];
    // Middle of the box is black, the margin ring is paper white.
    expect(at(STRIP_PAD_MM + f.box.w / 2, STRIP_PAD_MM + f.box.h / 2)).toBeLessThan(10);
    expect(at(0.3, 0.3)).toBeGreaterThan(245);
  });

  it("follows a tilted photo: the same strip comes out when the page is rotated 30 degrees", () => {
    const { frame, corners } = page();
    const flat = rectifyFields(frame, MC_V1, corners)!.sgpa;
    // Rotate the corner coordinates AND the pixels the same way: simplest is to rotate the corners
    // about the page centre and resample the page with the inverse rotation.
    const a = (30 * Math.PI) / 180;
    const cx = frame.width / 2;
    const cy = frame.height / 2;
    const size = Math.ceil(Math.hypot(frame.width, frame.height));
    const rot = (p: { x: number; y: number }) => ({
      x: size / 2 + (p.x - cx) * Math.cos(a) - (p.y - cy) * Math.sin(a),
      y: size / 2 + (p.x - cx) * Math.sin(a) + (p.y - cy) * Math.cos(a),
    });
    const out = new Uint8ClampedArray(size * size * 4).fill(255);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        // inverse rotation back into the flat page
        const dx = x - size / 2;
        const dy = y - size / 2;
        const sx = Math.round(cx + dx * Math.cos(a) + dy * Math.sin(a));
        const sy = Math.round(cy - dx * Math.sin(a) + dy * Math.cos(a));
        if (sx < 0 || sy < 0 || sx >= frame.width || sy >= frame.height) continue;
        const v = frame.data[(sy * frame.width + sx) * 4];
        const i = (y * size + x) * 4;
        out[i] = out[i + 1] = out[i + 2] = v;
      }
    const tilted = rectifyFields(
      { data: out, width: size, height: size },
      MC_V1,
      {
        topLeft: rot(corners.topLeft),
        topRight: rot(corners.topRight),
        bottomRight: rot(corners.bottomRight),
        bottomLeft: rot(corners.bottomLeft),
      },
    )!.sgpa;
    expect(tilted.width).toBe(flat.width);
    let differing = 0;
    for (let i = 0; i < flat.data.length; i++)
      if (Math.abs(flat.data[i] - tilted.data[i]) > 80) differing++;
    // Only the box edge pixels may differ (nearest-neighbour resampling of the test page).
    expect(differing / flat.data.length).toBeLessThan(0.03);
  });

  it("returns null for a degenerate QR (all four corners the same point)", () => {
    const { frame } = page();
    const p = { x: 10, y: 10 };
    expect(
      rectifyFields(frame, MC_V1, {
        topLeft: p,
        topRight: p,
        bottomRight: p,
        bottomLeft: p,
      }),
    ).toBeNull();
  });
});
