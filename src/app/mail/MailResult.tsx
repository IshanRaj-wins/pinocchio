"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Eye, EyeOff, TriangleAlert } from "lucide-react";
import { HashChip, PaperCard, Stamp } from "@/components/brand";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import type {
  MailAttachment,
  MailResponse,
  MailVerdict,
} from "@/lib/contracts";
import { isDemoDomain } from "@/lib/mail/demo";
import type { Verdict } from "@/lib/seal";

/** The brand stamp speaks in certificate verdicts; the sub line and the headline say what that means for mail. */
const STAMPS: Record<MailVerdict, { verdict: Verdict; sub: string }> = {
  unchanged: { verdict: "GENUINE", sub: "Unchanged since signing" },
  changed: { verdict: "FORGED", sub: "Changed after signing" },
  "wrong-signer": { verdict: "NOT_SEALED", sub: "Not the company's seal" },
  lookalike: { verdict: "CANT_TELL", sub: "Lookalike domain" },
  "cant-tell": { verdict: "CANT_TELL", sub: "Could not be checked" },
};

const size = (bytes: number) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const WHEN = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  dateStyle: "medium",
  timeStyle: "short",
});

function pdfUrl(b64: string): string {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
}

function Attachment({ file }: { file: MailAttachment }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);

  return (
    <li className="flex flex-col gap-3 border-t border-rule pt-4">
      <div className="min-w-0">
        <p className="font-medium break-all" translate="no">
          {file.filename}
        </p>
        <p className="text-sm text-ink-2">
          {size(file.size)} · {file.mime}
        </p>
      </div>
      <HashChip hex={file.sha256} label="SHA-256 of this file" compact />
      {file.b64 ? (
        <div className="flex flex-wrap items-center gap-4">
          <Button
            variant="secondary"
            onClick={() => setUrl(url ? null : pdfUrl(file.b64!))}
            aria-expanded={url !== null}
            icon={
              url ? (
                <EyeOff aria-hidden size={18} />
              ) : (
                <Eye aria-hidden size={18} />
              )
            }
          >
            {url ? "Hide PDF" : "Preview PDF"}
          </Button>
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center gap-2 underline underline-offset-4"
            >
              <ExternalLink aria-hidden size={16} />
              Open in a new tab
            </a>
          )}
        </div>
      ) : (
        <p className="text-sm text-ink-3">
          No preview: only PDFs up to 3 MB are shown.
        </p>
      )}
      {url && (
        <iframe
          src={url}
          title={`Preview of ${file.filename}`}
          className="h-[70vh] w-full border border-rule bg-paper-2"
        />
      )}
    </li>
  );
}

export function MailResult({ result }: { result: MailResponse }) {
  const stamp = STAMPS[result.verdict];
  const signed = result.best?.result === "pass" ? result.best : null;
  const bigDomain = signed?.domain ?? result.from.domain;
  const warn = result.verdict === "lookalike" || result.lookalike !== null;
  // The unsigned sample has no signature, so the sender's domain is checked too.
  const demo =
    isDemoDomain(result.from.domain) ||
    result.signatures.some((s) => isDemoDomain(s.domain));

  return (
    <div className="flex flex-col gap-6">
      <PaperCard
        form="Form M-1 · §2"
        className="flex flex-col gap-5 px-5 pt-10 pb-6"
      >
        {demo && (
          <div
            role="note"
            className="border-2 border-caution bg-caution-wash px-3 py-3"
          >
            <p className="font-cond text-lg font-semibold tracking-[0.08em] text-caution uppercase">
              Sample email · not a real company check
            </p>
            <p className="text-sm">
              Made up for this demo. The key for its .example domain is built
              into this app, not looked up in DNS. Real email is checked against
              the sender&apos;s own DNS.
            </p>
          </div>
        )}
        <div className="min-w-0">
          <p className="form-label">
            {demo && "Sample domain · "}
            {signed ? "Signed by" : "Claims to be from · not confirmed"}
          </p>
          {/* Mono, so a hyphen, a zero and an l can't be mistaken: that is the whole trick of a lookalike. */}
          <p
            className={`font-mono text-3xl leading-tight font-semibold tracking-tight break-words sm:text-5xl ${warn ? "text-caution" : "text-ink"}`}
            translate="no"
          >
            {bigDomain || "no sender"}
          </p>
        </div>
        <Stamp
          key={result.headline}
          verdict={stamp.verdict}
          sub={demo ? "Sample email only" : stamp.sub}
          className="mx-2 my-3 w-[calc(100%-1rem)] max-w-[300px] self-start"
        />
        <p className="max-w-2xl text-lg">{result.headline}</p>
        {result.lookalike && (
          <p className="flex items-start gap-2 border-l-2 border-caution bg-caution-wash px-3 py-2">
            <TriangleAlert
              aria-hidden
              size={20}
              className="mt-0.5 shrink-0 text-caution"
            />
            <span className="min-w-0 break-words">
              {result.lookalike.reason}
            </span>
          </p>
        )}
        <p className="max-w-2xl text-sm text-ink-3">
          A signature shows which domain&apos;s mail server signed this message,
          and whether it changed afterwards. It does not show that the domain
          belongs to the company you expect, or that what the message says is
          true.
        </p>
      </PaperCard>

      <PaperCard
        form="Form M-1 · §3"
        className="flex flex-col gap-4 px-5 pt-10 pb-5"
      >
        <h2 className="font-display text-2xl">The message</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {[
            [
              "From",
              result.from.name
                ? `${result.from.name} <${result.from.address}>`
                : result.from.address,
            ],
            ["Subject", result.subject || "(none)"],
            [
              "Date written in the email",
              result.date
                ? `${WHEN.format(new Date(result.date))} IST`
                : "None",
            ],
          ].map(([term, value]) => (
            <div key={term} className="min-w-0">
              <dt className="form-label">{term}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <div>
          <p className="form-label">Signatures found</p>
          {result.signatures.length === 0 ? (
            <p>None.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {result.signatures.map((s, i) => (
                <li
                  key={i}
                  className="flex min-w-0 flex-wrap items-center gap-2"
                >
                  <Chip
                    tone={s.result === "pass" ? "verified" : "caution"}
                    icon={
                      s.result === "pass" ? undefined : (
                        <TriangleAlert aria-hidden size={13} />
                      )
                    }
                  >
                    {s.result}
                  </Chip>
                  <span className="font-mono text-sm break-all">
                    d={s.domain} s={s.selector}
                  </span>
                  <span className="text-sm text-ink-2">
                    {s.aligned ? "sender's domain" : "another domain"}
                    {s.comment ? ` · ${s.comment}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </PaperCard>

      <PaperCard
        form="Form M-1 · §4"
        className="flex flex-col gap-4 px-5 pt-10 pb-5"
      >
        <h2 className="font-display text-2xl">Attachments</h2>
        {result.attachments.length === 0 ? (
          <p className="text-ink-2">This email has no attachments.</p>
        ) : (
          <>
            {!signed && (
              <p className="text-sm text-caution">
                No signature vouches for these files as they are now.
              </p>
            )}
            <ul className="flex flex-col gap-4">
              {result.attachments.map((file, i) => (
                <Attachment key={`${file.sha256}-${i}`} file={file} />
              ))}
            </ul>
          </>
        )}
      </PaperCard>
    </div>
  );
}
