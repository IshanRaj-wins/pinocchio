"use client";

import { useState, type FormEvent } from "react";
import { ClipboardPaste, Plus, Trash2 } from "lucide-react";
import { PaperCard } from "@/components/brand";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import type { SignResponse } from "@/lib/contracts";
import {
  computeGrades,
  parseRows,
  PASS_MARK,
  type Subject,
} from "@/lib/grades";
import { inputFields, MC_V1 } from "@/lib/templates";
import { PUBLIC_DOMAIN } from "@/lib/trust";

// Same list /issue keeps, so certificates issued here also show under "Recently issued on this device".
const STORAGE_KEY = "pinocchio.issued.v1";
const MAX_REMEMBERED = 20;

const PATTERN = Object.fromEntries(
  inputFields(MC_V1).map((f) => [f.key, f.input?.pattern]),
);

interface Student {
  key: number;
  name: string;
  usn: string;
  marks: string[];
}

type RowState =
  | { kind: "idle" }
  | { kind: "signing" }
  | { kind: "done"; id: string; seal: string; registered: boolean }
  | { kind: "error"; message: string };

const DEFAULT_SUBJECTS: Subject[] = [
  { name: "Algorithms", credits: 4 },
  { name: "Operating Systems", credits: 4 },
  { name: "Databases", credits: 3 },
  { name: "Computer Networks", credits: 3 },
  { name: "Lab", credits: 2 },
];

let nextKey = 1;
const blankStudent = (n: number): Student => ({
  key: nextKey++,
  name: "",
  usn: "",
  marks: Array.from({ length: n }, () => ""),
});

const INPUT =
  "min-h-11 w-full rounded-[2px] border border-rule-strong bg-paper-3 px-2.5 text-base text-ink focus:outline-2 focus:outline-ink";
const LABEL = "font-cond text-sm font-semibold tracking-[0.06em] uppercase";

function todayInIndia(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function remember(
  entries: {
    id: string;
    seal: string;
    url: string;
    name: string;
    registered: boolean;
  }[],
) {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const old: unknown = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(old) ? old : [];
    const at = new Date().toISOString();
    const iat = todayInIndia();
    const fresh = entries.map((e) => ({ ...e, iat, at })).reverse();
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([...fresh, ...list].slice(0, MAX_REMEMBERED)),
    );
    window.dispatchEvent(new Event("pinocchio:issued-changed"));
  } catch {
    // storage blocked: the certificates are still issued and listed
  }
}

/** The first field of a row that the template would refuse, as a sentence. */
function rowProblem(
  s: Student,
  prog: string,
  sem: string,
  graded: ReturnType<typeof computeGrades>,
): string | null {
  if (!PATTERN.name?.test(s.name.trim()))
    return "Name: letters, spaces, . ' - only (2-32).";
  if (!PATTERN.usn?.test(s.usn.trim())) return "USN: 6-12 capitals and digits.";
  if (!PATTERN.prog?.test(prog.trim()))
    return "Programme is missing or has odd characters.";
  if (!PATTERN.sem?.test(sem.trim())) return "Semester must be 1-8.";
  if (!graded) return "Every mark must be a whole number from 0 to 100.";
  return null;
}

function errorFor(status: number, message: string | undefined): string {
  if (status === 401) return "Wrong passcode. Nothing was issued.";
  if (status === 429)
    return "Too many attempts from this network. Wait a few minutes.";
  if (status === 400)
    return message ?? "The server refused these fields. Nothing was issued.";
  return "The server could not issue this one. Nothing was listed.";
}

