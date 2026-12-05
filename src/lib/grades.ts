// Grade arithmetic for the college portal. Subject marks are only used to work out SGPA and the
// result; they are never sealed or stored. Only the fields on the certificate are sealed.

export interface Subject {
  name: string;
  credits: number;
}

/** Pass mark per subject (out of 100). */
export const PASS_MARK = 40;

/** VTU-style 10-point scale: >=90 → 10, >=80 → 9, >=70 → 8, >=60 → 7, >=55 → 6, >=50 → 5, >=40 → 4, else 0. */
export function gradePoint(marks: number): number {
  if (marks >= 90) return 10;
  if (marks >= 80) return 9;
  if (marks >= 70) return 8;
  if (marks >= 60) return 7;
  if (marks >= 55) return 6;
  if (marks >= 50) return 5;
  if (marks >= PASS_MARK) return 4;
  return 0;
}

/** Marks as typed: a whole number 0-100, or null if the cell is empty or not valid. */
export function parseMarks(raw: string): number | null {
  const t = raw.trim();
  if (!/^\d{1,3}$/.test(t)) return null;
  const n = Number(t);
  return n <= 100 ? n : null;
}

export interface GradeResult {
  /** Two decimals, the format the certificate seals ("7.20", "10.00"). */
  sgpa: string;
  result: "PASS" | "FAIL";
}

/** SGPA = sum(gradePoint * credits) / sum(credits), rounded to 2 decimals. Null if any mark is missing. */
export function computeGrades(
  subjects: Subject[],
  marks: string[],
): GradeResult | null {
  const totalCredits = subjects.reduce((s, x) => s + x.credits, 0);
  if (subjects.length === 0 || totalCredits <= 0) return null;
  let weighted = 0;
  let pass = true;
  for (let i = 0; i < subjects.length; i++) {
    const m = parseMarks(marks[i] ?? "");
    if (m === null) return null;
    weighted += gradePoint(m) * subjects[i].credits;
    if (m < PASS_MARK) pass = false;
  }
  // Round on integers (x100) so 7.205 style ties don't depend on float noise.
  const sgpa = Math.round((weighted * 100) / totalCredits) / 100;
  return { sgpa: sgpa.toFixed(2), result: pass ? "PASS" : "FAIL" };
}

/** One student line pasted from a spreadsheet: Name, USN, then one mark per subject (tab or comma separated). */
export function parseRows(
  text: string,
  subjectCount: number,
): { name: string; usn: string; marks: string[] }[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const cells = line
        .split(line.includes("\t") ? "\t" : ",")
        .map((c) => c.trim());
      return {
        name: cells[0] ?? "",
        usn: (cells[1] ?? "").toUpperCase(),
        marks: Array.from(
          { length: subjectCount },
          (_, i) => cells[i + 2] ?? "",
        ),
      };
    });
}
