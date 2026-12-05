import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { beforeAll, describe, expect, it } from "vitest";
import { verifySeal } from "@/lib/seal";
import { PUBLIC_ORIGIN, TRUSTED_KEYS } from "@/lib/trust";
import { findQr, type Frame, type QrHit } from "./qr";
import { findQrAnywhere, findQrInCrops } from "./qr-search";

// A real phone photo of certificate BMSCE-2026-000003 shown on a laptop screen (greyscale copy).
// The phone's camera app read this QR; jsQR on the whole photo did not.
const PHOTO = fileURLToPath(
  new URL(
    "../../../tests/fixtures/photos/screen-moire-000003.jpg",
    import.meta.url,
  ),
);

async function frame(longSide: number): Promise<Frame> {
  const meta = await sharp(PHOTO).metadata();
  const { data, info } = await sharp(PHOTO)
    .resize({
      width: longSide,
      height: longSide,
      fit: "inside",
      withoutEnlargement: true,
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    data: new Uint8ClampedArray(data),
    width: info.width,
    height: info.height,
    longSide: Math.max(info.width, info.height),
    scale: info.width / meta.width!,
  };
}

function blank(w: number, h: number): Frame {
  return {
    data: new Uint8ClampedArray(w * h * 4).fill(255),
    width: w,
    height: h,
    longSide: Math.max(w, h),
    scale: 1,
  };
}

let big: Frame;
beforeAll(async () => {
  big = await frame(3000);
});

/** The seal reads, verifies against the pinned key, and the corners sit on the printed QR. */
function expectTheSeal(hit: QrHit | null) {
  expect(hit?.text.startsWith(`${PUBLIC_ORIGIN}/v#M1.`)).toBe(true);
  expect(verifySeal(hit!.text, TRUSTED_KEYS).payload?.id).toBe(
    "BMSCE-2026-000003",
  );
  // Measured on the fixture by eye: the QR's top-left symbol corner is near (1575, 1112).
  expect(Math.abs(hit!.corners.topLeft.x - 1575)).toBeLessThan(25);
  expect(Math.abs(hit!.corners.topLeft.y - 1112)).toBeLessThan(25);
  expect(hit!.corners.topRight.x).toBeGreaterThan(2050);
  expect(hit!.corners.bottomLeft.y).toBeGreaterThan(1580);
}

describe("findQrInCrops", () => {
  it("reads the seal in a photo that defeats a whole-frame read", async () => {
    expect(findQr([await frame(1600)])).toBeNull();
    expectTheSeal(await findQrInCrops(big));
  }, 60_000);

  it("reads it from a rough box around the QR", async () => {
    const hint = { x: 1560, y: 1100, width: 560, height: 560 };
    expectTheSeal(await findQrInCrops(big, hint));
  }, 60_000);

  it("gives null for a page with no QR", async () => {
    expect(await findQrInCrops(blank(600, 800))).toBeNull();
  });
});

describe("findQrAnywhere", () => {
  const native: QrHit = {
    text: "native text",
    foundAt: 800,
    corners: {
      topLeft: { x: 10, y: 10 },
      topRight: { x: 90, y: 10 },
      bottomRight: { x: 90, y: 90 },
      bottomLeft: { x: 10, y: 90 },
    },
  };

  it("keeps the phone's own reading when the crops cannot re-read it", async () => {
    const hit = await findQrAnywhere({
      native: async () => native,
      frames: () => [blank(600, 800)],
      detail: () => blank(600, 800),
    });
    expect(hit).toEqual({ ...native, approx: true });
  });

  it("takes the corners from jsQR, not from the phone's reader", async () => {
    const real = await findQrInCrops(big);
    const wrong: QrHit = { ...real!, corners: native.corners };
    const hit = await findQrAnywhere({
      native: async () => wrong,
      frames: () => [blank(600, 800)],
      detail: () => big,
    });
    expectTheSeal(hit);
    expect(hit?.approx).toBeUndefined();
  }, 60_000);

  it("carries on without the phone's reader when it fails", async () => {
    const hit = await findQrAnywhere({
      native: async () => {
        throw new Error("not supported");
      },
      frames: () => [blank(600, 800)],
      detail: () => blank(600, 800),
    });
    expect(hit).toBeNull();
  });

  it("falls through to the crop search when no reader finds it whole", async () => {
    const small = await frame(1600);
    const hit = await findQrAnywhere({
      native: async () => null,
      frames: () => [small],
      detail: () => big,
    });
    expectTheSeal(hit);
  }, 60_000);
});
