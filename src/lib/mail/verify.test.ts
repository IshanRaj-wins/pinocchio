// Offline DKIM tests, built like reference/dkim-test.mjs: a throwaway RSA key and a fake DNS resolver.
import { createHash, generateKeyPairSync } from "node:crypto";
import { dkimSign } from "mailauth";
import { describe, expect, it } from "vitest";
import { NotAnEmail, verifyMail, type Resolver } from "./verify";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});
const PEM = privateKey.export({ type: "pkcs8", format: "pem" }) as string;
const PUB = publicKey
  .export({ type: "spki", format: "der" })
  .toString("base64");
const SELECTOR = "mail2026";

/** Fake DNS: our test key exists under every domain listed here. */
function dns(...domains: string[]): Resolver {
  return async (name, rr) => {
    if (
      rr === "TXT" &&
      domains.some((d) => name === `${SELECTOR}._domainkey.${d}`)
    )
      return [[`v=DKIM1; k=rsa; p=${PUB}`]];
    throw Object.assign(new Error("not found"), { code: "ENOTFOUND" });
  };
}

const PDF = Buffer.from("%PDF-1.4\n% Offer letter: CTC 6,00,000 INR\n%%EOF\n");

function message(from: string, body = PDF): string {
  return [
    `From: HR <${from}>`,
    "To: student@example.org",
    "Subject: Your offer letter",
    "Date: Thu, 03 Dec 2026 10:00:00 +0530",
    "Message-ID: <offer-1@example.org>",
    "MIME-Version: 1.0",
    'Content-Type: multipart/mixed; boundary="B"',
    "",
    "--B",
    "Content-Type: text/plain; charset=utf-8",
    "",
    "Please find your offer letter attached.",
    "",
    "--B",
    'Content-Type: application/pdf; name="offer.pdf"',
    "Content-Transfer-Encoding: base64",
    'Content-Disposition: attachment; filename="offer.pdf"',
    "",
    body.toString("base64"),
    "",
    "--B--",
    "",
  ].join("\r\n");
}

async function sign(
  raw: string,
  signingDomain: string,
  extra: { maxBodyLength?: number } = {},
): Promise<string> {
  const signed = await dkimSign(raw, {
    canonicalization: "relaxed/relaxed",
    signatureData: [
      { signingDomain, selector: SELECTOR, privateKey: PEM, ...extra },
    ],
  });
  return signed.signatures + raw;
}

const check = (eml: string, resolver: Resolver) =>
  verifyMail(Buffer.from(eml), { resolver });

const DOMAIN = "acme-hr.example";
const signedOffer = () => sign(message(`hr@${DOMAIN}`), DOMAIN);
const forge = (eml: string) =>
  eml.replace(
    PDF.toString("base64"),
    Buffer.from(PDF.toString().replace("6,00,000", "9,00,000")).toString(
      "base64",
    ),
  );

