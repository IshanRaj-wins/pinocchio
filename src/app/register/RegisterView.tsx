"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { Ban, Check, Link2, RotateCw, X } from "lucide-react";
import { HashChip, PaperCard } from "@/components/brand";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import type { RegisterEntry, RegisterSnapshot } from "@/lib/contracts";
import { verifyChain, type ChainReport, type LinkCheck } from "@/lib/register";
import { RevokeControl } from "./RevokeControl";

type Load =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; snapshot: RegisterSnapshot };

/** The whole register. There is no per-certificate request, by design. */
async function fetchSnapshot(): Promise<Load> {
  try {
    const res = await fetch("/api/register", { cache: "no-store" });
    if (!res.ok) return { status: "error" };
    const data = (await res.json()) as RegisterSnapshot;
    if (!Array.isArray(data?.entries)) return { status: "error" };
    return { status: "ready", snapshot: data };
  } catch {
    return { status: "error" };
  }
}

const WHEN = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
const when = (iso: string) => `${WHEN.format(new Date(iso))} IST`;

/** Rows light up one after another once checked. Capped, so a long register doesn't crawl. */
const stagger = (i: number) =>
  ({ "--delay": `${Math.min(i, 12) * 90}ms` }) as CSSProperties;
const RISE =
  "animate-rise [animation-delay:var(--delay)] motion-reduce:[animation-delay:0ms]";

/** The join between a row and the one before it: this row carries that row's hash. */
function ChainLink({
  entry,
  previous,
  check,
  index,
}: {
  entry: RegisterEntry;
  previous: RegisterEntry | undefined;
  check: LinkCheck | undefined;
  index: number;
}) {
  const from = previous ? `entry #${previous.seq}` : "the start (64 zeros)";
  return (
    <div className="flex items-stretch gap-3 pl-6">
      <span aria-hidden className="w-px bg-rule-strong" />
      <p
        key={check ? "checked" : "unchecked"}
        style={stagger(index)}
        className={`flex min-w-0 flex-wrap items-center gap-x-2 py-2.5 text-sm text-ink-2 ${check ? RISE : ""}`}
      >
        {!check ? (
          <Link2 aria-hidden size={16} strokeWidth={1.75} />
        ) : check.linkOk ? (
          <Check
            aria-hidden
            size={16}
            strokeWidth={2.5}
            className="text-verified"
          />
        ) : (
          <X aria-hidden size={16} strokeWidth={2.5} className="text-caution" />
        )}
        {check && (
          <span
            className={`font-medium ${check.linkOk ? "text-verified" : "text-caution"}`}
          >
            {check.linkOk ? "Link ✓" : "Link broken"}
          </span>
        )}
        <span>carries the hash of {from}</span>
        <span className="font-mono text-xs break-all text-ink-3">
          {entry.prev_hash.slice(0, 8)}…
        </span>
      </p>
    </div>
  );
}

function Row({
  entry,
  check,
  index,
  onRevoked,
}: {
  entry: RegisterEntry;
  check: LinkCheck | undefined;
  index: number;
  onRevoked: () => void;
}) {
  return (
    <PaperCard className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr]">
      <div className="flex min-w-0 flex-col items-start gap-1.5 sm:col-span-2 lg:col-span-1">
        <p className="font-mono text-base font-medium">
          <span className="mr-2 text-ink-3">#{entry.seq}</span>
          {entry.seal_id}
        </p>
        <p className="text-sm text-ink-2">{when(entry.issued_at)}</p>
        <p className="font-mono text-xs text-ink-3">Key {entry.kid}</p>
        {entry.revoked_at ? (
          <>
            <Chip tone="void" icon={<Ban aria-hidden size={13} />}>
              Revoked
            </Chip>
            <p className="text-sm text-ink-2">
              {when(entry.revoked_at)}
              {entry.revoke_reason ? ` · ${entry.revoke_reason}` : ""}
            </p>
          </>
        ) : (
          <>
            <Chip tone="neutral">Listed</Chip>
            <RevokeControl sealId={entry.seal_id} onRevoked={onRevoked} />
          </>
        )}
        {check && (
          <p style={stagger(index)} className={RISE}>
            <Chip
              tone={check.hashOk ? "verified" : "caution"}
              icon={
                check.hashOk ? (
                  <Check aria-hidden size={13} strokeWidth={2.5} />
                ) : (
                  <X aria-hidden size={13} strokeWidth={2.5} />
                )
              }
            >
              {check.hashOk
                ? "Entry hash recomputes ✓"
                : "Entry hash does not match"}
            </Chip>
          </p>
        )}
      </div>
      <HashChip hex={entry.payload_hash} label="Sealed fields hash" compact />
      <HashChip hex={entry.entry_hash} label="Entry hash" compact />
    </PaperCard>
  );
}