export function CollegeConsole() {
  const [passcode, setPasscode] = useState("");
  const [prog, setProg] = useState("B.E. Computer Science");
  const [sem, setSem] = useState("5");
  const [subjects, setSubjects] = useState<Subject[]>(DEFAULT_SUBJECTS);
  const [students, setStudents] = useState<Student[]>(() => [
    blankStudent(DEFAULT_SUBJECTS.length),
  ]);
  const [states, setStates] = useState<Record<number, RowState>>({});
  const [paste, setPaste] = useState("");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const graded = students.map((s) => computeGrades(subjects, s.marks));
  const problems = students.map((s, i) => rowProblem(s, prog, sem, graded[i]));
  const ready = students.filter(
    (_, i) => !problems[i] && states[students[i].key]?.kind !== "done",
  );

  function updateStudent(key: number, patch: Partial<Student>) {
    setStudents((prev) =>
      prev.map((s) => (s.key === key ? { ...s, ...patch } : s)),
    );
  }

  function setMark(key: number, i: number, v: string) {
    setStudents((prev) =>
      prev.map((s) =>
        s.key === key
          ? { ...s, marks: s.marks.map((m, j) => (j === i ? v : m)) }
          : s,
      ),
    );
  }

  function updateSubject(i: number, patch: Partial<Subject>) {
    setSubjects((prev) =>
      prev.map((s, j) => (j === i ? { ...s, ...patch } : s)),
    );
  }

  function importPaste() {
    const rows = parseRows(paste, subjects.length);
    if (rows.length === 0) return;
    const fresh = rows.map((r) => ({ key: nextKey++, ...r }));
    // Replace a single untouched blank row instead of keeping it above the import.
    setStudents((prev) => {
      const untouched =
        prev.length === 1 &&
        !prev[0].name &&
        !prev[0].usn &&
        prev[0].marks.every((m) => !m);
      return untouched ? fresh : [...prev, ...fresh];
    });
    setPaste("");
    setPasteOpen(false);
  }

  async function issueAll(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    const issued: {
      id: string;
      seal: string;
      url: string;
      name: string;
      registered: boolean;
    }[] = [];
    try {
      for (let i = 0; i < students.length; i++) {
        const s = students[i];
        const g = graded[i];
        if (problems[i] || !g || states[s.key]?.kind === "done") continue;
        setStates((prev) => ({ ...prev, [s.key]: { kind: "signing" } }));
        const fields = {
          name: s.name.trim(),
          usn: s.usn.trim(),
          prog: prog.trim(),
          sem: sem.trim(),
          sgpa: g.sgpa,
          result: g.result,
        };
        let res: Response;
        try {
          res = await fetch("/api/sign", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ passcode, tpl: "mc-v1", fields }),
          });
        } catch {
          setStates((prev) => ({
            ...prev,
            [s.key]: {
              kind: "error",
              message:
                "Connection dropped. Check the register before trying this row again.",
            },
          }));
          setBanner("Stopped: the connection dropped.");
          return;
        }
        const data: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          const message =
            data &&
            typeof data === "object" &&
            "message" in data &&
            typeof data.message === "string"
              ? data.message
              : undefined;
          setStates((prev) => ({
            ...prev,
            [s.key]: { kind: "error", message: errorFor(res.status, message) },
          }));
          if (res.status === 401 || res.status === 429) {
            setBanner(`Stopped: ${errorFor(res.status, message)}`);
            return;
          }
          continue;
        }
        const body = data as SignResponse;
        issued.push({
          id: body.id,
          seal: body.seal,
          url: body.url,
          name: fields.name,
          registered: body.registered,
        });
        setStates((prev) => ({
          ...prev,
          [s.key]: {
            kind: "done",
            id: body.id,
            seal: body.seal,
            registered: body.registered,
          },
        }));
      }
    } finally {
      if (issued.length) remember(issued);
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex max-w-3xl flex-col gap-2">
        <p className="font-cond text-xs font-semibold tracking-[0.12em] text-ink-2 uppercase">
          Form P-2 · College portal
        </p>
        <h1 className="font-display text-4xl leading-tight">
          Enter marks, issue the class&rsquo;s certificates
        </h1>
        <p className="text-ink-2">
          Type or paste each student&rsquo;s marks. SGPA and the result are
          worked out here; a student passes with {PASS_MARK} or more in every
          subject. Each certificate is then signed with the college key and
          listed in the public register. Its QR opens the check at{" "}
          {PUBLIC_DOMAIN}.
        </p>
      </header>

      <form
        onSubmit={issueAll}
        className="flex flex-col gap-8"
        aria-label="Issue certificates for a class"
      >
        <PaperCard
          form="Form P-2 · §1 Batch"
          className="grid gap-5 px-5 pt-10 pb-5 sm:grid-cols-3"
        >
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>Console passcode</span>
            <input
              type="password"
              autoComplete="off"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              className={`${INPUT} font-mono`}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>Programme</span>
            <input
              value={prog}
              maxLength={32}
              onChange={(e) => setProg(e.target.value)}
              className={INPUT}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>Semester</span>
            <input
              value={sem}
              maxLength={1}
              inputMode="numeric"
              onChange={(e) => setSem(e.target.value)}
              className={INPUT}
            />
          </label>
        </PaperCard>

        <PaperCard form="Form P-2 · §2 Subjects" className="px-5 pt-10 pb-5">
          <div className="grid gap-3 sm:grid-cols-5">
            {subjects.map((s, i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <input
                  aria-label={`Subject ${i + 1} name`}
                  value={s.name}
                  onChange={(e) => updateSubject(i, { name: e.target.value })}
                  className={INPUT}
                />
                <label className="flex items-center gap-2 text-sm text-ink-2">
                  Credits
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={s.credits}
                    onChange={(e) =>
                      updateSubject(i, {
                        credits: Math.max(
                          1,
                          Math.min(6, Number(e.target.value) || 1),
                        ),
                      })
                    }
                    className="min-h-10 w-16 rounded-[2px] border border-rule-strong bg-paper-3 px-2 font-mono"
                  />
                </label>
              </div>
            ))}
          </div>
        </PaperCard>

        <PaperCard
          form="Form P-2 · §3 Students"
          className="flex flex-col gap-4 px-5 pt-10 pb-5"
        >
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[56rem] border-collapse text-left">
              <thead>
                <tr className="border-b border-ink">
                  <th className={`${LABEL} py-2 pr-2`}>Name</th>
                  <th className={`${LABEL} py-2 pr-2`}>USN</th>
                  {subjects.map((s, i) => (
                    <th
                      key={i}
                      className="py-2 pr-2 font-cond text-xs font-semibold tracking-[0.04em] uppercase"
                    >
                      {s.name || `Subject ${i + 1}`}
                    </th>
                  ))}
                  <th className={`${LABEL} py-2 pr-2`}>SGPA</th>
                  <th className={`${LABEL} py-2 pr-2`}>Result</th>
                  <th className="py-2">
                    <span className="sr-only">Status</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => {
                  const g = graded[i];
                  const st = states[s.key] ?? { kind: "idle" };
                  const locked = st.kind === "done" || st.kind === "signing";
                  return (
                    <tr key={s.key} className="border-b border-rule align-top">
                      <td className="py-2 pr-2">
                        <input
                          aria-label={`Row ${i + 1} name`}
                          value={s.name}
                          disabled={locked}
                          maxLength={32}
                          placeholder="Ananya Rao"
                          onChange={(e) =>
                            updateStudent(s.key, { name: e.target.value })
                          }
                          className={`${INPUT} min-w-40`}
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          aria-label={`Row ${i + 1} USN`}
                          value={s.usn}
                          disabled={locked}
                          maxLength={12}
                          placeholder="1BM23CS042"
                          onChange={(e) =>
                            updateStudent(s.key, {
                              usn: e.target.value.toUpperCase(),
                            })
                          }
                          className={`${INPUT} min-w-32 font-mono`}
                        />
                      </td>
                      {subjects.map((_, j) => (
                        <td key={j} className="py-2 pr-2">
                          <input
                            aria-label={`Row ${i + 1} ${subjects[j].name} marks`}
                            value={s.marks[j] ?? ""}
                            disabled={locked}
                            inputMode="numeric"
                            maxLength={3}
                            onChange={(e) => setMark(s.key, j, e.target.value)}
                            className={`${INPUT} w-16 font-mono ${Number(s.marks[j]) < PASS_MARK && s.marks[j] ? "text-caution" : ""}`}
                          />
                        </td>
                      ))}
                      <td className="py-2 pr-2 pt-4 font-mono">
                        {g?.sgpa ?? "–"}
                      </td>
                      <td className="py-2 pr-2 pt-3">
                        {g ? (
                          <Chip
                            tone={g.result === "PASS" ? "verified" : "caution"}
                          >
                            {g.result}
                          </Chip>
                        ) : (
                          "–"
                        )}
                      </td>
                      <td className="py-2 pt-3 text-sm">
                        {st.kind === "done" ? (
                          <span className="flex flex-col gap-1">
                            <span className="font-mono text-xs">{st.id}</span>
                            <a
                              href={`/c#${st.seal}`}
                              target="_blank"
                              rel="noopener"
                              className="underline underline-offset-4"
                            >
                              Print certificate
                            </a>
                            {!st.registered && (
                              <span className="text-caution">Not listed</span>
                            )}
                          </span>
                        ) : st.kind === "signing" ? (
                          <span className="text-ink-2">Signing…</span>
                        ) : st.kind === "error" ? (
                          <span role="alert" className="text-caution">
                            {st.message}
                          </span>
                        ) : problems[i] &&
                          (s.name || s.usn || s.marks.some(Boolean)) ? (
                          <span className="text-ink-3">{problems[i]}</span>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Remove row ${i + 1}`}
                            onClick={() =>
                              setStudents((prev) =>
                                prev.length > 1
                                  ? prev.filter((x) => x.key !== s.key)
                                  : prev,
                              )
                            }
                            className="inline-flex min-h-10 items-center text-ink-3 hover:text-ink"
                          >
                            <Trash2 aria-hidden size={18} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              icon={<Plus aria-hidden size={18} />}
              onClick={() =>
                setStudents((p) => [...p, blankStudent(subjects.length)])
              }
            >
              Add student
            </Button>
            <Button
              variant="secondary"
              icon={<ClipboardPaste aria-hidden size={18} />}
              onClick={() => setPasteOpen((o) => !o)}
              aria-expanded={pasteOpen}
            >
              Paste from a spreadsheet
            </Button>
          </div>

          {pasteOpen && (
            <div className="flex flex-col gap-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm text-ink-2">
                  One student per line: Name, USN, then {subjects.length} marks
                  in the subject order above. Copy straight from Excel or Sheets
                  (tabs) or use commas.
                </span>
                <textarea
                  rows={5}
                  value={paste}
                  onChange={(e) => setPaste(e.target.value)}
                  placeholder={
                    "Ananya Rao\t1BM23CS042\t91\t82\t74\t66\t88\nRavi Kumar\t1BM23CS043\t55\t38\t61\t70\t80"
                  }
                  className="rounded-[2px] border border-rule-strong bg-paper-3 p-2.5 font-mono text-sm"
                />
              </label>
              <div>
                <Button onClick={importPaste} disabled={!paste.trim()}>
                  Add these rows
                </Button>
              </div>
            </div>
          )}
        </PaperCard>

        {banner && (
          <p
            role="alert"
            className="border-l-2 border-caution bg-caution-wash px-3 py-2"
          >
            {banner}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" busy={busy} disabled={ready.length === 0}>
            {busy
              ? "Signing…"
              : `Seal and list ${ready.length} certificate${ready.length === 1 ? "" : "s"}`}
          </Button>
          <span className="max-w-xl text-sm text-ink-3">
            Only the fields printed on the certificate are sealed (name, USN,
            programme, semester, SGPA, result). Subject marks are used to work
            out the SGPA and are not sent or stored.
          </span>
        </div>
      </form>
    </div>
  );
}
