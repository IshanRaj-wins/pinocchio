// Browser only: turns the chosen photo into (1) frames for jsQR and (2) a JPEG for the reader.
import type { Template } from "@/lib/templates";
import { QR_SIZES, type Frame, type QrCorners, type QrHit } from "./qr";
import { findQrAnywhere } from "./qr-search";
import { rectifyFields, type GreyStrip } from "./rectify";
import { printedEdgeMm } from "./sharpness";

/** Long side of the JPEG sent to /api/ocr. Vercel caps bodies at 4.5 MB; ~1600 px JPEG is ~0.3-1 MB. */
export const OCR_LONG_SIDE = 1600;
/** contracts.ts OcrRequest.image max length. */
const MAX_B64 = 3_000_000;

export interface Photo {
  bitmap: ImageBitmap;
  width: number;
  height: number;
}

/** Decodes the file with its EXIF rotation applied, so a portrait phone photo stays upright. */
export async function loadPhoto(file: Blob): Promise<Photo> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  return { bitmap, width: bitmap.width, height: bitmap.height };
}

function drawScaled(
  photo: Photo,
  longSide: number,
): { canvas: HTMLCanvasElement; scale: number } {
  // Never upscale: it adds no detail and slows jsQR.
  const scale = Math.min(1, longSide / Math.max(photo.width, photo.height));
  const w = Math.max(1, Math.round(photo.width * scale));
  const h = Math.max(1, Math.round(photo.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas is not available in this browser.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(photo.bitmap, 0, 0, w, h);
  return { canvas, scale: w / photo.width };
}

/** Long side of the frame the crop search cuts from. */
const DETAIL_LONG_SIDE = 3000;

function frameAt(photo: Photo, longSide: number): Frame {
  const { canvas, scale } = drawScaled(photo, longSide);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return {
    data: img.data,
    width: img.width,
    height: img.height,
    longSide: Math.max(img.width, img.height),
    scale,
  };
}

/** The part of the BarcodeDetector API used here (not in TypeScript's DOM types). */
interface Detector {
  detect(
    source: ImageBitmap,
  ): Promise<{ rawValue: string; cornerPoints: { x: number; y: number }[] }[]>;
}
type DetectorClass = new (options: { formats: string[] }) => Detector;

/** The phone's own QR reader, where the browser has one (mostly Android). Runs on the device. */
async function nativeQr(photo: Photo): Promise<QrHit | null> {
  const Native = (globalThis as { BarcodeDetector?: DetectorClass })
    .BarcodeDetector;
  if (!Native) return null;
  const found = await new Native({ formats: ["qr_code"] }).detect(photo.bitmap);
  const code = found.find((c) => c.rawValue && c.cornerPoints.length === 4);
  if (!code) return null;
  const [topLeft, topRight, bottomRight, bottomLeft] = code.cornerPoints;
  return {
    text: code.rawValue,
    foundAt: Math.max(photo.width, photo.height),
    corners: { topLeft, topRight, bottomRight, bottomLeft },
  };
}

/** Finds the seal QR in a photo: the phone's reader, then jsQR whole, then jsQR on enhanced crops. */
export function findQrInPhoto(photo: Photo): Promise<QrHit | null> {
  return findQrAnywhere({
    native: () => nativeQr(photo),
    frames: () => qrFrames(photo),
    detail: () => frameAt(photo, DETAIL_LONG_SIDE),
  });
}

/** Whole-photo frames at QR_SIZES (sizes larger than the photo collapse into one full-size frame). */
export function* qrFrames(photo: Photo): Generator<Frame> {
  const seen = new Set<number>();
  for (const size of QR_SIZES) {
    const frame = frameAt(photo, size);
    if (seen.has(frame.width)) continue;
    seen.add(frame.width);
    yield frame;
  }
}

/**
 * How soft the printed strokes are, in mm of paper, measured on the same ~1600 px image the reader
 * would get (so it judges what the reader sees). null = can't measure.
 */
export function photoEdgeMm(
  photo: Photo,
  template: Template,
  corners: QrCorners,
): number | null {
  const frame = frameAt(photo, OCR_LONG_SIDE);
  const k = frame.scale;
  const at = (p: { x: number; y: number }) => ({ x: p.x * k, y: p.y * k });
  return printedEdgeMm(frame, template, {
    topLeft: at(corners.topLeft),
    topRight: at(corners.topRight),
    bottomRight: at(corners.bottomRight),
    bottomLeft: at(corners.bottomLeft),
  });
}

/**
 * One flat grey strip per field, cut from the photo with the QR as the ruler, for the on-phone
 * reader. Cut from the large (3000 px) frame so the letters keep their detail.
 */
export function photoStrips(
  photo: Photo,
  template: Template,
  corners: QrCorners,
): Record<string, GreyStrip> | null {
  const frame = frameAt(photo, DETAIL_LONG_SIDE);
  const k = frame.scale;
  const at = (p: { x: number; y: number }) => ({ x: p.x * k, y: p.y * k });
  return rectifyFields(frame, template, {
    topLeft: at(corners.topLeft),
    topRight: at(corners.topRight),
    bottomRight: at(corners.bottomRight),
    bottomLeft: at(corners.bottomLeft),
  });
}

/** JPEG base64 (no data: prefix) at ~1600 px, stepping quality down if it is still too large. */
export function ocrJpeg(photo: Photo): string {
  const { canvas } = drawScaled(photo, OCR_LONG_SIDE);
  for (const q of [0.85, 0.75, 0.6]) {
    const b64 = canvas
      .toDataURL("image/jpeg", q)
      .replace(/^data:image\/jpeg;base64,/, "");
    if (b64.length <= MAX_B64) return b64;
  }
  throw new Error("Photo is too large to send even after resizing.");
}

/** A URL for showing the photo on the result screen (revoke it when done). */
export function photoUrl(file: Blob): string {
  return URL.createObjectURL(file);
}
