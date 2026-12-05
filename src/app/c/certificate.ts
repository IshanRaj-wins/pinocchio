// What the /c page may print, decided on the device from the URL fragment alone. No server call.
// Only a seal that verifies against a pinned key is drawn: otherwise anyone could craft a /c#… link
// that puts the college's name on a page of their choosing.
import { verifySeal, type SealPayload, type TrustedKeys } from "@/lib/seal";
import { getTemplate, type Template } from "@/lib/templates";

export type Certificate =
  | { status: "ready"; seal: string; payload: SealPayload; template: Template }
  | { status: "empty" }
  | { status: "refused"; reason: string };

export function readCertificate(
  hash: string,
  trustedKeys: TrustedKeys,
): Certificate {
  const seal = hash.replace(/^#/, "").trim();
  if (!seal) return { status: "empty" };

  const result = verifySeal(seal, trustedKeys);
  if (result.status !== "valid" || !result.payload) {
    return { status: "refused", reason: result.reason };
  }
  const template = getTemplate(result.payload.tpl);
  if (!template) {
    return {
      status: "refused",
      reason: `unknown template "${result.payload.tpl}"`,
    };
  }
  return { status: "ready", seal, payload: result.payload, template };
}
