import { describe, expect, it } from "vitest";
import { KANNADA_VERDICT } from "./kannada";

describe("KANNADA_VERDICT", () => {
  it("has a Kannada line for every verdict, written in the Kannada script", () => {
    expect(Object.keys(KANNADA_VERDICT).sort()).toEqual(
      ["CANT_TELL", "FORGED", "GENUINE", "NOT_SEALED"].sort(),
    );
    for (const line of Object.values(KANNADA_VERDICT))
      expect(line).toMatch(/^[ಀ-೿ .]+$/);
  });
});
