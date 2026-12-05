import { describe, expect, it } from "vitest";
import { findLookalike, isFreeMailbox, registrableDomain } from "./lookalike";

describe("findLookalike", () => {
  it.each([
    ["infosys-careers.co", "infosys"],
    ["infosyss.com", "infosys"],
    ["infosys.co", "infosys"],
    ["infosyscareers.com", "infosys"],
    ["infosys.com.hr-portal.co", "infosys"],
    ["g00gle.com", "google"],
    ["rnicrosoft.com", "microsoft"],
    ["accentture.in", "accenture"],
    ["wipr0.com", "wipro"],
    ["tcs-hiring.in", "tcs"],
    ["z0ho.com", "zoho"],
    ["careers-amazon.co.in", "amazon"],
  ])("flags %s as a lookalike of %s", (domain, brand) => {
    expect(findLookalike(domain)?.brand).toBe(brand);
  });

  it.each([
    "infosys.com",
    "careers.infosys.com",
    "INFOSYS.COM",
    "amazon.in",
    "google.co.in",
    "hcltech.com",
    "tcsion.com",
    "amazonaws.com",
    "gmail.com",
    "bmsce.ac.in",
    // short words one or two letters from a short brand are ordinary domains
    "sbi.co.in",
    "abc.com",
    "soho.com",
    "miracle.org",
    "",
  ])("leaves %s alone", (domain) => {
    expect(findLookalike(domain)).toBeNull();
  });

  it("says why", () => {
    expect(findLookalike("infosys.co")?.reason).toMatch(/infosys\.co/);
  });
});

describe("registrableDomain", () => {
  it("keeps two-part endings together", () => {
    expect(registrableDomain("mail.hr.example.co.in")).toBe("example.co.in");
    expect(registrableDomain("mail.example.com")).toBe("example.com");
    expect(registrableDomain("example.com")).toBe("example.com");
  });
});

describe("isFreeMailbox", () => {
  it("knows the free providers and nothing else", () => {
    expect(isFreeMailbox("gmail.com")).toBe(true);
    expect(isFreeMailbox("Outlook.com")).toBe(true);
    expect(isFreeMailbox("yahoo.co.in")).toBe(true);
    expect(isFreeMailbox("infosys.com")).toBe(false);
  });
});
