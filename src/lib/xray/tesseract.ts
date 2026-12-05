// The offline reader: tesseract.js running on the phone, from files we host ourselves (public/ocr).
// Used when the server reader is unavailable (offline, quota, switched off). It reads one flat strip
// per field (rectify.ts), never the whole page, and it is stricter than the server reader: a value it
// is not sure of is reported as "nothing read", which compareField turns into "can't tell", never
// into a mismatch. Browser only.
import type { OcrFieldRead } from "@/lib/contracts";
import type { ReadOutcome } from "./ocr-client";
import type { GreyStrip } from "./rectify";

/** tesseract's line confidence (0..100) below this: report nothing instead of a guess. */
export const MIN_TESS_CONFIDENCE = 80;

interface TessWorker {
  recognize(
    image: HTMLCanvasElement,
  ): Promise<{ data: { text: string; confidence: number } }>;
  setParameters(p: Record<string, string>): Promise<unknown>;
}

let workerPromise: Promise<TessWorker> | null = null;

/** Starts (or reuses) the worker. Fetching its files here is what makes the next run work offline. */
export function warmTesseract(): Promise<TessWorker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker, PSM } = await import("tesseract.js");
      const base = `${location.origin}/ocr`;
      const worker = await createWorker("eng", 1, {
        workerPath: `${base}/worker.min.js`,
        corePath: base,
        langPath: base,
        gzip: true,
      });
      // One line of text per strip. 300 dpi silences tesseract's "invalid resolution" warning.
      await worker.setParameters({
        tessedit_pageseg_mode: PSM.SINGLE_LINE,
        user_defined_dpi: "300",
      });
      return worker as unknown as TessWorker;
    })().catch((e) => {
      workerPromise = null; // let the next photo try again
      throw e;
    });
  }
  return workerPromise;
}

function toCanvas(strip: GreyStrip): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = strip.width;
  canvas.height = strip.height;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(strip.width, strip.height);
  for (let i = 0; i < strip.data.length; i++) {
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = strip.data[i];
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Reads every strip. Returns "none" if the engine can't start (files missing, no wasm). */
export async function readViaTesseract(
  strips: Record<string, GreyStrip>,
): Promise<ReadOutcome> {
  let worker: TessWorker;
  try {
    worker = await warmTesseract();
  } catch {
    return { kind: "none", reason: "error" };
  }
  const fields: Record<string, OcrFieldRead> = {};
  try {
    for (const [key, strip] of Object.entries(strips)) {
      const { data } = await worker.recognize(toCanvas(strip));
      const text = data.text.replace(/\s+/g, " ").trim();
      const sure = text !== "" && data.confidence >= MIN_TESS_CONFIDENCE;
      fields[key] = {
        value: sure ? text : null,
        confidence: sure ? data.confidence / 100 : 0,
      };
    }
  } catch {
    return { kind: "none", reason: "error" };
  }
  return {
    kind: "read",
    source: "tesseract",
    model: "tesseract.js",
    fields,
  };
}
