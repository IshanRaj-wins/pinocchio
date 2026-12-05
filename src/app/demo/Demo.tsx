"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, WifiOff } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";

interface Step {
  title: string;
  /** What to say, one breath. */
  say: string;
  /** What to do with your hands. */
  doIt: string;
  /** What the judges should see, so you know it worked. */
  see: string;
  href?: string;
  open?: string;
}

// The running order: issue, print, forge, photo, red box. The rest only if time allows (cut order in PLAN.md).
const STEPS: Step[] = [
  {
    title: "Issue a certificate",
    say: "A college seals a marks card. The signature is made on the server; the key never leaves it.",
    doIt: "Open the issuer console, enter the passcode, fill Ananya Rao, SGPA 7.20, press Issue.",
    see: "A certificate number and a link to the printable page.",
    href: "/issue",
    open: "Open the issuer console",
  },
  {
    title: "Print it",
    say: "The QR on the paper is the seal. It carries the values, signed.",
    doIt: "Open the printable page and print at 100%, no margins. Put the paper on the table.",
    see: "A specimen marks card with a QR and 'Verify only at' under it.",
    href: "/c",
    open: "Open the printable page",
  },
  {
    title: "Forge it",
    say: "Anyone can change a number with a pen. Paper can lie.",
    doIt: "Change SGPA 7.20 to 9.20 on the printed copy. Pass the original around.",
    see: "The judges can't tell by eye. That's the point.",
  },
  {
    title: "Photograph the forgery",
    say: "One phone photo. The seal is checked on the phone; the photo is sent only to read the text.",
    doIt: "Open X-Ray, take the photo of the forged page, whole page, flat, QR fully in frame.",
    see: "The UV sweep, then a red box on SGPA, the stamp landing: FORGED, 'printed 9.20, sealed 7.20'.",
    href: "/xray",
    open: "Open X-Ray",
  },
  {
    title: "Photograph the genuine one",
    say: "Same camera, the untouched paper. Math decides, not the AI.",
    doIt: "Photograph the original.",
    see: "GENUINE, 'every field matches'. If the photo is blurry it says CAN'T TELL and asks for a retake; it never guesses.",
    href: "/xray",
    open: "Open X-Ray",
  },
  {
    title: "Scan the QR with the camera app",
    say: "No app needed. The seal sits in the link's #fragment, so the server never sees it.",
    doIt: "Point the phone's normal camera at the QR and tap the link.",
    see: "The Quick Check card: what the issuer sealed, signature valid, key pinned.",
    href: "/v",
    open: "Open Quick Check",
  },
  {
    title: "Go offline",
    say: "The verifier still works with no network: the seal check and the text reader both run on the phone.",
    doIt: "Switch the phone to airplane mode (after X-Ray has been opened once online). Photograph the forged page again.",
    see: "Still FORGED. The page says the photo never left the phone. The badge above turns amber.",
    href: "/xray",
    open: "Open X-Ray",
  },
  {
    title: "Mail Seal, if there is time",
    say: "The same idea for a PDF offer letter by email: the mail's own DKIM signature shows it was changed.",
    doIt: "Open Mail Seal and try the unchanged sample, then the edited one.",
    see: "Unchanged for the first; changed, with the reason, for the second.",
    href: "/mail",
    open: "Open Mail Seal",
  },
  {
    title: "The public register, if there is time",
    say: "Every issued certificate is in a hash chain anyone can recompute.",
    doIt: "Open the register and press Verify chain.",
    see: "Every link ticks on this device, with no further request.",
    href: "/register",
    open: "Open the register",
  },
];

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

export function Demo() {
  const [i, setI] = useState(0);
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  const step = STEPS[i];
  const last = STEPS.length - 1;
  const go = useCallback(
    (d: number) => setI((n) => Math.min(last, Math.max(0, n + d))),
    [last],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "PageDown") go(1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 pt-10 sm:px-8 sm:pt-14">
      <div className="flex flex-wrap items-center gap-3">
        <p className="form-label">Running order</p>
        <span
          className={`inline-flex items-center gap-2 border px-2.5 py-1 font-cond text-xs font-semibold tracking-[0.08em] uppercase ${
            online
              ? "border-verified text-verified"
              : "border-caution bg-paper-3 text-caution"
          }`}
          role="status"
        >
          {!online && <WifiOff aria-hidden size={14} strokeWidth={2} />}
          {online ? "Online" : "Offline: this phone has no network"}
        </span>
        <span className="ml-auto hidden font-mono text-xs text-ink-3 md:inline">
          Left and right arrow keys move between steps
        </span>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <ol className="space-y-1">
          {STEPS.map((s, n) => (
            <li key={s.title}>
              <button
                type="button"
                onClick={() => setI(n)}
                aria-current={n === i ? "step" : undefined}
                className={`flex min-h-11 w-full items-baseline gap-3 border-l-2 px-3 py-2 text-left transition-colors duration-200 ${
                  n === i
                    ? "border-ink bg-paper-3 text-ink"
                    : "border-transparent text-ink-2 hover:bg-paper-2"
                }`}
              >
                <span className="font-mono text-xs text-ink-3">
                  {String(n + 1).padStart(2, "0")}
                </span>
                <span className="text-sm leading-snug">{s.title}</span>
              </button>
            </li>
          ))}
        </ol>

        <section aria-live="polite">
          <p className="font-mono text-xs text-ink-3">
            Step {String(i + 1).padStart(2, "0")} of{" "}
            {String(STEPS.length).padStart(2, "0")}
          </p>
          <h1 className="mt-2 font-display text-[clamp(2.2rem,6vw,3.4rem)] leading-[1.02] font-medium tracking-tight">
            {step.title}
          </h1>

          <dl className="mt-8 space-y-6">
            <div>
              <dt className="form-label">Say</dt>
              <dd className="mt-1 max-w-[52ch] text-xl leading-relaxed text-ink">
                {step.say}
              </dd>
            </div>
            <div>
              <dt className="form-label">Do</dt>
              <dd className="mt-1 max-w-[52ch] leading-relaxed text-ink-2">
                {step.doIt}
              </dd>
            </div>
            <div>
              <dt className="form-label">They should see</dt>
              <dd className="mt-1 max-w-[52ch] leading-relaxed text-ink-2">
                {step.see}
              </dd>
            </div>
          </dl>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              icon={<ArrowLeft aria-hidden size={18} />}
              onClick={() => go(-1)}
              disabled={i === 0}
            >
              Back
            </Button>
            <Button
              icon={<ArrowRight aria-hidden size={18} />}
              onClick={() => go(1)}
              disabled={i === last}
            >
              Next
            </Button>
            {step.href && (
              <ButtonLink variant="quiet" href={step.href}>
                {step.open}
              </ButtonLink>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
