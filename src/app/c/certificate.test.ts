// /c prints only seals that verify, and prints them where templates.ts says (X-Ray reads those boxes).
// The key and payload are the published TEST-ONLY vector in reference/test-vectors.json.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import vectors from "../../../reference/test-vectors.json";
import { hexToBytes, type SealPayload, type TrustedKeys } from "@/lib/seal";
import { MC_V1 } from "@/lib/templates";
import { TRUSTED_KEYS } from "@/lib/trust";
import { readCertificate } from "./certificate";
import { CertificateSheet } from "./CertificateSheet";

const testKeys: TrustedKeys = {
  "bmsce-demo-2026": {
    publicKey: hexToBytes(vectors.publicKeyHex),
    issuer: "BMS College of Engineering",
  },
};

describe("readCertificate", () => {
  it("is empty without a fragment", () => {
    expect(readCertificate("", testKeys)).toEqual({ status: "empty" });
    expect(readCertificate("#", testKeys)).toEqual({ status: "empty" });
  });

  it("reads a valid seal from the fragment", () => {
    const cert = readCertificate(`#${vectors.seal}`, testKeys);
    expect(cert.status).toBe("ready");
    if (cert.status !== "ready") return;
    expect(cert.payload.id).toBe("BMSCE-2026-000042");
    expect(cert.template.id).toBe("mc-v1");
  });

  it("refuses a seal from a key we do not pin, and garbage", () => {
    expect(readCertificate(`#${vectors.seal}`, TRUSTED_KEYS).status).toBe(
      "refused",
    );
    expect(readCertificate("#hello", testKeys).status).toBe("refused");
  });

  it("refuses an altered payload", () => {
    const [head, body, sig] = vectors.seal.split(".");
    const altered = Buffer.from(
      Buffer.from(body, "base64url")
        .toString("utf8")
        .replace('"7.20"', '"9.20"'),
    ).toString("base64url");
    expect(readCertificate(`#${head}.${altered}.${sig}`, testKeys).status).toBe(
      "refused",
    );
  });
});

describe("CertificateSheet layout", () => {
  const html = renderToStaticMarkup(
    createElement(CertificateSheet, {
      seal: vectors.seal,
      payload: vectors.payload as SealPayload,
      template: MC_V1,
    }),
  );
  const box = (x: number, y: number, w: number, h: number) =>
    `position:absolute;left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm`;

  it("is one A4 page", () => {
    expect(html).toContain("width:210mm;height:297mm");
  });

  it("puts the QR symbol box at the template position (hand-copied mm)", () => {
    expect(html).toContain(`style="${box(146, 108, 48, 48)}" data-qr-box`);
  });

  it("puts every value in its box, at 14 pt", () => {
    // rows are 14 mm tall from y = 96; value boxes are inset 2 mm: 98, 112, ... 196
    const keys = ["name", "usn", "prog", "sem", "sgpa", "result", "id", "iat"];
    keys.forEach((key, i) => {
      expect(html).toContain(
        `style="${box(64, 98 + i * 14, 72, 10)}" data-value-box="${key}"`,
      );
    });
    for (const value of [
      "Ananya Rao",
      "1BM23CS042",
      "7.20",
      "PASS",
      "BMSCE-2026-000042",
      "2026-12-05",
    ]) {
      expect(html).toContain(`font-size:14pt;line-height:1">${value}</span>`);
    }
  });

  it("carries the two required lines", () => {
    expect(html).toContain("SPECIMEN · Pinocchio demo");
    expect(html).toContain("Verify only at");
    expect(html).toContain("pinocchio-seal.vercel.app/xray");
  });
});
