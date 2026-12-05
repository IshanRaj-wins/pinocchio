import { Check, Minus } from "lucide-react";
import Link from "next/link";
import {
  Book3D,
  Guilloche,
  Microtext,
  PaperCard,
  QrCode,
  Seal,
  Stamp,
} from "@/components/brand";
import { ButtonLink } from "@/components/ui/Button";
import {
  ISSUER,
  PUBLIC_DOMAIN,
  PUBLIC_ORIGIN,
  keyFingerprint,
} from "@/lib/trust";

const NAV = [
  { href: "/xray", label: "X-Ray" },
  { href: "/mail", label: "Mail" },
  { href: "/register", label: "Register" },
  { href: "/college", label: "College" },
  { href: "/admin", label: "Admin" },
];

const BOOKS = [
  {
    href: "/xray",
    kicker: "Vol. I · Anyone",
    title: "Scan a paper",
    body: "One photo shows which printed field was changed.",
    seed: "book-xray",
  },
  {
    href: "/mail",
    kicker: "Vol. II · Anyone",
    title: "Drop an email",
    body: "Was the offer letter changed after it was sent?",
    seed: "book-mail",
  },
  {
    href: "/college",
    kicker: "Vol. III · College",
    title: "College portal",
    body: "Enter a class’s marks; every certificate is sealed.",
    seed: "book-college",
  },
  {
    href: "/register",
    kicker: "Vol. IV · Public",
    title: "The register",
    body: "Every certificate number, chained and checkable.",
    seed: "book-register",
  },
];

const STEPS = [
  {
    title: "Sealed at issue",
    body: "The college signs the certificate’s fields with its private key. The signature is printed on the paper as a QR code.",
  },
  {
    title: "One photo",
    body: "Photograph the whole page. The QR is also the ruler: its four corners tell us where every printed field sits.",
  },
  {
    title: "Read",
    body: "An OCR model reads the printed text. It is told the field names, never the sealed values.",
  },
  {
    title: "Compared",
    body: "Each field is compared with the seal on your phone. A changed field gets a red box. A blurred one gets “Can’t tell, retake”.",
  },
];

const PROVES = [
  "Each printed field matches what the issuer signed, or exactly which one does not.",
  "The seal was made with a key we pinned for this issuer, and nobody altered it.",
  "An emailed letter’s body is what the sending domain signed (DKIM).",
  "The public register is append-only: each entry is chained to the one before.",
];
const DOESNT = [
  "That the issuer told the truth. A seal shows who issued the paper, not that the marks were earned.",
  "That you hold the original. A clean photocopy carries the same seal and passes.",
  "Anything about a field we can’t read. A blurred field is never guessed: you retake the photo.",
  "That a sending domain is who you think it is. Lookalike domains are flagged, not ruled out.",
];

