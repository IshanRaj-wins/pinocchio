import { create, type QRCodeErrorCorrectionLevel } from "qrcode";

type Props = {
  value: string;
  /** Side of the QR SYMBOL (modules only, no quiet zone), in `unit`. On the certificate: templates.ts `qr.w`. */
  size: number;
  unit?: "mm" | "px";
  /** Quiet zone in modules, drawn OUTSIDE the box (white). The spec minimum is 4. */
  quiet?: number;
  ecc?: QRCodeErrorCorrectionLevel;
  label: string;
  className?: string;
};

/**
 * QR drawn as one SVG path, sharp in print.
 * The element's own box (what layout sees) is EXACTLY the symbol: `size` x `size` `unit`.
 * The white quiet zone hangs outside that box (negative inset), so a parent can place this at
 * templates.ts `qr.x, qr.y` and the QR's four corners land exactly where X-Ray expects them
 * ("the seal is also the ruler"). Leave >= quiet modules of white around it in the layout.
 * Always dark ink on white, so every scanner reads it.
 */
export function QrCode({
  value,
  size,
  unit = "px",
  quiet = 4,
  ecc = "M",
  label,
  className = "",
}: Props) {
  const { modules } = create(value, { errorCorrectionLevel: ecc });
  const n = modules.size;
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!modules.get(y, x)) continue;
      // merge horizontal runs into one rect: smaller path, no hairline seams between modules
      let run = 1;
      while (x + run < n && modules.get(y, x + run)) run++;
      d += `M${x} ${y}h${run}v1h-${run}z`;
      x += run - 1;
    }
  }
  const mod = size / n;
  const outer = size + 2 * quiet * mod;
  const len = (v: number) => `${+v.toFixed(4)}${unit}`;

  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{ width: len(size), height: len(size) }}
      data-qr-modules={n}
    >
      <svg
        viewBox={`${-quiet} ${-quiet} ${n + 2 * quiet} ${n + 2 * quiet}`}
        role="img"
        aria-label={label}
        shapeRendering="crispEdges"
        className="absolute block"
        style={{
          left: len(-quiet * mod),
          top: len(-quiet * mod),
          width: len(outer),
          height: len(outer),
        }}
      >
        <rect
          x={-quiet}
          y={-quiet}
          width={n + 2 * quiet}
          height={n + 2 * quiet}
          fill="#ffffff"
        />
        <path d={d} className="fill-ink" style={{ fill: "#000000" }} />
      </svg>
    </div>
  );
}
