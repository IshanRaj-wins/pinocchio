"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Check, Circle, LoaderCircle, RotateCcw } from "lucide-react";
import {
  FieldRow,
  HashChip,
  PaperCard,
  Stamp,
  UVScanPhoto,
  type ScanQuad,
  type ViewRect,
} from "@/components/brand";
import { Button } from "@/components/ui/Button";
import { DropZone, type DropZoneState } from "@/components/ui/DropZone";
import {
  loadPhoto,
  ocrJpeg,
  findQrInPhoto,
  photoEdgeMm,
  photoStrips,
  type Photo,
} from "@/lib/xray/capture";
import { buzz, primeAudio, thunk } from "@/lib/xray/feedback";
import {
  boxCorners,
  cornersToQuad,
  fieldQuads,
  project,
  solveHomography,
} from "@/lib/xray/homography";
import { KANNADA_VERDICT } from "@/lib/xray/kannada";
import { readViaServer, type ReadOutcome } from "@/lib/xray/ocr-client";
import {
  PDF_LONG_SIDES,
  PdfError,
  isPdf,
  renderFirstPage,
  warmPdf,
} from "@/lib/xray/pdf";
import type { QrHit } from "@/lib/xray/qr";
import { readViaTesseract, warmTesseract } from "@/lib/xray/tesseract";
import { getTemplate } from "@/lib/templates";
import { runXray, type XrayResult, type XrayStep } from "@/lib/xray/run";
import { TRUSTED_KEYS, keyFingerprint } from "@/lib/trust";

/** Where the image came from: a photo, or page 1 of a PDF drawn on this phone. */
type Source = "photo" | "pdf";

type State =
  | { kind: "idle" }
  | { kind: "opening-pdf"; name: string }
  | { kind: "working"; name: string; step: XrayStep; photo: string }
  | {
      kind: "done";
      result: XrayResult;
      photo: string;
      size: Size;
      from: Source;
    }
  | { kind: "error"; name?: string; message: string };

const STEPS: { step: XrayStep; text: string }[] = [
  { step: "qr", text: "Finding the seal" },
  { step: "seal", text: "Checking the signature on this phone" },
  { step: "read", text: "Reading the printed text" },
  { step: "compare", text: "Comparing each field with the seal" },
];

type Size = { width: number; height: number };

/** How long the UV band takes to cross the photo; the stamp lands when it is done. */
const SWEEP_MS = 1600;
/** stamp-in peaks (the paper is hit) at ~55% of its 420 ms. */
const IMPACT_MS = 230;

const PRIVACY =
  "The photo is sent only to read the text. The seal is checked on this phone. A PDF is drawn on this phone; only the picture of page 1 is sent, to read the text.";

function pdfMessage(e: unknown): string {
  if (e instanceof PdfError) {
    if (e.reason === "password")
      return "This PDF is locked with a password. Open it, save a copy without the password, and try that.";
    if (e.reason === "too-large")
      return "This PDF is larger than 20 MB. Choose the certificate PDF itself.";
    if (e.reason === "empty") return "This PDF has no pages.";
  }
  return "This PDF couldn't be opened. Try another copy, or photograph the printed paper.";
}

/**
 * The server reader first (best accuracy). If it is offline, busy or switched off, the reader on this
 * phone takes over, so X-Ray still answers with no network. Nothing is sent in that case.
 */
async function readPrinted(
  photo: Photo,
  tpl: string,
  qr: QrHit,
): Promise<ReadOutcome> {
  const server = await readViaServer(ocrJpeg(photo), tpl);
  if (server.kind === "read") return server;
  const template = getTemplate(tpl);
  if (!template || qr.approx) return server;
  const strips = photoStrips(photo, template, qr.corners);
  if (!strips) return server;
  const local = await readViaTesseract(strips);
  return local.kind === "read"
    ? { ...local, sentToServer: server.reason !== "offline" }
    : server;
}