export default function Home() {
  const fp = keyFingerprint(ISSUER.kid) ?? "";

  return (
    <main className="paper-grain flex-1">
      <header className="mx-auto flex max-w-6xl items-center gap-3 px-5 pt-5 sm:px-8">
        <Seal seed="pinocchio" size={36} label="Pinocchio" />
        <span className="font-display text-2xl font-semibold tracking-tight">
          Pinocchio
        </span>
        <nav
          aria-label="Main"
          className="ml-auto flex flex-wrap justify-end gap-x-4 gap-y-1 text-sm"
        >
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="py-1 text-ink-2 underline-offset-4 hover:text-ink hover:underline"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </header>

      {/* Hero: the product explains itself with a caught forgery. */}
      <section className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-5 pt-12 pb-24 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-20 lg:pb-24">
        <div>
          <h1 className="font-display text-[clamp(2.9rem,11.5vw,5rem)] leading-[0.92] font-medium tracking-[-0.02em]">
            <span className="block">Paper can lie.</span>
            <span className="block">Pinocchio can&nbsp;tell.</span>
          </h1>
          <p className="mt-7 max-w-[34rem] text-lg leading-relaxed text-ink-2">
            Every certificate carries a signed QR seal. Take one photo of the
            paper and Pinocchio shows exactly which printed field was changed.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/xray">Scan a paper</ButtonLink>
            <ButtonLink href="/mail" variant="secondary">
              Drop an email
            </ButtonLink>
          </div>
        </div>

        <Specimen />
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="double-rule" />
      </div>

      {/* Two doors, as counterfoils split by a perforation. */}
      <section
        aria-labelledby="doors"
        className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20"
      >
        <h2 id="doors" className="sr-only">
          Two ways to check
        </h2>
        <div className="grid border border-ink bg-paper-3 md:grid-cols-2">
          <Door
            seed="door-xray"
            title="Scan a paper"
            body="Photograph a sealed certificate. X-Ray reads each printed field, checks it against the seal, and draws a box on any field that was changed."
            note="The photo is sent only to read the text. The seal check and the verdict run on your phone."
            href="/xray"
            cta="Scan a paper"
          />
          <Door
            seed="door-mail"
            title="Drop an email"
            body="Drop an offer letter saved as an .eml file. Mail Seal checks the sender’s DKIM signature and tells you whether the letter was changed after it was sent."
            note="Use the original email file. A screenshot or a forward can’t be checked."
            href="/mail"
            cta="Drop an email"
            second
          />
        </div>
      </section>

      {/* The shelf: every part of Pinocchio as a bound volume. */}
      <section
        aria-labelledby="shelf"
        className="border-t border-rule bg-paper-2/40"
      >
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
          <h2
            id="shelf"
            className="font-display text-4xl font-medium tracking-tight sm:text-5xl"
          >
            The whole ledger
          </h2>
          <p className="mt-3 max-w-[44ch] text-ink-2">
            Four volumes: two for anyone checking a paper or a letter, two for
            the college that issues them.
          </p>
          <ul className="mt-12 grid grid-cols-1 justify-items-center gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {BOOKS.map((b, i) => (
              <li key={b.href}>
                <Book3D {...b} tone={i % 2 === 0 ? "ink" : "paper"} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How it works: a real sequence, so it is numbered. */}
      <section
        aria-labelledby="how"
        className="border-y border-rule bg-paper-2/60"
      >
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
          <h2
            id="how"
            className="font-display text-4xl font-medium tracking-tight sm:text-5xl"
          >
            How a forgery gets caught
          </h2>
          <ol className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t border-ink pt-4">
                <p className="flex items-baseline gap-2 text-ink">
                  <span className="font-cond text-sm font-semibold tracking-[0.12em] uppercase">
                    Step
                  </span>
                  <span className="font-display text-4xl leading-none">
                    {i + 1}
                  </span>
                </p>
                <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-ink-2">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* What we prove / what we don't: a ledger. */}
      <section
        aria-labelledby="proof"
        className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20"
      >
        <h2
          id="proof"
          className="max-w-[20ch] font-display text-4xl font-medium tracking-tight sm:text-5xl"
        >
          What a seal proves, and what it doesn’t
        </h2>
        <div className="mt-10 grid border-t-2 border-ink md:grid-cols-2">
          <Ledger heading="Proves" items={PROVES} tone="verified" />
          <Ledger heading="Doesn’t prove" items={DOESNT} tone="void" divided />
        </div>
        <div className="double-rule mt-0" />
      </section>

      <footer className="border-t border-rule">
        <Microtext
          text={`Pinocchio · key ${ISSUER.kid} · ${fp} · verify only at ${PUBLIC_DOMAIN}`}
          rule="bottom"
        />
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-sm text-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>
            Verify only at{" "}
            <span className="font-mono text-ink">{PUBLIC_DOMAIN}</span>. Any
            other address is not us.{" "}
            <Link
              href="/register"
              className="underline underline-offset-4 hover:text-ink"
            >
              Public register
            </Link>
          </p>
          <p className="font-mono text-xs text-ink-3">
            Issuer key {ISSUER.kid} · {fp}
          </p>
        </div>
      </footer>
    </main>
  );
}

