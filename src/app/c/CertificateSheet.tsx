// The A4 certificate. Everything is placed absolutely in millimetres from the page's top-left corner.
// The QR and every label/value box come from src/lib/templates.ts, unchanged: X-Ray maps those boxes onto a
// photo from the QR's four corners, so moving anything here without changing the template breaks the check.
// Decoration (frame, rosettes, microtext, emblem) stays out of the field rows and the QR's quiet zone.
import type { CSSProperties } from "react";
import { Guilloche, Microtext, QrCode, Seal } from "@/components/brand";
import { sealToUrl, type SealPayload } from "@/lib/seal";
import { sealedValue, type MmBox, type Template } from "@/lib/templates";
import {
  ISSUER,
  keyFingerprint,
  PUBLIC_DOMAIN,
  PUBLIC_ORIGIN,
} from "@/lib/trust";

/** Printed under the QR. */
export const VERIFY_AT = `${PUBLIC_DOMAIN}/xray`;
export const SPECIMEN_LINE = "SPECIMEN · Pinocchio demo";

/** Frame geometry, mm. The right-hand strip must stay clear of the QR quiet zone (ends near x = 196.5). */
const EDGE = 5; // outer rule, inside most printers' unprintable margin
const BAND = 4.5; // guilloche band thickness
const MICRO_AT = EDGE + BAND + 0.3; // microtext starts here
const MICRO = 2.4; // microtext strip thickness
const ROSETTE = 16;

const mm = (v: number) => `${+v.toFixed(3)}mm`;
const at = (b: MmBox): CSSProperties => ({
  position: "absolute",
  left: mm(b.x),
  top: mm(b.y),
  width: mm(b.w),
  height: mm(b.h),
});

/** A horizontal strip, or the same strip turned to run down the page from (x, y). */
function Strip({
  x,
  y,
  length,
  thickness,
  vertical = false,
  children,
}: {
  x: number;
  y: number;
  length: number;
  thickness: number;
  vertical?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      aria-hidden
      className="absolute overflow-hidden"
      style={{
        left: mm(vertical ? x + thickness : x),
        top: mm(y),
        width: mm(length),
        height: mm(thickness),
        transformOrigin: "0 0",
        transform: vertical ? "rotate(90deg)" : undefined,
      }}
    >
      {children}
    </div>
  );
}

function Frame({
  seed,
  micro,
  page,
}: {
  seed: string;
  micro: string;
  page: Template["page"];
}) {
  const longX = page.w - 2 * EDGE;
  const longY = page.h - 2 * EDGE;
  const clear = EDGE + ROSETTE + 0.5;
  const band = (key: string) => (
    <Guilloche
      variant="band"
      seed={`${seed}:${key}`}
      height={18}
      lines={7}
      intensity={0.28}
      className="h-full w-full"
    />
  );
  const text = <Microtext text={micro} repeat={30} rule="none" />;
  const corners = [
    { x: EDGE, y: EDGE },
    { x: page.w - EDGE - ROSETTE, y: EDGE },
    { x: EDGE, y: page.h - EDGE - ROSETTE },
    { x: page.w - EDGE - ROSETTE, y: page.h - EDGE - ROSETTE },
  ];
  return (
    <>
      <div
        aria-hidden
        className="absolute border border-ink"
        style={{
          left: mm(EDGE),
          top: mm(EDGE),
          width: mm(longX),
          height: mm(longY),
        }}
      />
      <Strip x={EDGE} y={EDGE} length={longX} thickness={BAND}>
        {band("top")}
      </Strip>
      <Strip x={EDGE} y={page.h - EDGE - BAND} length={longX} thickness={BAND}>
        {band("bottom")}
      </Strip>
      <Strip x={EDGE} y={EDGE} length={longY} thickness={BAND} vertical>
        {band("left")}
      </Strip>
      <Strip
        x={page.w - EDGE - BAND}
        y={EDGE}
        length={longY}
        thickness={BAND}
        vertical
      >
        {band("right")}
      </Strip>

      {/* Microtext runs between the corner rosettes. */}
      <Strip
        x={clear}
        y={MICRO_AT}
        length={page.w - 2 * clear}
        thickness={MICRO}
      >
        {text}
      </Strip>
      <Strip
        x={clear}
        y={page.h - MICRO_AT - MICRO}
        length={page.w - 2 * clear}
        thickness={MICRO}
      >
        {text}
      </Strip>
      <Strip
        x={MICRO_AT}
        y={clear}
        length={page.h - 2 * clear}
        thickness={MICRO}
        vertical
      >
        {text}
      </Strip>
      <Strip
        x={page.w - MICRO_AT - MICRO}
        y={clear}
        length={page.h - 2 * clear}
        thickness={MICRO}
        vertical
      >
        {text}
      </Strip>

      {corners.map((c, i) => (
        <div
          key={i}
          aria-hidden
          className="absolute"
          style={at({ ...c, w: ROSETTE, h: ROSETTE })}
        >
          <Guilloche
            variant="rosette"
            seed={`${seed}:corner${i}`}
            size={60}
            intensity={0.35}
            className="h-full w-full"
          />
        </div>
      ))}
    </>
  );
}

