import { describe, expect, it } from "vitest";
import { isPdf, renderScale } from "./pdf";

function file(bytes: string, type: string, name?: string) {
  const b = new Blob([bytes], { type });
  return Object.assign(b, { name });
}

describe("isPdf", () => {
  it("accepts the PDF type, a .pdf name, or %PDF- bytes with no type", async () => {
    expect(await isPdf(file("x", "application/pdf"))).toBe(true);
    expect(await isPdf(file("x", "", "Cert.PDF"))).toBe(true);
    expect(await isPdf(file("%PDF-1.7\n...", ""))).toBe(true);
  });

  it("rejects images and other files", async () => {
    expect(await isPdf(file("%PDF-", "image/png", "a.png"))).toBe(false);
    expect(await isPdf(file("hello", "text/plain", "a.txt"))).toBe(false);
    expect(await isPdf(file("", ""))).toBe(false);
  });
});

describe("renderScale", () => {
  it("makes the long side of an A4 page (595 x 842 pt) 1600 px, either way round", () => {
    // 1600 / 842 = 1.90024...
    expect(renderScale(595, 842)).toBeCloseTo(1.90024, 5);
    expect(842 * renderScale(842, 595)).toBeCloseTo(1600, 6);
    expect(renderScale(595, 842, 3000)).toBeCloseTo(3.56295, 5);
  });
});
