import QRCode from "qrcode";
import { describe, expect, it } from "vitest";
import type { OcrFieldRead } from "@/lib/contracts";
import {
  hexToBytes,
  issueSeal,
  publicKeyFromSecret,
  sealToUrl,
  type SealPayload,
  type TrustedKeys,
} from "@/lib/seal";
import { MC_V1 } from "@/lib/templates";
import type { ReadOutcome } from "./ocr-client";
import { findQr, type Frame, type QrHit } from "./qr";
import { runXray, type XrayDeps } from "./run";

// Test-only keys. The real issuer key is never in the repo.
const SECRET = hexToBytes("22".repeat(32));
const OTHER_SECRET = hexToBytes("33".repeat(32));
const TRUSTED: TrustedKeys = {
  "test-kid": {
    publicKey: publicKeyFromSecret(SECRET),
    issuer: "Test College",
  },
};

const PAYLOAD: SealPayload = {
  v: "1",
  kid: "test-kid",
  iss: "Test College",
  typ: "marks-card",
  tpl: "mc-v1",
  id: "BMSCE-2026-000042",
  iat: "2026-12-05",
  f: {
    name: "Ananya Rao",
    usn: "1BM23CS042",
    prog: "B.E. Computer Science",
    sem: "5",
    sgpa: "7.20",
    result: "PASS",
  },
};
const URL_OK = sealToUrl(
  "https://pinocchio-seal.vercel.app",
  issueSeal(PAYLOAD, SECRET),
);

const CORNERS = {
  topLeft: { x: 0, y: 0 },
  topRight: { x: 1, y: 0 },
  bottomRight: { x: 1, y: 1 },
  bottomLeft: { x: 0, y: 1 },
};
const hit = (text: string): QrHit => ({
  text,
  corners: CORNERS,
  foundAt: 1600,
});

/** What a perfect reader would say about the paper the seal describes. */
function honestRead(
  over: Record<string, Partial<OcrFieldRead>> = {},
): ReadOutcome {
  const fields: Record<string, OcrFieldRead> = {};
  for (const [k, v] of Object.entries(PAYLOAD.f))
    fields[k] = { value: v, confidence: 0.95 };
  fields.id = { value: PAYLOAD.id, confidence: 0.95 };
  fields.iat = { value: PAYLOAD.iat, confidence: 0.95 };
  for (const [k, v] of Object.entries(over)) fields[k] = { ...fields[k], ...v };
  return { kind: "read", source: "gemini", model: "fake", fields };
}

function deps(
  qr: QrHit | null,
  read: ReadOutcome = honestRead(),
): XrayDeps & { tplAsked: string[] } {
  const tplAsked: string[] = [];
  return {
    tplAsked,
    findQr: () => qr,
    readFields: async (tpl) => {
      tplAsked.push(tpl);
      return read;
    },
    trustedKeys: TRUSTED,
  };
}