export function XRay() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const photoUrl = useRef<string | null>(null);
  const runId = useRef(0);

  useEffect(
    () => () => {
      if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
    },
    [],
  );

  // While there is a connection and the person is looking at the page, fetch the on-phone reader
  // (about 7 MB, once; the service worker keeps it) so that X-Ray also works with no network.
  useEffect(() => {
    const conn = (navigator as { connection?: { saveData?: boolean } })
      .connection;
    if (!navigator.onLine || conn?.saveData) return;
    const t = window.setTimeout(() => {
      void warmTesseract().catch(() => {});
      void warmPdf().catch(() => {});
    }, 2500);
    return () => window.clearTimeout(t);
  }, []);

  async function check(files: File[]) {
    const file = files[0];
    if (!file) return;
    primeAudio(); // inside the tap: iOS only starts audio from a user gesture
    const id = ++runId.current;
    const from: Source = (await isPdf(file)) ? "pdf" : "photo";
    if (from === "photo" && !file.type.startsWith("image/")) {
      setState({
        kind: "error",
        name: file.name,
        message:
          "That isn't a photo or a PDF. Choose a JPEG, PNG or PDF of the certificate.",
      });
      return;
    }
    // A PDF is drawn small first (the size the readers read best); only if no seal is found there,
    // e.g. a scanned page with a small QR, is it drawn again larger.
    const sizes = from === "pdf" ? PDF_LONG_SIDES : [0];
    for (let i = 0; i < sizes.length; i++) {
      let image: Blob = file;
      if (from === "pdf") {
        setState({ kind: "opening-pdf", name: file.name });
        try {
          image = await renderFirstPage(file, sizes[i]);
        } catch (e) {
          if (runId.current === id)
            setState({
              kind: "error",
              name: file.name,
              message: pdfMessage(e),
            });
          return;
        }
        if (runId.current !== id) return;
      }
      if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
      const url = URL.createObjectURL(image);
      photoUrl.current = url;
      setState({ kind: "working", name: file.name, step: "qr", photo: url });

      try {
        const photo = await loadPhoto(image);
        const size = { width: photo.width, height: photo.height };
        const result = await runXray({
          trustedKeys: TRUSTED_KEYS,
          findQr: () => findQrInPhoto(photo),
          readFields: (tpl, qr) => readPrinted(photo, tpl, qr),
          edgeMm: (template, qr) =>
            qr.approx ? null : photoEdgeMm(photo, template, qr.corners),
          onStep: (step) => {
            if (runId.current === id)
              setState({ kind: "working", name: file.name, step, photo: url });
          },
        });
        photo.bitmap.close();
        if (runId.current !== id) return;
        if (!result.qr && i < sizes.length - 1) continue; // no seal: draw the page larger
        setState({ kind: "done", result, photo: url, size, from });
        return;
      } catch {
        if (runId.current === id)
          setState({
            kind: "error",
            name: file.name,
            message:
              from === "pdf"
                ? "Page 1 of this PDF couldn't be checked. Try another copy, or photograph the printed paper."
                : "This photo couldn't be opened. Try a JPEG, or take the photo again.",
          });
        return;
      }
    }
  }

  function reset() {
    runId.current++;
    setState({ kind: "idle" });
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-5 pt-10 sm:px-8 sm:pt-14">
      {state.kind !== "done" && (
        <>
          <h1 className="font-display text-[clamp(2.4rem,8vw,3.6rem)] leading-[0.95] font-medium tracking-tight">
            Photograph the paper.
          </h1>
          <p className="mt-4 max-w-[50ch] text-lg leading-relaxed text-ink-2">
            The whole page, flat, in good light, with the QR code fully in the
            frame. Pinocchio reads each printed field and compares it with what
            the issuer sealed.
          </p>
        </>
      )}

      {(state.kind === "idle" ||
        state.kind === "error" ||
        state.kind === "opening-pdf") && (
        <DropZone
          className="mt-8 max-w-2xl"
          state={dropState(state)}
          onFiles={check}
          accept="image/*"
          capture="environment"
          secondary={{
            label: "Or choose a PDF",
            accept: "application/pdf,.pdf",
          }}
          title="Take a photo of the certificate"
          hint={PRIVACY}
          chooseLabel={
            state.kind === "error"
              ? "Try another photo"
              : "Take or choose a photo"
          }
          icon={
            <Camera
              aria-hidden
              size={28}
              strokeWidth={1.5}
              className="text-ink-2"
            />
          }
        />
      )}

      {state.kind === "working" && (
        <Working step={state.step} photo={state.photo} />
      )}
      {state.kind === "done" && (
        <Result
          result={state.result}
          photo={state.photo}
          size={state.size}
          from={state.from}
          onAgain={reset}
        />
      )}
    </div>
  );
}

function dropState(s: State): DropZoneState {
  if (s.kind === "error")
    return { kind: "error", name: s.name, message: s.message };
  if (s.kind === "opening-pdf")
    return {
      kind: "reading",
      name: s.name,
      detail: "Drawing page 1 on this phone…",
    };
  return { kind: "empty" };
}

