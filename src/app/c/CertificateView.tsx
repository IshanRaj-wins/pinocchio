"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TRUSTED_KEYS } from "@/lib/trust";
import { readCertificate, type Certificate } from "./certificate";
import { CertificateSheet } from "./CertificateSheet";

// One A4 sheet, no browser margins. The stage is zoomed to fit narrow screens, never in print.
const PRINT_CSS = `
@page { size: A4; margin: 0; }
@media print {
  html, body { width: 210mm; height: 297mm; min-height: 0; margin: 0; padding: 0; overflow: hidden; background: white; }
  [data-cert-stage] { zoom: 1 !important; border: 0 !important; margin: 0 !important; }
  [data-cert-stage][data-blocked] { display: none !important; }
  [data-sonner-toaster] { display: none !important; }
}
`;

function subscribeHash(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function CertificateView() {
  // The server never sees the fragment: it renders "reading", and the device fills it in.
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    () => null,
  );
  const cert = useMemo(
    () => (hash === null ? null : readCertificate(hash, TRUSTED_KEYS)),
    [hash],
  );

  return (
    <main className="flex flex-1 flex-col items-center gap-5 px-3 py-6 print:block print:p-0">
      <style>{PRINT_CSS}</style>
      {cert === null ? (
        <p role="status" className="text-ink-2">
          Reading the seal…
        </p>
      ) : cert.status === "ready" ? (
        <Printable key={cert.seal} cert={cert} />
      ) : (
        <Nothing cert={cert} />
      )}
    </main>
  );
}

function Nothing({
  cert,
}: {
  cert: Exclude<Certificate, { status: "ready" }>;
}) {
  return (
    <div className="flex max-w-md flex-col gap-3">
      <h1 className="font-display text-3xl">
        {cert.status === "empty"
          ? "No certificate to print"
          : "This seal will not be printed"}
      </h1>
      {cert.status === "empty" ? (
        <p className="text-ink-2">
          This page draws a certificate from the seal in its address. Open it
          from the issuer console.
        </p>
      ) : (
        <p
          role="alert"
          className="border-l-2 border-caution bg-caution-wash px-3 py-2"
        >
          {cert.reason}. Open the link from the issuer console again, and copy
          it whole.
        </p>
      )}
      <Link href="/issue" className="underline underline-offset-4">
        Go to the issuer console
      </Link>
    </div>
  );
}

function Printable({
  cert,
}: {
  cert: Extract<Certificate, { status: "ready" }>;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [tooLong, setTooLong] = useState<string[] | null>(null); // null = not measured yet

  // Fit the 210 mm sheet to the screen.
  useEffect(() => {
    const outer = frame.current;
    const inner = stage.current;
    if (!outer || !inner) return;
    const fit = () => {
      const sheetPx = (210 * 96) / 25.4;
      setZoom(Math.min(1, outer.clientWidth / (sheetPx + 2)));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(outer);
    return () => observer.disconnect();
  }, []);

  // A value that does not fit its box at 14 pt would print over its neighbours: find it before printing.
  useEffect(() => {
    let live = true;
    void document.fonts.ready.then(() => {
      if (!live || !stage.current) return;
      const bad: string[] = [];
      for (const box of stage.current.querySelectorAll<HTMLElement>(
        "[data-value-box]",
      )) {
        const text = box.firstElementChild as HTMLElement;
        const tooWide = text.scrollWidth > text.clientWidth + 1;
        const tooTall =
          text.getBoundingClientRect().height >
          box.getBoundingClientRect().height + 1;
        if (tooWide || tooTall) {
          const key = box.dataset.valueBox;
          bad.push(
            cert.template.fields.find((f) => f.key === key)?.label ??
              key ??
              "a field",
          );
        }
      }
      setTooLong(bad);
    });
    return () => {
      live = false;
    };
  }, [cert]);

  const blocked = tooLong !== null && tooLong.length > 0;

  return (
    <>
      <div className="no-print flex w-full max-w-[210mm] flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-sm">{cert.payload.id}</p>
          <p className="text-sm text-ink-3">
            Print on A4, portrait, at 100% scale.
          </p>
        </div>
        <Button
          icon={<Printer aria-hidden size={18} />}
          busy={tooLong === null}
          disabled={blocked}
          onClick={() => window.print()}
        >
          Print
        </Button>
      </div>
      {blocked ? (
        <p
          role="alert"
          className="no-print w-full max-w-[210mm] border-l-2 border-caution bg-caution-wash px-3 py-2"
        >
          Too long to print at 14 pt: {tooLong.join(", ")}. Issue the
          certificate again with a shorter value.
        </p>
      ) : null}
      <div ref={frame} className="flex w-full justify-center print:block">
        <div
          ref={stage}
          data-cert-stage
          data-blocked={blocked || undefined}
          className="h-fit w-fit border border-rule"
          style={{ zoom }}
        >
          <CertificateSheet
            seal={cert.seal}
            payload={cert.payload}
            template={cert.template}
          />
        </div>
      </div>
    </>
  );
}
