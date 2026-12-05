// Browser only: turns page 1 of a PDF into an image, on this device, so X-Ray can run its usual
// steps on it. pdf.js loads only when a PDF is chosen (or warmed), and parses in its own worker.
// The PDF is never sent anywhere; only the rendered image follows the photo path.

/**
 * Long sides to draw page 1 at, in px, tried in order until a seal is found. 1600 is the size the
 * photo path sends to the readers (OCR_LONG_SIDE). Measured on a printed-to-PDF certificate: at
 * 1600 the on-phone reader read every field right (genuine and edited); at 2000-3000 it misread
 * "9.90" as "92.90" (run.ts MIN_TESS_MISMATCH keeps that at CAN'T TELL). A scanned page placed on A4
 * had too small a QR at 1600 and was found at 3000 (about 5 px per module on our template).
 */
export const PDF_LONG_SIDES = [1600, 3000];
const PDF_LONG_SIDE = PDF_LONG_SIDES[0];
/** Larger files are refused before parsing: a certificate PDF is far smaller. */
export const MAX_PDF_BYTES = 20 * 1024 * 1024;

export class PdfError extends Error {
  constructor(
    readonly reason: "too-large" | "unreadable" | "password" | "empty",
    message: string,
  ) {
    super(message);
  }
}

/** True when the file is a PDF by type, name or its first bytes ("%PDF-"). Some phones send no type. */
export async function isPdf(file: Blob & { name?: string }): Promise<boolean> {
  if (file.type === "application/pdf") return true;
  if (file.name?.toLowerCase().endsWith(".pdf")) return true;
  if (file.type.startsWith("image/")) return false;
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  return String.fromCharCode(...head) === "%PDF-";
}

type PdfJs = typeof import("pdfjs-dist");
let lib: Promise<PdfJs> | null = null;

function loadPdfJs(): Promise<PdfJs> {
  lib ??= import("pdfjs-dist").then((pdfjs) => {
    // A module worker from our own origin (CSP worker-src 'self'); the bundler gives it a
    // /_next/static URL, which the service worker keeps for offline use.
    pdfjs.GlobalWorkerOptions.workerPort = new Worker(
      new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url),
      { type: "module" },
    );
    return pdfjs;
  });
  lib.catch(() => {
    lib = null;
  });
  return lib;
}

/**
 * Fetch pdf.js and its worker file ahead of time, so a PDF also opens with no network. The explicit
 * fetch is what puts the worker file in the service worker's cache: starting the worker alone left
 * it only in the browser's HTTP cache (seen in Chromium), which a phone may clear.
 */
export async function warmPdf(): Promise<void> {
  await loadPdfJs();
  await fetch(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url));
}

/** The scale that makes the page's long side `longSide` px (pdf.js units are 1/72 inch at scale 1). */
export function renderScale(
  pageWidth: number,
  pageHeight: number,
  longSide = PDF_LONG_SIDE,
): number {
  return longSide / Math.max(pageWidth, pageHeight);
}

/** Renders page 1 on a white background and returns it as a PNG (lossless, so text stays crisp). */
export async function renderFirstPage(
  file: Blob,
  longSide = PDF_LONG_SIDE,
): Promise<Blob> {
  if (file.size > MAX_PDF_BYTES)
    throw new PdfError("too-large", "This PDF is larger than 20 MB.");
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({
    data,
    enableXfa: false,
    // Nothing is fetched while parsing: no fonts, maps or wasm from anywhere.
    useWorkerFetch: false,
    useWasm: false,
  });
  try {
    let doc: Awaited<typeof task.promise>;
    try {
      doc = await task.promise;
    } catch (e) {
      if (e instanceof Error && e.name === "PasswordException")
        throw new PdfError("password", "This PDF is locked with a password.");
      throw new PdfError("unreadable", "This PDF couldn't be opened.");
    }
    if (doc.numPages < 1) throw new PdfError("empty", "This PDF has no pages.");
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({
      scale: renderScale(base.width, base.height, longSide),
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    // "print": what would come out of a printer, annotations included (an added text box counts).
    await page.render({
      canvas,
      viewport,
      intent: "print",
      background: "#ffffff",
    }).promise;
    const blob = await new Promise<Blob | null>((ok) =>
      canvas.toBlob(ok, "image/png"),
    );
    canvas.width = canvas.height = 0; // free the pixels at once (iOS keeps canvas memory)
    if (!blob) throw new PdfError("unreadable", "This PDF couldn't be drawn.");
    return blob;
  } finally {
    void task.destroy(); // frees the document in the worker; the worker itself stays for the next PDF
  }
}
