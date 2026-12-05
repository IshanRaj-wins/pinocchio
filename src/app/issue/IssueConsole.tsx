"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { PaperCard, QrCode, Seal } from "@/components/brand";
import type { SignResponse } from "@/lib/contracts";
import { inputFields, MC_V1 } from "@/lib/templates";
import { PUBLIC_DOMAIN, ISSUER } from "@/lib/trust";

/** One issued certificate, as remembered on this device. The seal is public (it is in the QR). */
export interface Issued {
  id: string;
  seal: string;
  url: string;
  name: string;
  iat: string;
  registered: boolean;
  at: string; // ISO time the console received the response
}

const STORAGE_KEY = "pinocchio.issued.v1";
const MAX_REMEMBERED = 20;

const EMPTY_FIELDS: Record<string, string> = Object.fromEntries(
  inputFields(MC_V1).map((f) => [f.key, ""]),
);

function isIssued(v: unknown): v is Issued {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.seal === "string" &&
    typeof o.url === "string" &&
    typeof o.name === "string" &&
    typeof o.iat === "string" &&
    typeof o.registered === "boolean" &&
    typeof o.at === "string"
  );
}

// The list lives in localStorage. Components read the raw string through useSyncExternalStore,
// and a same-tab write announces itself with CHANGE_EVENT (the 'storage' event fires only in other tabs).
const CHANGE_EVENT = "pinocchio:issued-changed";

function subscribeIssued(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readRawIssued(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return ""; // storage blocked: the list is simply empty
  }
}

/** Parses the remembered list. A damaged entry is dropped rather than shown. */
function parseIssued(raw: string): Issued[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(isIssued).slice(0, MAX_REMEMBERED)
      : [];
  } catch {
    return [];
  }
}

/** Writes the list. False if the browser refused (full or blocked storage): the certificate is still issued. */
function saveIssued(list: Issued[]): boolean {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(list.slice(0, MAX_REMEMBERED)),
    );
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return true;
  } catch {
    return false;
  }
}

/** Opens /c in a new tab with a full load, so the console (and the typed passcode) stays as it is. */
function CertificateLink({ seal, id }: { seal: string; id: string }) {
  return (
    <a
      href={`/c#${seal}`}
      target="_blank"
      rel="noopener"
      aria-label={`Print certificate ${id} (opens in a new tab)`}
      className="inline-flex min-h-12 items-center font-medium underline decoration-1 underline-offset-4 hover:decoration-2"
    >
      Print certificate
    </a>
  );
}

