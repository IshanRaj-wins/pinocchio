"use client";

import { useRef, useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DropZone, type DropZoneState } from "@/components/ui/DropZone";
import type { ApiError, MailResponse } from "@/lib/contracts";
import { DEMO_SAMPLES } from "@/lib/mail/demo";
import { MAX_EML_BYTES } from "@/lib/mail/limits";
import { postMail } from "@/lib/mail/post";
import { MailResult } from "./MailResult";

type Check =
  | { status: "empty" }
  | { status: "reading"; name: string }
  | { status: "error"; name: string; message: string }
  | { status: "done"; name: string; result: MailResponse };

async function send(file: File): Promise<Check> {
  const name = file.name;
  const fail = (message: string): Check => ({
    status: "error",
    name,
    message,
  });
  if (file.size > MAX_EML_BYTES) return fail("The file is larger than 4 MB.");
  try {
    const res = await postMail(file);
    const data: unknown = await res.json().catch(() => null);
    if (!res.ok)
      return fail(
        (data as ApiError | null)?.message ??
          "The email could not be checked. Try again.",
      );
    if (!data || !Array.isArray((data as MailResponse).signatures))
      return fail("The server sent an unreadable reply. Try again.");
    return { status: "done", name, result: data as MailResponse };
  } catch (e) {
    if ((e as { name?: unknown } | null)?.name === "TimeoutError")
      return fail(
        "The server did not answer, twice. Wait a minute, then try again.",
      );
    return fail(
      "Couldn't reach Pinocchio's server, twice. Check the connection or try another network.",
    );
  }
}

function zoneState(check: Check): DropZoneState {
  switch (check.status) {
    case "empty":
      return { kind: "empty" };
    case "reading":
      return {
        kind: "reading",
        name: check.name,
        detail: "Checking the signature against the sender's public key…",
      };
    case "error":
      return { kind: "error", name: check.name, message: check.message };
    case "done":
      return { kind: "chosen", name: check.name, detail: "Checked" };
  }
}

export function MailSeal() {
  const [check, setCheck] = useState<Check>({ status: "empty" });
  const latest = useRef(0);

  async function open(files: File[]) {
    const file = files[0];
    if (!file) return;
    const turn = ++latest.current;
    setCheck({ status: "reading", name: file.name });
    const next = await send(file);
    // A slower, older upload must not overwrite the file chosen after it.
    if (turn === latest.current) setCheck(next);
  }

  async function openSample(name: string) {
    const turn = ++latest.current;
    setCheck({ status: "reading", name });
    try {
      const res = await fetch(`/mail-demo/${name}`);
      if (!res.ok) throw new Error("missing sample");
      const file = new File([await res.blob()], name);
      if (turn === latest.current) await open([file]);
    } catch {
      if (turn === latest.current)
        setCheck({
          status: "error",
          name,
          message: "The sample could not be loaded. Try again.",
        });
    }
  }

  return (
    <div className="mx-auto mt-8 flex w-full max-w-3xl flex-col gap-8 px-5 sm:px-8">
      <header className="flex flex-col gap-2">
        <p className="font-cond text-xs font-semibold tracking-[0.12em] text-ink-2 uppercase">
          Form M-1 · Mail Seal
        </p>
        <h1 className="font-display text-4xl leading-tight">
          Was this offer letter changed?
        </h1>
        <p className="text-ink-2">
          Most mail servers sign what they send. Upload the original email and
          see which domain signed it, and whether the email or its attachment
          changed afterwards. In Gmail: open the email, then ⋮ → Download
          message.
        </p>
      </header>

      <DropZone
        state={zoneState(check)}
        onFiles={open}
        accept=".eml,message/rfc822"
        title="Drop the .eml file here"
        hint="The whole email is sent to our server, checked in memory and not stored. Up to 4 MB."
        chooseLabel={
          check.status === "empty" ? "Choose an .eml file" : "Choose another"
        }
        icon={
          <Mail
            aria-hidden
            size={26}
            strokeWidth={1.5}
            className="text-ink-2"
          />
        }
      />

      <section aria-labelledby="samples" className="flex flex-col gap-3">
        <h2 id="samples" className="form-label">
          No email at hand? Check a sample
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {DEMO_SAMPLES.map((s) => (
            <Button
              key={s.file}
              variant="secondary"
              onClick={() => openSample(s.file)}
            >
              {s.label}
            </Button>
          ))}
        </div>
        <p className="text-sm text-ink-2">
          Made-up emails from a made-up company. To inspect one yourself,
          download the{" "}
          {DEMO_SAMPLES.map((s, i) => (
            <span key={s.file}>
              {i > 0 && ", "}
              <a
                href={`/mail-demo/${s.file}`}
                download
                className="underline underline-offset-4"
              >
                {s.label.toLowerCase()}
              </a>
            </span>
          ))}{" "}
          file.
        </p>
      </section>

      <div aria-live="polite">
        {check.status === "done" && <MailResult result={check.result} />}
      </div>
    </div>
  );
}