describe("runXray", () => {
  it("GENUINE when the seal verifies and every printed field matches", async () => {
    const r = await runXray(deps(hit(URL_OK)));
    expect(r.verdict).toBe("GENUINE");
    expect(r.fields).toHaveLength(MC_V1.fields.length);
    expect(r.fields.every((f) => f.result === "match")).toBe(true);
    expect(r.headline).toMatch(/8 of 8/);
  });

  it("FORGED when one printed field differs, with that row first and the nose-line headline", async () => {
    const r = await runXray(
      deps(hit(URL_OK), honestRead({ sgpa: { value: "9.20" } })),
    );
    expect(r.verdict).toBe("FORGED");
    expect(r.fields[0]).toMatchObject({
      key: "sgpa",
      result: "mismatch",
      printed: "9.20",
      sealed: "7.20",
    });
    expect(r.headline).toBe("SGPA: printed 9.20. Sealed 7.20.");
  });

  it("CAN'T TELL when a field is read with low confidence (never a forced verdict)", async () => {
    const r = await runXray(
      deps(
        hit(URL_OK),
        honestRead({ usn: { value: "1BM23CS048", confidence: 0.4 } }),
      ),
    );
    expect(r.verdict).toBe("CANT_TELL");
    expect(r.fields[0]).toMatchObject({ key: "usn", result: "unreadable" });
  });

  it("on-phone reader: spacing differences alone are not a forgery, a changed digit still is", async () => {
    const phone = (over: Record<string, Partial<OcrFieldRead>>) => {
      const r = honestRead(over);
      return r.kind === "read" ? { ...r, source: "tesseract" as const } : r;
    };
    const spaced = await runXray(
      deps(
        hit(URL_OK),
        phone({
          result: { value: "PA SS", confidence: 0.9 },
          prog: { value: "B.E.Computer Science", confidence: 0.9 },
        }),
      ),
    );
    expect(spaced.verdict).toBe("GENUINE");
    const changed = await runXray(
      deps(hit(URL_OK), phone({ sgpa: { value: "9.20", confidence: 0.93 } })),
    );
    expect(changed.verdict).toBe("FORGED");
    // The same spacing slip from the server reader keeps today's behaviour: it is a difference.
    const server = await runXray(
      deps(hit(URL_OK), honestRead({ result: { value: "PA SS" } })),
    );
    expect(server.verdict).toBe("FORGED");
  });

  it("on-phone reader: an unsure value that differs gives CAN'T TELL, never FORGED", async () => {
    const phone = (over: Record<string, Partial<OcrFieldRead>>) => {
      const r = honestRead(over);
      return r.kind === "read" ? { ...r, source: "tesseract" as const } : r;
    };
    // Seen on a genuine PDF render: "7.20" read as "72.20" at tesseract confidence 80.
    const misread = await runXray(
      deps(hit(URL_OK), phone({ sgpa: { value: "72.20", confidence: 0.8 } })),
    );
    expect(misread.verdict).toBe("CANT_TELL");
    expect(misread.fields[0]).toMatchObject({
      key: "sgpa",
      result: "unreadable",
      printed: null,
    });
    // The same read from the server reader is not affected by this rule.
    const server = await runXray(
      deps(
        hit(URL_OK),
        honestRead({ sgpa: { value: "72.20", confidence: 0.8 } }),
      ),
    );
    expect(server.verdict).toBe("FORGED");
    // A sure on-phone read that differs is still a forgery.
    const sure = await runXray(
      deps(hit(URL_OK), phone({ sgpa: { value: "9.20", confidence: 0.9 } })),
    );
    expect(sure.verdict).toBe("FORGED");
  });

  it("CAN'T TELL when the reader is unavailable, and says why", async () => {
    const r = await runXray(
      deps(hit(URL_OK), { kind: "none", reason: "quota" }),
    );
    expect(r.verdict).toBe("CANT_TELL");
    expect(r.fields.every((f) => f.result === "unreadable")).toBe(true);
    expect(r.headline).toMatch(/busy/);
  });

  it("CAN'T TELL, never FORGED, when the printed text is too blurry, and the photo is not sent", async () => {
    // The reader would "read" a wrong name with full confidence from smeared text.
    const wrong = honestRead({ name: { value: "suhan", confidence: 1 } });
    const d = { ...deps(hit(URL_OK), wrong), edgeMm: () => 2.5 };
    const r = await runXray(d);
    expect(r.verdict).toBe("CANT_TELL");
    expect(d.tplAsked).toEqual([]);
    expect(r.fields).toHaveLength(MC_V1.fields.length);
    expect(r.fields.every((f) => f.result === "unreadable")).toBe(true);
    expect(r.fields.every((f) => f.printed === null)).toBe(true);
    expect(r.read).toEqual({ kind: "none", reason: "blurry" });
    expect(r.headline).toMatch(/blurry/);
  });

  it("still reads and decides when the text is sharp, or when sharpness can't be measured", async () => {
    const sharp = { ...deps(hit(URL_OK)), edgeMm: () => 0.4 };
    expect((await runXray(sharp)).verdict).toBe("GENUINE");
    expect(sharp.tplAsked).toEqual(["mc-v1"]);
    const unknown = { ...deps(hit(URL_OK)), edgeMm: () => null };
    expect((await runXray(unknown)).verdict).toBe("GENUINE");
  });

  it("NOT SEALED when there is no QR, and the photo is never sent to the reader", async () => {
    const d = deps(null);
    const r = await runXray(d);
    expect(r.verdict).toBe("NOT_SEALED");
    expect(d.tplAsked).toEqual([]);
  });

  it("NOT SEALED for a QR that is not a seal, or a seal from an unknown issuer", async () => {
    expect(
      (await runXray(deps(hit("https://example.com/hello")))).verdict,
    ).toBe("NOT_SEALED");
    const stranger = sealToUrl(
      "https://x.test",
      issueSeal({ ...PAYLOAD, kid: "nobody" }, OTHER_SECRET),
    );
    const r = await runXray(deps(hit(stranger)));
    expect(r.verdict).toBe("NOT_SEALED");
    expect(r.seal?.status).toBe("unknown-issuer");
  });

  it("FORGED when the seal is signed by the wrong key, without reading the paper or keeping its values", async () => {
    const wrongKey = sealToUrl(
      "https://x.test",
      issueSeal(PAYLOAD, OTHER_SECRET),
    ); // claims test-kid
    const d = deps(hit(wrongKey));
    const r = await runXray(d);
    expect(r.verdict).toBe("FORGED");
    expect(r.seal).toEqual({ status: "invalid", reason: expect.any(String) });
    expect(d.tplAsked).toEqual([]);
    expect(r.fields).toEqual([]);
  });

  it("FORGED when the sealed bytes were edited after signing", async () => {
    const seal = issueSeal(PAYLOAD, SECRET);
    const [m, body, sig] = seal.split(".");
    const edited = Buffer.from(body, "base64url")
      .toString("utf8")
      .replace("7.20", "9.20");
    const tampered = [
      m,
      Buffer.from(edited, "utf8").toString("base64url"),
      sig,
    ].join(".");
    expect((await runXray(deps(hit(tampered)))).verdict).toBe("FORGED");
  });

  it("CAN'T TELL (never GENUINE) for a valid seal on a layout this build doesn't know", async () => {
    const unknownTpl = sealToUrl(
      "https://x.test",
      issueSeal({ ...PAYLOAD, tpl: "mc-v9" }, SECRET),
    );
    const d = deps(hit(unknownTpl));
    const r = await runXray(d);
    expect(r.verdict).toBe("CANT_TELL");
    expect(d.tplAsked).toEqual([]);
  });

  it("asks the reader for the template id only", async () => {
    const d = deps(hit(URL_OK));
    await runXray(d);
    expect(d.tplAsked).toEqual(["mc-v1"]);
  });
});