/** One sentence for the whole check, naming the first thing that failed. */
function summary(snapshot: RegisterSnapshot, report: ChainReport): string {
  if (report.ok) {
    return snapshot.count === 1
      ? "The 1 entry recomputes and starts at the beginning of the chain."
      : `All ${snapshot.count} entries recompute and every link holds.`;
  }
  const bad = report.links.find((l) => !l.linkOk || !l.hashOk);
  if (bad) {
    return `The chain breaks at entry #${bad.seq}: ${bad.linkOk ? "its contents do not match its hash" : "it does not follow the entry before it"}.`;
  }
  return "The head or the entry count does not match the list. Reload and check again.";
}

export function RegisterView() {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [report, setReport] = useState<ChainReport | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyFailed, setVerifyFailed] = useState(false);

  useEffect(() => {
    let current = true;
    void fetchSnapshot().then((next) => {
      if (current) setLoad(next);
    });
    return () => {
      current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    setLoad({ status: "loading" });
    setReport(null);
    setVerifyFailed(false);
    setLoad(await fetchSnapshot());
  }, []);

  async function verify(snapshot: RegisterSnapshot) {
    setVerifying(true);
    setReport(null);
    setVerifyFailed(false);
    try {
      setReport(await verifyChain(snapshot));
    } catch {
      setVerifyFailed(true);
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="mx-auto mt-8 flex w-full max-w-5xl flex-col gap-8 px-5 sm:px-8">
      <header className="flex max-w-2xl flex-col gap-2">
        <p className="font-cond text-xs font-semibold tracking-[0.12em] text-ink-2 uppercase">
          Form R-1 · Public register
        </p>
        <h1 className="font-display text-4xl leading-tight">
          Every certificate, in order
        </h1>
        <p className="text-ink-2">
          Each entry carries the hash of the one before it. No names are listed:
          only the certificate number, the key, the time and a hash of the
          sealed fields. This page downloads the whole list, so the server is
          never asked about one certificate.
        </p>
      </header>

      {load.status === "loading" && (
        <div role="status" className="flex flex-col gap-3">
          <p className="text-ink-2">Fetching the register…</p>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              aria-hidden
              className="hatch h-24 border border-rule text-rule"
            />
          ))}
        </div>
      )}

      {load.status === "error" && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 border-l-2 border-caution bg-caution-wash px-4 py-3"
        >
          <p>
            The register could not be loaded. Nothing is known about any entry
            until it loads.
          </p>
          <Button
            variant="secondary"
            onClick={reload}
            icon={<RotateCw aria-hidden size={18} />}
          >
            Try again
          </Button>
        </div>
      )}

      {load.status === "ready" && (
        <>
          <PaperCard
            form="Form R-1 · §1"
            className="flex flex-col gap-5 px-5 pt-10 pb-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div>
                <p className="form-label">Entries</p>
                <p className="font-display text-3xl">{load.snapshot.count}</p>
                <p className="text-sm text-ink-3">
                  Fetched {when(load.snapshot.generated_at)}
                </p>
              </div>
              <HashChip
                hex={load.snapshot.head}
                label="Head of the chain"
                compact
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                onClick={() => verify(load.snapshot)}
                busy={verifying}
                disabled={load.snapshot.count === 0}
                icon={<Link2 aria-hidden size={18} />}
              >
                Verify chain
              </Button>
              <Button
                variant="secondary"
                onClick={reload}
                icon={<RotateCw aria-hidden size={18} />}
              >
                Reload
              </Button>
            </div>
            <div aria-live="polite" className="empty:-mt-5">
              {report && (
                <p
                  className={`flex items-start gap-2 border-l-2 px-3 py-2 ${report.ok ? "border-verified bg-verified-wash" : "border-caution bg-caution-wash"}`}
                >
                  {report.ok ? (
                    <Check
                      aria-hidden
                      size={20}
                      strokeWidth={2.5}
                      className="mt-0.5 shrink-0 text-verified"
                    />
                  ) : (
                    <X
                      aria-hidden
                      size={20}
                      strokeWidth={2.5}
                      className="mt-0.5 shrink-0 text-caution"
                    />
                  )}
                  <span>{summary(load.snapshot, report)}</span>
                </p>
              )}
              {verifyFailed && (
                <p className="border-l-2 border-caution bg-caution-wash px-3 py-2">
                  This browser could not compute the hashes. Open the page over
                  https and try again.
                </p>
              )}
            </div>
            <p className="max-w-2xl text-sm text-ink-3">
              The check runs on this device. An entry edited, removed from the
              middle or moved breaks it. It cannot show that nobody rebuilt the
              whole list or cut off the newest entries: for that, save the head
              hash and compare it later. Revocation marks are not part of the
              hashes.
            </p>
          </PaperCard>

          {load.snapshot.count === 0 ? (
            <p className="text-ink-2">
              Nothing has been listed yet. The first certificate issued will
              appear here.
            </p>
          ) : (
            <ol aria-label="Register entries, oldest first">
              {load.snapshot.entries.map((entry, i) => (
                <li key={entry.seq}>
                  <ChainLink
                    entry={entry}
                    previous={load.snapshot.entries[i - 1]}
                    check={report?.links[i]}
                    index={i}
                  />
                  <Row
                    entry={entry}
                    check={report?.links[i]}
                    index={i}
                    onRevoked={reload}
                  />
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}
