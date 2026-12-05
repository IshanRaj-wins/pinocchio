// The X-Ray overlay maps templates.ts boxes onto the photo from the QR's four corners, so the QR SYMBOL
// (modules only) must fill exactly templates.ts `qr` mm, with the quiet zone hanging outside that box.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { create } from "qrcode";
import { QrCode } from "@/components/brand/QrCode";
import { MC_V1 } from "@/lib/templates";

describe("QrCode symbol box", () => {
  it("layout box is exactly the symbol size; quiet zone sits outside it", () => {
    const value =
      "https://pinocchio-seal.vercel.app/v#M1.example-seal-value-for-the-box-test";
    const size = MC_V1.qr.w; // 48 mm
    const html = renderToStaticMarkup(
      createElement(QrCode, {
        value,
        size,
        unit: "mm",
        quiet: 4,
        label: "Seal QR",
      }),
    );
    const n = create(value, { errorCorrectionLevel: "M" }).modules.size;
    const mod = size / n;
    const mm = (v: number) => `${+v.toFixed(4)}mm`;

    expect(html).toContain(`data-qr-modules="${n}"`);
    // wrapper (what the certificate positions at qr.x, qr.y) = symbol only
    expect(html).toContain(`width:${mm(size)};height:${mm(size)}`);
    // svg starts 4 modules up-left and is 8 modules bigger, so modules 0..n map onto 0..size
    expect(html).toContain(
      `left:${mm(-4 * mod)};top:${mm(-4 * mod)};width:${mm(size + 8 * mod)};height:${mm(size + 8 * mod)}`,
    );
    expect(html).toContain(`viewBox="-4 -4 ${n + 8} ${n + 8}"`);
  });
});
