import jsQR from "jsqr";

/** A point in the pixel space of the ORIGINAL photo (after EXIF rotation). */
export interface Pt {
  x: number;
  y: number;
}

/** The QR's four symbol corners: what the homography (P4) maps onto templates.ts `qr` mm. */
export interface QrCorners {
  topLeft: Pt;
  topRight: Pt;
  bottomRight: Pt;
  bottomLeft: Pt;
}

export interface QrHit {
  text: string;
  corners: QrCorners;
  /** Long side (px) of the frame the QR was found in. */
  foundAt: number;
}

/** RGBA pixels of the photo scaled so its long side is `longSide`; `scale` = frame px / original px. */
export interface Frame {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  longSide: number;
  scale: number;
}

/** Long sides tried in order: 1600 suits most phone photos; 2400 a small or far QR (a rendered mc-v1 page
 *  failed at ~1120 px in 2 of 3 cases, P11 notes); 1200 last, for a big blurry QR. */
export const QR_SIZES = [1600, 2400, 1200] as const;

/**
 * Looks for a QR in each frame in turn (both normal and inverted) and returns the first hit, with its
 * corners scaled back to original-photo pixels. Frames are produced lazily, so a hit at 1600 px
 * never pays for the other sizes.
 */
export function findQr(frames: Iterable<Frame>): QrHit | null {
  for (const f of frames) {
    const code = jsQR(f.data, f.width, f.height, {
      inversionAttempts: "attemptBoth",
    });
    if (!code || !code.data) continue;
    const back = (p: Pt): Pt => ({ x: p.x / f.scale, y: p.y / f.scale });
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
  return null;
}