describe("findQr", () => {
  /** Renders text as a QR with `px` pixels per module and `margin` modules of quiet zone. */
  function frame(
    text: string,
    px: number,
    margin = 4,
  ): { f: Frame; n: number } {
    const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
    const n = qr.modules.size;
    const w = (n + margin * 2) * px;
    const data = new Uint8ClampedArray(w * w * 4).fill(255);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        if (!qr.modules.get(y, x)) continue;
        for (let dy = 0; dy < px; dy++)
          for (let dx = 0; dx < px; dx++) {
            const i =
              (((y + margin) * px + dy) * w + (x + margin) * px + dx) * 4;
            data[i] = data[i + 1] = data[i + 2] = 0;
          }
      }
    return { f: { data, width: w, height: w, longSide: w, scale: 0.5 }, n };
  }

  it("decodes the seal URL and maps corners back to original-photo pixels", () => {
    const { f, n } = frame(URL_OK, 3);
    const out = findQr([f]);
    expect(out?.text).toBe(URL_OK);
    // Symbol spans modules [4, 4+n) at 3 px each, in a frame at half the original size.
    const lo = (4 * 3) / 0.5;
    const hi = ((4 + n) * 3) / 0.5;
    expect(out!.corners.topLeft.x).toBeCloseTo(lo, -1);
    expect(out!.corners.topLeft.y).toBeCloseTo(lo, -1);
    expect(out!.corners.bottomRight.x).toBeCloseTo(hi, -1);
    expect(out!.corners.bottomRight.y).toBeCloseTo(hi, -1);
  });

  it("tries the next frame when one has no QR, and returns null when none do", () => {
    const blank: Frame = {
      data: new Uint8ClampedArray(64 * 64 * 4).fill(255),
      width: 64,
      height: 64,
      longSide: 64,
      scale: 1,
    };
    const { f } = frame(URL_OK, 3);
    expect(findQr([blank, f])?.text).toBe(URL_OK);
    expect(findQr([blank])).toBeNull();
  });
});
