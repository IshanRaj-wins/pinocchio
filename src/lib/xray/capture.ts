// Browser only: turns the chosen photo into (1) frames for jsQR and (2) a JPEG for the reader.
import { QR_SIZES, type Frame } from "./qr";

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

/** Frames at 1600 / 1200 / 2000 px (sizes larger than the photo collapse into one full-size frame). */
export function* qrFrames(photo: Photo): Generator<Frame> {
  const seen = new Set<number>();
  for (const size of QR_SIZES) {
    const { canvas, scale } = drawScaled(photo, size);
    if (seen.has(canvas.width)) continue;
    seen.add(canvas.width);
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    yield {
      data: img.data,
      width: img.width,
      height: img.height,
      longSide: Math.max(img.width, img.height),
      scale,
    };
  }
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
