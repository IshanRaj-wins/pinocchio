import { describe, expect, it } from "vitest";
import { computeGrades, gradePoint, parseMarks, parseRows } from "./grades";

const FOUR = [
  { name: "A", credits: 4 },
  { name: "B", credits: 4 },
  { name: "C", credits: 3 },
  { name: "D", credits: 3 },
];

describe("gradePoint", () => {
  it("follows the 10-point bands at their edges", () => {
    expect(
      [100, 90, 89, 80, 70, 60, 55, 54, 50, 40, 39, 0].map(gradePoint),
    ).toEqual([10, 10, 9, 9, 8, 7, 6, 5, 5, 4, 0, 0]);
  });
});

describe("parseMarks", () => {
  it("accepts 0-100 whole numbers only", () => {
    expect(parseMarks(" 75 ")).toBe(75);
    expect(parseMarks("100")).toBe(100);
    expect(parseMarks("101")).toBeNull();
    expect(parseMarks("7.5")).toBeNull();
    expect(parseMarks("")).toBeNull();
  });
});

describe("computeGrades", () => {
  it("weights grade points by credits", () => {
    // 10*4 + 9*4 + 8*3 + 7*3 = 40 + 36 + 24 + 21 = 121; 121 / 14 = 8.642857 → 8.64
    expect(computeGrades(FOUR, ["95", "85", "75", "65"])).toEqual({
      sgpa: "8.64",
      result: "PASS",
    });
  });
  it("gives 10.00 for full marks", () => {
    expect(computeGrades(FOUR, ["100", "100", "90", "99"])).toEqual({
      sgpa: "10.00",
      result: "PASS",
    });
  });
  it("fails a student below 40 in any subject", () => {
    // 10*4 + 10*4 + 10*3 + 0*3 = 110; 110 / 14 = 7.857 → 7.86
    expect(computeGrades(FOUR, ["95", "95", "95", "39"])).toEqual({
      sgpa: "7.86",
      result: "FAIL",
    });
  });
  it("is null while a mark is missing", () => {
    expect(computeGrades(FOUR, ["95", "", "75", "65"])).toBeNull();
  });
});

describe("parseRows", () => {
  it("reads tab or comma separated lines and upper-cases the USN", () => {
    const rows = parseRows(
      "Ananya Rao\t1bm23cs042\t91\t82\t70\t66\n\nRavi K, 1BM23CS043, 50, 60, 40",
      4,
    );
    expect(rows).toEqual([
      {
        name: "Ananya Rao",
        usn: "1BM23CS042",
        marks: ["91", "82", "70", "66"],
      },
      { name: "Ravi K", usn: "1BM23CS043", marks: ["50", "60", "40", ""] },
    ]);
  });
});