/** A specimen marks card with the SGPA forged, marked up the way X-Ray marks it. */
function Specimen() {
  return (
    <figure className="relative mx-auto w-full max-w-[30rem]">
      <PaperCard
        form="Specimen · Pinocchio demo"
        className="overflow-hidden shadow-[0_1px_0_var(--color-rule),0_18px_40px_-28px_rgb(20_33_61/0.45)]"
      >
        <Guilloche
          variant="band"
          seed="specimen-band"
          height={36}
          lines={7}
          intensity={0.18}
          className="w-full"
        />
        <div className="px-5 pt-4 pb-6 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-xl leading-tight font-semibold sm:text-[1.7rem]">
                Statement of Grades
              </p>
              <p className="mt-0.5 text-xs text-ink-2">{ISSUER.label}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <QrCode
                value={PUBLIC_ORIGIN}
                size={56}
                quiet={2}
                label="Specimen QR code"
                className="mt-1"
              />
              <p className="text-right font-mono text-[9px] leading-tight text-ink-3">
                Verify only at
                <br />
                {PUBLIC_DOMAIN}
              </p>
            </div>
          </div>

          <dl className="mt-6 text-[15px]">
            <SpecRow label="Name" value="Ananya Rao" />
            <SpecRow label="USN" value="1BM23CS042" />
            <SpecRow label="Semester" value="5" />
            <div className="grid grid-cols-[5.5rem_1fr] items-center border-b border-rule py-2.5">
              <dt className="form-label">SGPA</dt>
              <dd className="flex items-center">
                <span className="border-2 border-seal px-1.5 py-0.5 font-semibold line-through decoration-seal decoration-2">
                  9.20
                </span>
                {/* the nose: the one Pinocchio reference allowed */}
                <span
                  aria-hidden
                  className="mx-2 h-px min-w-6 flex-1 bg-seal"
                />
                <span className="font-display text-lg text-seal italic">
                  sealed 7.20
                </span>
              </dd>
            </div>
            <SpecRow label="Result" value="PASS" />
          </dl>
        </div>
      </PaperCard>
      <Stamp
        verdict="FORGED"
        sub="Printed 9.20. Sealed 7.20."
        className="absolute -right-1 -bottom-16 w-[13.5rem] sm:-right-10 sm:-bottom-14 sm:w-[16rem]"
      />
      <figcaption className="sr-only">
        A specimen marks card. The printed SGPA is 9.20 but the seal says 7.20,
        so it is marked forged.
      </figcaption>
    </figure>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] items-center border-b border-rule py-2.5">
      <dt className="form-label">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

function Door({
  seed,
  title,
  body,
  note,
  href,
  cta,
  second = false,
}: {
  seed: string;
  title: string;
  body: string;
  note: string;
  href: string;
  cta: string;
  second?: boolean;
}) {
  return (
    <div
      className={`relative flex flex-col overflow-hidden p-6 sm:p-9 ${
        second
          ? "border-t border-dashed border-ink md:border-t-0 md:border-l"
          : ""
      }`}
    >
      <Guilloche
        variant="rosette"
        seed={seed}
        size={220}
        intensity={0.1}
        className="absolute -top-16 -right-16"
      />
      <h3 className="font-display text-4xl font-medium tracking-tight">
        {title}
      </h3>
      <p className="mt-4 max-w-[38ch] leading-relaxed text-ink-2">{body}</p>
      <p className="mt-4 max-w-[40ch] border-l-2 border-rule-strong pl-3 text-sm text-ink-3">
        {note}
      </p>
      <div className="mt-auto pt-8">
        <ButtonLink
          href={href}
          variant={second ? "secondary" : "primary"}
          className="w-full sm:w-auto"
        >
          {cta}
        </ButtonLink>
      </div>
    </div>
  );
}

function Ledger({
  heading,
  items,
  tone,
  divided = false,
}: {
  heading: string;
  items: string[];
  tone: "verified" | "void";
  divided?: boolean;
}) {
  const Icon = tone === "verified" ? Check : Minus;
  const color = tone === "verified" ? "text-verified" : "text-void";
  return (
    <div
      className={
        divided
          ? "border-t border-rule md:border-t-0 md:border-l md:pl-8"
          : "md:pr-8"
      }
    >
      <h3 className="form-label py-3 text-base">{heading}</h3>
      <ul>
        {items.map((t) => (
          <li
            key={t}
            className="flex gap-3 border-t border-rule py-4 leading-relaxed"
          >
            <Icon
              aria-hidden
              size={18}
              strokeWidth={2.25}
              className={`mt-1 shrink-0 ${color}`}
            />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