export function CertificateSheet({
  seal,
  payload,
  template,
}: {
  seal: string;
  payload: SealPayload;
  template: Template;
}) {
  const { page, qr, fields } = template;
  const fingerprint = keyFingerprint(payload.kid) ?? payload.kid;
  const lastRow = fields[fields.length - 1].box;
  const ruleLeft = fields[0].labelBox.x;
  const ruleRight = fields[0].box.x + fields[0].box.w;

  return (
    <article
      data-certificate={payload.id}
      aria-label={`${template.title} ${payload.id}`}
      className="relative overflow-hidden bg-paper-3 text-ink print:bg-white"
      style={{
        width: mm(page.w),
        height: mm(page.h),
        printColorAdjust: "exact",
        WebkitPrintColorAdjust: "exact",
      }}
    >
      <Frame
        seed={payload.id}
        micro={`Pinocchio specimen · ${payload.id} · key ${fingerprint}`}
        page={page}
      />

      <header
        className="absolute text-center"
        style={at({ x: 22, y: 24, w: 166, h: 64 })}
      >
        <p
          className="mx-auto inline-block border border-ink font-cond font-semibold tracking-[0.14em]"
          style={{ fontSize: "11pt", padding: "1mm 4mm" }}
        >
          {SPECIMEN_LINE}
        </p>
        <p
          className="font-display font-semibold"
          style={{ fontSize: "19pt", marginTop: "6mm", lineHeight: 1.1 }}
        >
          {payload.iss}
        </p>
        {payload.iss === ISSUER.iss ? (
          <p className="font-cond text-ink-2" style={{ fontSize: "10pt" }}>
            Bengaluru
          </p>
        ) : null}
        <p
          className="font-display"
          style={{ fontSize: "28pt", marginTop: "5mm", lineHeight: 1.1 }}
        >
          {template.title}
        </p>
        <p
          className="font-cond uppercase tracking-[0.16em] text-ink-2"
          style={{ fontSize: "10pt" }}
        >
          {template.subtitle}
        </p>
      </header>

      {/* Row rules run between the rows, 2 mm clear of every value box. */}
      {[fields[0].box.y - 2, ...fields.map((f) => f.box.y + f.box.h + 2)].map(
        (y) => (
          <div
            key={y}
            aria-hidden
            className="absolute border-t border-rule"
            style={{
              left: mm(ruleLeft),
              top: mm(y),
              width: mm(ruleRight - ruleLeft),
            }}
          />
        ),
      )}

      {fields.map((f) => (
        <div key={f.key}>
          <div
            className="flex items-center font-cond font-medium text-ink-2"
            style={{ ...at(f.labelBox), fontSize: "11pt" }}
          >
            {f.label}
          </div>
          {/* Values are never truncated or shrunk: a long one wraps to a second line inside the box. */}
          <div
            className="flex items-center"
            style={at(f.box)}
            data-value-box={f.key}
          >
            <span
              className="block w-full font-sans font-semibold text-ink"
              style={{ fontSize: "14pt", lineHeight: 1 }}
            >
              {sealedValue(payload, f)}
            </span>
          </div>
        </div>
      ))}

      <div style={at(qr)} data-qr-box>
        <QrCode
          value={sealToUrl(PUBLIC_ORIGIN, seal)}
          size={qr.w}
          unit="mm"
          quiet={4}
          label={`Seal QR code for ${payload.id}`}
        />
      </div>
      <p
        className="absolute text-center"
        style={{
          ...at({ x: qr.x - 2, y: qr.y + qr.h + 5, w: qr.w + 4, h: 12 }),
          lineHeight: 1.35,
        }}
      >
        <span
          className="block font-cond font-semibold"
          style={{ fontSize: "9pt" }}
        >
          Verify only at
        </span>
        <span
          className="block font-mono font-medium"
          style={{ fontSize: "7.5pt" }}
        >
          {VERIFY_AT}
        </span>
      </p>

      <div
        className="absolute"
        style={at({ x: 22, y: lastRow.y + lastRow.h + 20, w: 114, h: 40 })}
      >
        <p className="font-cond font-semibold" style={{ fontSize: "10pt" }}>
          How to check this page
        </p>
        <p
          className="text-ink-2"
          style={{ fontSize: "9pt", marginTop: "1.5mm", lineHeight: 1.45 }}
        >
          The QR code holds a signed copy of the eight fields above. Photograph
          the whole page at {VERIFY_AT} and each printed field is compared with
          that signed copy. It does not show who is holding the page.
        </p>
        <p
          className="font-mono text-ink-2"
          style={{ fontSize: "7.5pt", marginTop: "3mm" }}
        >
          Key {payload.kid} · {fingerprint}
        </p>
      </div>

      <div
        className="absolute"
        style={at({ x: 150, y: lastRow.y + lastRow.h + 18, w: 38, h: 38 })}
      >
        <Seal
          seed={payload.id}
          size={144}
          kid={payload.kid}
          label={`Seal emblem for ${payload.id}`}
          className="h-full w-full"
        />
      </div>
    </article>
  );
}