/** The issue date the server writes into the seal: today on the college's calendar (India). */
function todayInIndia(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function errorFor(status: number, message: string | undefined): string {
  if (status === 401) return "Wrong passcode. Nothing was issued.";
  if (status === 400)
    return message ?? "Check the fields and try again. Nothing was issued.";
  if (status === 429)
    return "Too many attempts from this network. Wait a minute, then try again.";
  return "The server could not issue this certificate. Nothing was listed. Try again.";
}

export function IssueConsole() {
  const [passcode, setPasscode] = useState("");
  const [fields, setFields] = useState<Record<string, string>>(EMPTY_FIELDS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<Issued | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Server render and first client render both see an empty list; the device's list follows on mount.
  const raw = useSyncExternalStore(subscribeIssued, readRawIssued, () => "");
  const recent = useMemo(() => parseIssued(raw), [raw]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setIssued(null);
    setNotice(null);
    try {
      const res = await fetch("/api/sign", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ passcode, tpl: "mc-v1", fields }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const message =
          data &&
          typeof data === "object" &&
          "message" in data &&
          typeof data.message === "string"
            ? data.message
            : undefined;
        setError(errorFor(res.status, message));
        return;
      }
      const body = data as SignResponse;
      const entry: Issued = {
        id: body.id,
        seal: body.seal,
        url: body.url,
        name: fields.name.trim(),
        iat: todayInIndia(),
        registered: body.registered,
        at: new Date().toISOString(),
      };
      const next = [entry, ...recent.filter((r) => r.id !== entry.id)].slice(
        0,
        MAX_REMEMBERED,
      );
      setNotice(
        saveIssued(next)
          ? null
          : "This browser would not remember the list. The certificate is still issued and listed.",
      );
      setIssued(entry);
      setFields(EMPTY_FIELDS);
    } catch {
      setError(
        "The connection dropped, so we do not know if the certificate was issued. Check the register before you issue again, so no number is used twice.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="font-cond text-xs font-semibold uppercase tracking-[0.12em] text-ink-2">
          Form P-1 · Issuer console
        </p>
        <h1 className="font-display text-4xl leading-tight">
          Issue a statement of grades
        </h1>
        <p className="text-ink-2">
          Every certificate is signed on the server with the college key and
          listed in the public register. The printed page carries a QR code that
          opens the check at {PUBLIC_DOMAIN}.
        </p>
      </header>

      <PaperCard form="Form P-1 · §1" className="px-5 pt-10 pb-5">
        <form
          onSubmit={submit}
          className="flex flex-col gap-5"
          aria-label="Issue a certificate"
        >
          <label className="flex flex-col gap-1.5">
            <span className="font-cond text-sm font-semibold uppercase tracking-[0.06em]">
              Console passcode
            </span>
            <input
              type="password"
              name="passcode"
              autoComplete="off"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              className="min-h-12 rounded-[2px] border border-rule-strong bg-paper-3 px-3 font-mono text-base text-ink focus:outline-2 focus:outline-ink"
            />
          </label>

          {inputFields(MC_V1).map((f) => (
            <label key={f.key} className="flex flex-col gap-1.5">
              <span className="font-cond text-sm font-semibold uppercase tracking-[0.06em]">
                {f.label}
              </span>
              <input
                name={f.key}
                required
                maxLength={f.input?.maxLen}
                placeholder={f.input?.example}
                value={fields[f.key] ?? ""}
                onChange={(e) =>
                  setFields((prev) => ({ ...prev, [f.key]: e.target.value }))
                }
                className="min-h-12 rounded-[2px] border border-rule-strong bg-paper-3 px-3 text-base text-ink focus:outline-2 focus:outline-ink"
              />
              {f.input?.hint ? (
                <span className="text-sm text-ink-3">{f.input.hint}</span>
              ) : null}
            </label>
          ))}

          {error ? (
            <p
              role="alert"
              className="border-l-2 border-caution bg-caution-wash px-3 py-2 text-ink"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" busy={busy}>
              {busy ? "Signing…" : "Sign and list"}
            </Button>
            <span className="text-sm text-ink-3">
              The server signs and lists the certificate. It is not sent
              anywhere else.
            </span>
          </div>
        </form>
      </PaperCard>

      {issued ? (
        <PaperCard
          form="Form P-1 · §2"
          aria-live="polite"
          className="px-5 pt-10 pb-5"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="flex shrink-0 flex-col items-center gap-2">
              {/* The padding keeps the QR's quiet zone (drawn outside its box) clear. */}
              <div className="p-4">
                <QrCode
                  value={issued.url}
                  size={224}
                  label={`QR code for ${issued.id}`}
                />
              </div>
              <p className="max-w-64 text-center text-sm text-ink-2">
                Verify only at {PUBLIC_DOMAIN}
              </p>
              <Seal
                seed={issued.id}
                size={96}
                label={`Seal emblem for ${issued.id}`}
                kid={ISSUER.kid}
              />
            </div>
            <div className="flex min-w-0 flex-col gap-3">
              <p className="font-display text-2xl">{issued.name}</p>
              <p className="font-mono text-sm">{issued.id}</p>
              <div>
                {issued.registered ? (
                  <Chip tone="verified">Listed in the register</Chip>
                ) : (
                  <Chip tone="caution">Not listed in the register</Chip>
                )}
              </div>
              {notice ? <p className="text-sm text-caution">{notice}</p> : null}
              <CertificateLink seal={issued.seal} id={issued.id} />
            </div>
          </div>
        </PaperCard>
      ) : null}

      <section aria-labelledby="recent-heading" className="flex flex-col gap-3">
        <h2
          id="recent-heading"
          className="font-cond text-sm font-semibold uppercase tracking-[0.08em] text-ink-2"
        >
          Recently issued on this device
        </h2>
        {recent.length === 0 ? (
          <p className="text-ink-3">Nothing issued from this device yet.</p>
        ) : (
          <ul className="divide-y divide-rule border-y border-rule">
            {recent.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <span className="min-w-0">
                  <span className="font-mono text-sm">{r.id}</span>
                  <span className="ml-3 text-ink-2">{r.name}</span>
                  <span className="ml-3 text-sm text-ink-3">{r.iat}</span>
                </span>
                <span className="flex items-center gap-4">
                  {r.registered ? (
                    <Chip tone="verified">Listed</Chip>
                  ) : (
                    <Chip tone="caution">Not listed</Chip>
                  )}
                  <CertificateLink seal={r.seal} id={r.id} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
