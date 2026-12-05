// Mail Seal: DKIM-verify a raw .eml and pull out what the person needs to see. Node runtime only.
// The message is held in memory for the length of the request and never stored or logged.
import "server-only";
import { createHash } from "node:crypto";
import { resolve } from "node:dns/promises";
import { dkimVerify } from "mailauth";
import { simpleParser, type Attachment } from "mailparser";
import type { MailAttachment, MailResponse } from "@/lib/contracts";
import { decide, type CheckedSignature } from "./decide";
import { isDemoDomain } from "./demo";
import { DEMO_DNS } from "./demo-keys";
import { findLookalike, isFreeMailbox, registrableDomain } from "./lookalike";

/** DNS lookup in mailauth's shape. Production leaves it out and gets real DNS; tests pass a fake. */
export type Resolver = (name: string, rr: string) => Promise<string[][]>;

/** Real DNS, except for the sample emails' reserved .example names, which DNS can never hold. */
const appResolver: Resolver = async (name, rr) => {
  if (rr === "TXT" && Object.hasOwn(DEMO_DNS, name)) return [[DEMO_DNS[name]]];
  return (await resolve(name, rr)) as string[][];
};

export class NotAnEmail extends Error {
  constructor() {
    super("not an email");
    this.name = "NotAnEmail";
  }
}

/** PDF bytes sent back for preview, all attachments together. Keeps the reply under Vercel's 4.5 MB. */
const PREVIEW_BUDGET = 3 * 1024 * 1024;
const MAX_SIGNATURES = 10;

const domainOf = (address: string): string =>
  address
    .slice(address.lastIndexOf("@") + 1)
    .toLowerCase()
    .replace(/\.$/, "");

/** The signing domain is the From domain, or a parent of it that its owner registered. */
export function isAligned(signingDomain: string, fromDomain: string): boolean {
  if (!signingDomain || !fromDomain) return false;
  if (signingDomain === fromDomain) return true;
  return (
    fromDomain.endsWith(`.${signingDomain}`) &&
    signingDomain.length >= registrableDomain(fromDomain).length
  );
}

function describeAttachments(list: Attachment[]): MailAttachment[] {
  let budget = PREVIEW_BUDGET;
  return list.map((a, i) => {
    const out: MailAttachment = {
      filename: a.filename ?? `attachment-${i + 1}`,
      mime: a.contentType,
      size: a.content.length,
      sha256: createHash("sha256").update(a.content).digest("hex"),
    };
    // Judged by the first bytes, not the declared type: only a real PDF is handed to the viewer.
    const isPdf = a.content.subarray(0, 5).toString("latin1") === "%PDF-";
    if (isPdf && a.content.length <= budget) {
      budget -= a.content.length;
      out.b64 = a.content.toString("base64");
    }
    return out;
  });
}

export async function verifyMail(
  raw: Buffer,
  options: { resolver?: Resolver } = {},
): Promise<MailResponse> {
  const dkim = await dkimVerify(raw, {
    resolver: options.resolver ?? appResolver,
    maxSignatures: MAX_SIGNATURES,
  });
  if (!dkim.fromFields) throw new NotAnEmail();
  const mail = await simpleParser(raw);

  // The address DKIM saw is the one judged, so the verdict and the screen can't name different senders.
  const singleSender = dkim.fromFields === 1 && dkim.headerFrom.length === 1;
  const address = dkim.headerFrom[0] ?? "";
  const fromDomain = address.includes("@") ? domainOf(address) : "";

  const signatures: CheckedSignature[] = dkim.results
    .filter((r) => r.signingDomain)
    .map((r) => {
      const domain = (r.signingDomain ?? "").toLowerCase();
      return {
        result: r.status.result,
        domain,
        selector: r.selector ?? "",
        comment: r.status.comment || "",
        aligned: singleSender && isAligned(domain, fromDomain),
        unsignedBytes: r.status.underSized ?? 0,
      };
    });

  const attachments = describeAttachments(mail.attachments);
  const freeMailbox = isFreeMailbox(fromDomain);
  const lookalike = findLookalike(fromDomain);
  const decision = decide({
    singleSender,
    fromDomain,
    signatures,
    freeMailbox,
    lookalike,
    attachmentCount: attachments.length,
  });

  // No mail server sent a sample, so its pass must not be worded as if one had.
  const samplePass =
    decision.verdict === "unchanged" && isDemoDomain(decision.best!.domain);
  const headline = samplePass
    ? `Sample only, not a real company. The sample signature from ${decision.best!.domain} checks out and nothing changed since.`
    : decision.headline;

  const publicShape = ({
    result,
    domain,
    selector,
    comment,
    aligned,
  }: CheckedSignature) => ({ result, domain, selector, comment, aligned });

  return {
    verdict: decision.verdict,
    headline,
    from: {
      address,
      domain: fromDomain,
      name: mail.from?.value[0]?.name ?? "",
    },
    subject: mail.subject ?? "",
    date: mail.date ? mail.date.toISOString() : null,
    signatures: signatures.map(publicShape),
    best: decision.best ? publicShape(decision.best) : null,
    freeMailbox,
    lookalike,
    attachments,
  };
}
