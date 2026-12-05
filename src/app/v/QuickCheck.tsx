"use client";

import { useSyncExternalStore } from "react";
import { ScanLine, ShieldCheck } from "lucide-react";
import { HashChip, PaperCard, Stamp } from "@/components/brand";
import { ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { verifySeal, type VerifyResult } from "@/lib/seal";
import { getTemplate, sealedValue } from "@/lib/templates";
import { TRUSTED_KEYS, keyFingerprint } from "@/lib/trust";

// Quick Check reads the seal from the URL #fragment (browsers never send it to a server) and checks
// the signature on this device. No fetch, no register lookup: rule 5 in CLAUDE.md.

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
function readHash(): string {
  const raw = window.location.hash.replace(/^#/, "");
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw; // a broken %-escape: verifySeal will call it malformed
  }
}
const noHashOnServer = () => null;

export function QuickCheck() {
  const seal = useSyncExternalStore(subscribe, readHash, noHashOnServer);

  if (seal === null) {
    return (
      <Shell>
        <p className="form-label">Checking the seal on this device…</p>
      </Shell>
    );
  }
  if (seal === "") return <NoSeal />;
  return <Checked result={verifySeal(seal, TRUSTED_KEYS)} />;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-10 sm:px-8 sm:pt-14">
      {children}
    </div>
  );
}

function Privacy() {
  return (
    <p className="mt-8 max-w-[60ch] text-sm leading-relaxed text-ink-3">
      Checked on this device. The seal is the part of the link after{" "}
      <span className="font-mono">#</span>, which browsers never send to a
      server, so nobody learns which certificate you looked at. The public
      register isn&rsquo;t checked on this screen.
    </p>
  );
}

function NoSeal() {
  return (
    <Shell>
      <h1 className="font-display text-5xl leading-[0.95] font-medium tracking-tight">
        No seal in this link.
      </h1>
      <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-ink-2">
        Point your phone camera at the QR code printed on the certificate, or
        take one photo of the whole page with X-Ray and Pinocchio compares every
        printed field for you.
      </p>
      <div className="mt-8">
        <ButtonLink href="/xray" icon={<ScanLine aria-hidden size={18} />}>
          Check a paper with X-Ray
        </ButtonLink>
      </div>
      <Privacy />
    </Shell>
  );
}

function Checked({ result }: { result: VerifyResult }) {
  if (result.status !== "valid" || !result.payload) {
    const forged = result.status === "invalid";
    return (
      <Shell>
        <Stamp
          verdict={forged ? "FORGED" : "NOT_SEALED"}
          sub={
            forged
              ? "The seal was changed"
              : result.status === "unknown-issuer"
                ? "Unknown issuer"
                : "Not a Pinocchio seal"
          }
          className="w-full max-w-[340px]"
        />
        <h1 className="mt-8 font-display text-4xl leading-tight font-medium tracking-tight">
          {forged
            ? "Don't trust this certificate."
            : result.status === "unknown-issuer"
              ? "Signed by an issuer Pinocchio doesn't know."
              : "This link doesn't hold a valid seal."}
        </h1>
        <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-ink-2">
          {forged
            ? "The data in this seal was edited after it was signed, or it was signed with a key that isn't the issuer's. Nothing in it can be relied on, so it isn't shown."
            : result.status === "unknown-issuer"
              ? "The signature may be fine, but its key isn't one we pinned for any issuer, so we can't say who made it."
              : "The link may be cut short. Scan the QR again, or take one photo of the whole page with X-Ray."}
        </p>
        <div className="mt-8">
          <ButtonLink href="/xray" variant="secondary">
            Check the paper with X-Ray
          </ButtonLink>
        </div>
        <Privacy />
      </Shell>
    );
  }

  const p = result.payload;
  const tpl = getTemplate(p.tpl);
  const rows = tpl
    ? tpl.fields.map((f) => ({
        key: f.key,
        label: f.label,
        value: sealedValue(p, f),
      }))
    : Object.entries(p.f).map(([k, v]) => ({ key: k, label: k, value: v }));
  const fp = keyFingerprint(p.kid);

  return (
    <Shell>
      <Chip tone="verified" icon={<ShieldCheck aria-hidden size={14} />}>
        Signature valid · key pinned
      </Chip>
      <h1 className="mt-5 font-display text-[clamp(2.4rem,8vw,3.6rem)] leading-[0.95] font-medium tracking-tight">
        What the issuer sealed
      </h1>
      <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-ink-2">
        Hold this next to the paper. Every line must match exactly. If one
        doesn&rsquo;t, the paper was changed after it was sealed.
      </p>

      <PaperCard
        form={`Form V-1 · ${p.id}`}
        grain={false}
        className="mt-8 px-5 pt-9 pb-5 sm:px-8"
      >
        <p className="form-label">Issued by</p>
        <p className="mt-1 font-display text-2xl leading-tight">{p.iss}</p>
        {tpl && <p className="mt-1 text-sm text-ink-3">{tpl.title}</p>}

        <dl className="mt-6 border-t border-rule">
          {rows.map((r) => (
            <div
              key={r.key}
              className="grid grid-cols-[minmax(6.5rem,0.7fr)_minmax(0,1.6fr)] items-baseline gap-x-4 border-b border-rule py-3"
            >
              <dt className="form-label">{r.label}</dt>
              <dd
                className="min-w-0 text-lg font-semibold break-words text-ink"
                translate="no"
              >
                {r.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="form-label">Key ID</p>
            <p className="font-mono text-sm text-ink" translate="no">
              {p.kid}
            </p>
          </div>
          {fp && <HashChip hex={fp} label="Key fingerprint" />}
        </div>
      </PaperCard>

      <div className="perforation mt-10" />

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
        <ButtonLink href="/xray" icon={<ScanLine aria-hidden size={18} />}>
          Compare the paper with X-Ray
        </ButtonLink>
        <p className="max-w-[40ch] text-sm text-ink-2">
          One photo of the page: Pinocchio reads each printed field and marks
          any that differ from the seal.
        </p>
      </div>

      <p className="mt-8 max-w-[60ch] text-sm leading-relaxed text-ink-2">
        A valid seal shows who issued this record and that nobody altered it. It
        doesn&rsquo;t prove the paper in your hand is the original: a clean
        photocopy carries the same seal.
      </p>
      <Privacy />
    </Shell>
  );
}