function Working({ step, photo }: { step: XrayStep; photo: string }) {
  const at = STEPS.findIndex((s) => s.step === step);
  return (
    <div
      className="mt-8 grid max-w-3xl gap-8 sm:grid-cols-[minmax(0,14rem)_1fr]"
      aria-live="polite"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a local blob: URL, not a remote image */}
      <img
        src={photo}
        alt="Your photo"
        className="w-full max-w-56 border border-rule bg-paper-3 object-contain"
      />
      <ol className="space-y-3">
        {STEPS.map((s, i) => (
          <li
            key={s.step}
            className={`flex items-center gap-3 ${i > at ? "text-ink-3" : "text-ink"}`}
          >
            {i < at ? (
              <Check aria-hidden size={18} className="text-verified" />
            ) : i === at ? (
              <LoaderCircle
                aria-hidden
                size={18}
                className="animate-spin motion-reduce:animate-none"
              />
            ) : (
              <Circle aria-hidden size={18} strokeWidth={1.25} />
            )}
            <span className={i === at ? "font-medium" : ""}>{s.text}</span>
            {i < at && <span className="sr-only">(done)</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The overlay boxes, from the QR's corners only ("the seal is also the ruler"), and the part of
 * the photo to zoom to: the fields and the QR, with a margin. null = draw none.
 */
function overlayFor(
  result: XrayResult,
  size: Size,
): { quads: ScanQuad[]; view: ViewRect } | null {
  if (!result.qr || !result.template || result.fields.length === 0) return null;
  // Corners from the phone's own reader are not trusted to place boxes: show the photo, no boxes.
  if (result.qr.approx) return null;
  const quads = fieldQuads(result.template, result.qr.corners, size);
  if (!quads) return null;
  const byKey = new Map(result.fields.map((f) => [f.key, f]));
  const scan: ScanQuad[] = quads.flatMap(({ key, quad }) => {
    const f = byKey.get(key);
    if (!f) return [];
    return [
      {
        quad,
        status: f.result,
        sealed: f.result === "mismatch" ? f.sealed : undefined,
      },
    ];
  });
  // Zoom to the value boxes, the QR and the printed labels (so "SGPA" is seen next to its box).
  const H = solveHomography(
    boxCorners(result.template.qr),
    cornersToQuad(result.qr.corners),
  );
  const labels = H
    ? result.template.fields.flatMap((f) =>
        boxCorners(f.labelBox).flatMap((p) => project(H, p) ?? []),
      )
    : [];
  const pts = [
    ...quads.flatMap((q) => q.quad),
    ...cornersToQuad(result.qr.corners),
    ...labels,
  ];
  const x0 = Math.min(...pts.map((p) => p.x));
  const x1 = Math.max(...pts.map((p) => p.x));
  const y0 = Math.min(...pts.map((p) => p.y));
  const y1 = Math.max(...pts.map((p) => p.y));
  const pad = 0.08 * Math.max(x1 - x0, y1 - y0);
  const vx = Math.max(0, x0 - pad);
  const vy = Math.max(0, y0 - pad);
  const view = {
    x: vx,
    y: vy,
    w: Math.min(size.width, x1 + pad) - vx,
    h: Math.min(size.height, y1 + pad) - vy,
  };
  return { quads: scan, view };
}

function Result({
  result,
  photo,
  size,
  from,
  onAgain,
}: {
  result: XrayResult;
  photo: string;
  size: Size;
  from: Source;
  onAgain: () => void;
}) {
  // The footer names what actually travelled: a PDF itself never leaves the phone, only its picture.
  const what = from === "pdf" ? "The picture of page 1" : "The photo";
  const pdfNote = from === "pdf" ? " The PDF itself stayed on this phone." : "";
  const overlay = useMemo(() => overlayFor(result, size), [result, size]);
  const stampDelay = overlay ? SWEEP_MS : 0;

  // The thunk and the buzz at the moment the stamp hits (at once with reduced motion).
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(
      () => {
        thunk(result.verdict);
        buzz(result.verdict);
      },
      still ? 0 : stampDelay + IMPACT_MS,
    );
    return () => window.clearTimeout(t);
  }, [result, stampDelay]);

  const p = result.seal?.payload;
  const fp = p ? keyFingerprint(p.kid) : null;
  const changed = result.fields.filter((f) => f.result === "mismatch").length;
  const read = result.read;

  return (
    <div>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div>
          <Stamp
            verdict={result.verdict}
            delayMs={stampDelay}
            className="w-full max-w-[340px]"
          />
          <h1
            className="mt-8 font-display text-[clamp(1.9rem,6vw,2.8rem)] leading-tight font-medium tracking-tight"
            aria-live="polite"
          >
            {result.headline}
          </h1>
          <p
            lang="kn"
            className="font-kannada mt-3 text-xl leading-snug text-ink-2"
          >
            {KANNADA_VERDICT[result.verdict]}
          </p>
          {result.verdict === "FORGED" && changed > 0 && (
            <p className="mt-3 text-ink-2">
              {changed === 1
                ? "One printed field differs"
                : `${changed} printed fields differ`}{" "}
              from what {p?.iss ?? "the issuer"} sealed. The red rows show what
              the paper says and what the seal says.
            </p>
          )}
          {overlay ? (
            <figure className="mt-8">
              <UVScanPhoto
                src={photo}
                alt="The photo that was checked, with a box on each printed field"
                width={size.width}
                height={size.height}
                quads={overlay.quads}
                view={overlay.view}
                durationMs={SWEEP_MS}
                className="w-full max-w-xl border border-rule bg-paper-3"
              />
              <figcaption className="mt-2 max-w-xl text-sm text-ink-3">
                Boxes placed from the QR code&apos;s corners: the seal is also
                the ruler.
              </figcaption>
            </figure>
          ) : (
            <figure className="mt-8">
              {/* eslint-disable-next-line @next/next/no-img-element -- a local blob: URL, not a remote image */}
              <img
                src={photo}
                alt="The photo that was checked"
                className="w-full max-w-sm border border-rule bg-paper-3 object-contain"
              />
              {result.fields.length > 0 && (
                <figcaption className="mt-2 max-w-sm text-sm text-ink-3">
                  The fields couldn&apos;t be mapped onto this photo. The table
                  is still the full check.
                </figcaption>
              )}
            </figure>
          )}
          <div className="mt-6">
            <Button
              variant="secondary"
              icon={<RotateCcw aria-hidden size={18} />}
              onClick={onAgain}
            >
              Check another paper
            </Button>
          </div>
        </div>

        {result.fields.length > 0 && (
          <PaperCard
            form={p ? `Exhibit · ${p.id}` : undefined}
            grain={false}
            className="px-5 pt-9 pb-4 sm:px-7"
          >
            <p className="form-label">Field by field</p>
            <p className="mt-1 text-sm text-ink-3">
              Printed on the paper, against what the seal says.
            </p>
            <div className="mt-4 border-t border-rule">
              {result.fields.map((f) => (
                <FieldRow
                  key={f.key}
                  label={f.label}
                  printed={f.printed}
                  sealed={f.sealed}
                  status={f.result}
                />
              ))}
            </div>
          </PaperCard>
        )}
      </div>

      <div className="perforation mt-12" />

      <footer className="mt-8 grid gap-6 text-sm text-ink-2 sm:grid-cols-3">
        <div>
          <p className="form-label">Issuer</p>
          <p className="mt-1 text-ink">{p?.iss ?? "No trusted issuer"}</p>
          {p && (
            <p className="mt-1 font-mono text-xs text-ink-3" translate="no">
              key {p.kid}
            </p>
          )}
          {fp && <HashChip hex={fp} className="mt-2" compact />}
        </div>
        <div>
          <p className="form-label">Seal</p>
          <p className="mt-1 font-mono text-ink" translate="no">
            {p?.id ?? "—"}
          </p>
          <p className="mt-1">{sealLine(result)}</p>
        </div>
        <div>
          <p className="form-label">What was sent where</p>
          <p className="mt-1">
            {read?.kind === "read" && read.source === "tesseract"
              ? read.sentToServer
                ? `${what} went to our server, which couldn't read it, so a reader on this phone read the text instead. The seal was checked on this phone.${pdfNote}`
                : `${what} never left this phone. A reader on the phone read the text, and the seal was checked here too.`
              : read?.kind === "read"
                ? `${what} went to our server and ${read.model} only to read the text. The seal and its values stayed on this phone.${pdfNote}`
                : result.qr
                  ? `The seal was checked on this phone. ${what} wasn't read by a server.`
                  : `Nothing was sent: no seal was found, so ${what.toLowerCase()} stayed on this phone.`}
          </p>
        </div>
      </footer>
    </div>
  );
}

function sealLine(r: XrayResult): string {
  switch (r.seal?.status) {
    case "valid":
      return "Signature valid, key pinned. Checked on this phone.";
    case "invalid":
      return "Signature doesn't match the data: the seal was changed.";
    case "unknown-issuer":
      return "Signed with a key Pinocchio doesn't trust.";
    case "malformed":
      return "The QR isn't a Pinocchio seal.";
    default:
      return "No QR code found in the photo.";
  }
}
