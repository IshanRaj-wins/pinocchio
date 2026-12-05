"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import type { ApiError } from "@/lib/contracts";

const field =
  "min-h-12 w-full rounded-[2px] border border-rule-strong bg-paper-3 px-3 text-base text-ink focus:outline-2 focus:outline-ink";
const label = "font-cond text-sm font-semibold tracking-[0.06em] uppercase";

/** Revoking one entry. Anyone sees the button; only the issuer's passcode makes it work. */
export function RevokeControl({
  sealId,
  onRevoked,
}: {
  sealId: string;
  onRevoked: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/register/revoke", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ passcode, seal_id: sealId, reason }),
      });
      if (res.ok) return onRevoked();
      const data = (await res.json().catch(() => null)) as ApiError | null;
      setError(data?.message ?? "The server could not revoke it. Try again.");
    } catch {
      setError(
        "The connection dropped. Reload the register to see whether it was revoked.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!open)
    return (
      <Button
        variant="quiet"
        onClick={() => setOpen(true)}
        aria-label={`Revoke ${sealId}`}
      >
        Revoke…
      </Button>
    );

  return (
    <form
      onSubmit={submit}
      aria-label={`Revoke ${sealId}`}
      className="flex w-full max-w-sm flex-col gap-3 border-l-2 border-caution pl-3"
    >
      <p className="text-sm text-ink-2">
        Marks {sealId} as revoked in the public register. This cannot be undone.
      </p>
      <label className="flex flex-col gap-1.5">
        <span className={label}>Console passcode</span>
        <input
          type="password"
          autoComplete="off"
          required
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          className={`${field} font-mono`}
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className={label}>Reason (shown publicly)</span>
        <input
          required
          minLength={2}
          maxLength={120}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className={field}
        />
      </label>
      {error ? (
        <p role="alert" className="bg-caution-wash px-3 py-2 text-sm">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" busy={busy}>
          Revoke permanently
        </Button>
        <Button variant="quiet" onClick={() => setOpen(false)} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
