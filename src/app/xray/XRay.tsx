"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, Circle, LoaderCircle, RotateCcw } from "lucide-react";
import { FieldRow, HashChip, PaperCard, Stamp } from "@/components/brand";
import { Button } from "@/components/ui/Button";
import { DropZone, type DropZoneState } from "@/components/ui/DropZone";
import { loadPhoto, ocrJpeg, qrFrames } from "@/lib/xray/capture";
import { readViaServer } from "@/lib/xray/ocr-client";
import { findQr } from "@/lib/xray/qr";
import { runXray, type XrayResult, type XrayStep } from "@/lib/xray/run";
import { TRUSTED_KEYS, keyFingerprint } from "@/lib/trust";

type State =
  | { kind: "idle" }
  | { kind: "working"; name: string; step: XrayStep; photo: string }
  | { kind: "done"; result: XrayResult; photo: string }
  | { kind: "error"; name?: string; message: string };

const STEPS: { step: XrayStep; text: string }[] = [
  { step: "qr", text: "Finding the seal" },
  { step: "seal", text: "Checking the signature on this phone" },
  { step: "read", text: "Reading the printed text" },
  { step: "compare", text: "Comparing each field with the seal" },
];

const PRIVACY =
  "The photo is sent only to read the text. The seal is checked on this phone.";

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

  async function check(files: File[]) {
    const file = files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setState({
        kind: "error",
        name: file.name,
        message: "That isn't a photo. Choose a JPEG or PNG of the certificate.",
      });
      return;
    }
    const id = ++runId.current;
    if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
    const url = URL.createObjectURL(file);
    photoUrl.current = url;
    setState({ kind: "working", name: file.name, step: "qr", photo: url });

    try {
      const photo = await loadPhoto(file);
      const result = await runXray({
        trustedKeys: TRUSTED_KEYS,
        findQr: () => findQr(qrFrames(photo)),
        readFields: (tpl) => readViaServer(ocrJpeg(photo), tpl),
        onStep: (step) => {
          if (runId.current === id)
            setState({ kind: "working", name: file.name, step, photo: url });
        },
      });
      photo.bitmap.close();
      if (runId.current === id) setState({ kind: "done", result, photo: url });
    } catch {
      if (runId.current === id)
        setState({
          kind: "error",
          name: file.name,
          message:
            "This photo couldn't be opened. Try a JPEG, or take the photo again.",
        });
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

      {(state.kind === "idle" || state.kind === "error") && (
        <DropZone
          className="mt-8 max-w-2xl"
          state={dropState(state)}
          onFiles={check}
          accept="image/*"
          capture="environment"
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
        <Result result={state.result} photo={state.photo} onAgain={reset} />
      )}
    </div>
  );
}

function dropState(s: State): DropZoneState {
  if (s.kind === "error")
    return { kind: "error", name: s.name, message: s.message };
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

function Result({
  result,
  photo,
  onAgain,
}: {
  result: XrayResult;
  photo: string;
  onAgain: () => void;
}) {
  const p = result.seal?.payload;
  const fp = p ? keyFingerprint(p.kid) : null;
  const changed = result.fields.filter((f) => f.result === "mismatch").length;
  const read = result.read;

  return (
    <div>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div>
          <Stamp verdict={result.verdict} className="w-full max-w-[340px]" />
          <h1
            className="mt-8 font-display text-[clamp(1.9rem,6vw,2.8rem)] leading-tight font-medium tracking-tight"
            aria-live="polite"
          >
            {result.headline}
          </h1>
          {result.verdict === "FORGED" && changed > 0 && (
            <p className="mt-3 text-ink-2">
              {changed === 1
                ? "One printed field differs"
                : `${changed} printed fields differ`}{" "}
              from what {p?.iss ?? "the issuer"} sealed. The red rows show what
              the paper says and what the seal says.
            </p>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element -- a local blob: URL, not a remote image */}
          <img
            src={photo}
            alt="The photo that was checked"
            className="mt-8 w-full max-w-sm border border-rule bg-paper-3 object-contain"
          />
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
            {read?.kind === "read"
              ? `The photo went to our server and ${read.model} only to read the text. The seal and its values stayed on this phone.`
              : result.qr
                ? "The seal was checked on this phone. The photo wasn't read by a server."
                : "Nothing was sent: no seal was found, so the photo stayed on this phone."}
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
