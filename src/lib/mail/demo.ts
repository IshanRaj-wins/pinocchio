// Sample emails for showing Mail Seal without a real mailbox. Safe to import in the browser.
// Their domains end in .example, which is reserved and can never be registered, so the app carries
// their public keys itself (demo-keys.ts). The screen must say so whenever one signed a message.

export const DEMO_DOMAIN = "pinocchio-demo.example";
export const DEMO_OTHER_DOMAIN = "bulkmailer-demo.example";

export const isDemoDomain = (domain: string): boolean =>
  domain === DEMO_DOMAIN || domain === DEMO_OTHER_DOMAIN;

export const DEMO_SAMPLES = [
  { file: "1-genuine.eml", label: "Genuine offer" },
  { file: "2-forged.eml", label: "Salary edited" },
  { file: "3-other-signer.eml", label: "Signed by someone else" },
  { file: "4-unsigned.eml", label: "No signature" },
] as const;