describe("verifyMail", () => {
  it("says in plain words when the sender's signature has passed its expiry date", async () => {
    const day = 24 * 60 * 60 * 1000;
    const signTime = new Date(Date.now() - 10 * day);
    const expires = new Date(Date.now() - 3 * day);
    const signed = await dkimSign(message(`hr@${DOMAIN}`), {
      canonicalization: "relaxed/relaxed",
      signTime,
      expires,
      signatureData: [
        { signingDomain: DOMAIN, selector: SELECTOR, privateKey: PEM },
      ],
    });
    const eml = signed.signatures + message(`hr@${DOMAIN}`);
    const r = await check(eml, dns(DOMAIN));
    expect(r.verdict).toBe("cant-tell");
    expect(r.headline).toBe(
      "Can't tell: the signature matches, but the sender gave it an expiry date that has passed.",
    );
    // An edit still shows, however old the signature is.
    expect((await check(forge(eml), dns(DOMAIN))).verdict).toBe("changed");
  });

  it("passes a genuine email signed by the From domain", async () => {
    const r = await check(await signedOffer(), dns(DOMAIN));
    expect(r.verdict).toBe("unchanged");
    expect(r.headline).toBe(
      `Sent by ${DOMAIN}'s mail server. Attachment unchanged.`,
    );
    expect(r.from).toEqual({
      address: `hr@${DOMAIN}`,
      domain: DOMAIN,
      name: "HR",
    });
    expect(r.subject).toBe("Your offer letter");
    expect(r.date).toBe("2026-12-03T04:30:00.000Z");
    expect(r.best).toMatchObject({
      result: "pass",
      domain: DOMAIN,
      selector: SELECTOR,
      aligned: true,
    });
    expect(r.freeMailbox).toBe(false);
    expect(r.lookalike).toBeNull();
  });

  it("returns each attachment with its hash and, for a PDF, its bytes", async () => {
    const r = await check(await signedOffer(), dns(DOMAIN));
    expect(r.attachments).toEqual([
      {
        filename: "offer.pdf",
        mime: "application/pdf",
        size: PDF.length,
        sha256: createHash("sha256").update(PDF).digest("hex"),
        b64: PDF.toString("base64"),
      },
    ]);
  });

  it("does not send back bytes that only claim to be a PDF", async () => {
    const html = Buffer.from("<script>alert(1)</script>");
    const eml = await sign(message(`hr@${DOMAIN}`, html), DOMAIN);
    const r = await check(eml, dns(DOMAIN));
    expect(r.attachments[0].b64).toBeUndefined();
  });

  it("reports an attachment edited after sending", async () => {
    const r = await check(forge(await signedOffer()), dns(DOMAIN));
    expect(r.verdict).toBe("changed");
    expect(r.headline).toBe("Email or attachment changed after sending.");
    expect(r.best?.comment).toBe("body hash did not verify");
  });

  it("still reports the edit when the editor adds a passing signature of their own", async () => {
    const forged = forge(await signedOffer());
    const resigned = await sign(forged, "attacker.example");
    const r = await check(resigned, dns(DOMAIN, "attacker.example"));
    expect(r.verdict).toBe("changed");
    expect(r.best?.domain).toBe(DOMAIN);
  });

  it("does not call text appended outside an l= signature unchanged", async () => {
    const eml = await sign(message(`hr@${DOMAIN}`), DOMAIN, {
      maxBodyLength: 40,
    });
    const r = await check(eml, dns(DOMAIN));
    expect(r.verdict).toBe("changed");
    expect(r.headline).toMatch(/not covered/);
  });

  it("names the free mailbox that signed", async () => {
    const eml = await sign(message("infosys.hr@gmail.com"), "gmail.com");
    const r = await check(eml, dns("gmail.com"));
    expect(r.verdict).toBe("wrong-signer");
    expect(r.headline).toBe("Signed by gmail.com, not by the company.");
    expect(r.freeMailbox).toBe(true);
  });

  it("flags a lookalike domain even though its signature passes", async () => {
    const d = "infosys-careers.co";
    const r = await check(await sign(message(`hr@${d}`), d), dns(d));
    expect(r.verdict).toBe("lookalike");
    expect(r.lookalike?.brand).toBe("infosys");
    expect(r.best).toMatchObject({ result: "pass", domain: d });
  });

  it("does not accept another domain's signature for the sender", async () => {
    const eml = await sign(message(`hr@${DOMAIN}`), "bulk-sender.example");
    const r = await check(eml, dns("bulk-sender.example"));
    expect(r.verdict).toBe("wrong-signer");
    expect(r.headline).toBe(`Signed by bulk-sender.example, not by ${DOMAIN}.`);
    expect(r.best?.aligned).toBe(false);
  });

  it("counts a parent domain's signature as the sender's", async () => {
    const eml = await sign(message(`hr@careers.${DOMAIN}`), DOMAIN);
    const r = await check(eml, dns(DOMAIN));
    expect(r.verdict).toBe("unchanged");
    expect(r.best?.aligned).toBe(true);
  });

  it("can't tell without a signature", async () => {
    const r = await check(message(`hr@${DOMAIN}`), dns());
    expect(r.verdict).toBe("cant-tell");
    expect(r.headline).toMatch(/no DKIM signature/);
    expect(r.signatures).toEqual([]);
    expect(r.best).toBeNull();
  });

  it("can't tell when the key has left DNS", async () => {
    const r = await check(await signedOffer(), dns());
    expect(r.verdict).toBe("cant-tell");
    expect(r.headline).toMatch(/not in DNS/);
  });

  it("can't tell when DNS fails", async () => {
    const down: Resolver = async () => {
      throw Object.assign(new Error("down"), { code: "ESERVFAIL" });
    };
    const r = await check(await signedOffer(), down);
    expect(r.verdict).toBe("cant-tell");
    expect(r.headline).toMatch(/DNS could not be reached/);
  });

  it("can't tell when a signed header no longer matches the signature", async () => {
    const eml = (await signedOffer()).replace(
      "Subject: Your offer letter",
      "Subject: Your revised offer letter",
    );
    const r = await check(eml, dns(DOMAIN));
    expect(r.verdict).toBe("cant-tell");
    expect(r.headline).toMatch(/does not check out/);
  });

  it("can't tell when a second From line was added", async () => {
    const eml = `From: CEO <ceo@bigco.example>\r\n${await signedOffer()}`;
    const r = await check(eml, dns(DOMAIN));
    expect(r.verdict).toBe("cant-tell");
    expect(r.headline).toMatch(/exactly one sender/);
  });

  it("rejects a file that is not an email", async () => {
    await expect(check("just some text", dns())).rejects.toBeInstanceOf(
      NotAnEmail,
    );
  });
});
