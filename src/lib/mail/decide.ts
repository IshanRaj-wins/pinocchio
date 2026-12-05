// The Mail Seal decision table (docs/ARCHITECTURE.md section E). Pure: facts in, verdict out.
import type { MailResponse, MailSignature, MailVerdict } from "@/lib/contracts";

export interface CheckedSignature extends MailSignature {
  /** Body bytes the signature leaves out (an l= tag). Anything there could have been added later. */
  unsignedBytes: number;
}

export interface MailFacts {
  /** False when the message does not carry exactly one From address. */
  singleSender: boolean;
  fromDomain: string;
  signatures: CheckedSignature[];
  freeMailbox: boolean;
  lookalike: MailResponse["lookalike"];
  attachmentCount: number;
}

export interface Decision {
  verdict: MailVerdict;
  headline: string;
  best: CheckedSignature | null;
}

const bodyChanged = (s: MailSignature) =>
  s.comment === "body hash did not verify";
const passed = (s: MailSignature) => s.result === "pass";

function cantTellReason(s: CheckedSignature | null): string {
  if (!s) return "this email carries no DKIM signature.";
  if (s.result === "temperror") return "DNS could not be reached. Try again.";
  // mailauth says "expired" only after the signature itself has verified.
  if (s.comment === "expired")
    return "the signature matches, but the sender gave it an expiry date that has passed.";
  if (s.comment === "no key")
    return "the signing key is not in DNS (changed or removed since it was sent).";
  if (s.comment === "bad signature")
    return "the signature does not check out. A signed header was changed, or the key was replaced.";
  return `the signature could not be checked (${s.comment || s.result}).`;
}

export function decide(facts: MailFacts): Decision {
  const { signatures, fromDomain, freeMailbox, lookalike } = facts;
  const cantTell = (
    reason: string,
    best: CheckedSignature | null,
  ): Decision => ({
    verdict: "cant-tell",
    headline: `Can't tell: ${reason}`,
    best,
  });
  const changed = (best: CheckedSignature): Decision => ({
    verdict: "changed",
    headline: bodyChanged(best)
      ? "Email or attachment changed after sending."
      : "Part of this email is not covered by the signature. It may have been added after sending.",
    best,
  });

  if (!facts.singleSender)
    return cantTell("this email does not name exactly one sender.", null);

  // The sender's own signature settles it, one way or the other.
  const own = signatures.filter((s) => s.aligned);
  const ownPass = own.find((s) => passed(s) && s.unsignedBytes === 0);
  const signed = ownPass ?? own.find(passed);
  if (!ownPass) {
    const broken = own.find(bodyChanged) ?? signed;
    if (broken) return changed(broken);
    // The sender signed it and that signature can't be checked: nobody else's can stand in for it.
    if (own[0]) return cantTell(cantTellReason(own[0]), own[0]);
  }

  const others = signatures.filter((s) => !s.aligned);
  const best =
    ownPass ?? others.find((s) => passed(s) && s.unsignedBytes === 0);
  if (!best) {
    const broken = others.find(bodyChanged) ?? others.find(passed);
    if (broken) return changed(broken);
    return cantTell(cantTellReason(others[0] ?? null), others[0] ?? null);
  }

  if (lookalike)
    return {
      verdict: "lookalike",
      headline: `Careful: ${fromDomain} looks like ${lookalike.brand}. The signature is from ${best.domain}.`,
      best,
    };
  if (best.aligned && freeMailbox)
    return {
      verdict: "wrong-signer",
      headline: `Signed by ${best.domain}, not by the company.`,
      best,
    };
  if (!best.aligned)
    return {
      verdict: "wrong-signer",
      headline: `Signed by ${best.domain}, not by ${fromDomain}.`,
      best,
    };

  const what =
    facts.attachmentCount === 0
      ? "Email"
      : facts.attachmentCount === 1
        ? "Attachment"
        : "Attachments";
  return {
    verdict: "unchanged",
    headline: `Sent by ${best.domain}'s mail server. ${what} unchanged.`,
    best,
  };
}
