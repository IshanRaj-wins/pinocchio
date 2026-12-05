import "server-only";
import type { MailResponse } from "@/lib/contracts";
import { MAX_EML_BYTES } from "@/lib/mail/limits";
import { NotAnEmail, verifyMail } from "@/lib/mail/verify";
import { error, logEvent } from "@/lib/server/respond";

const ROUTE = "api/mail";

export interface MailDeps {
  verify(raw: Buffer): Promise<MailResponse>;
}

const defaultMailDeps: MailDeps = { verify: (raw) => verifyMail(raw) };

const tooLarge = () =>
  error("too_large", "The email file is larger than 4 MB.");

/** POST /api/mail: the raw .eml bytes as the body → DKIM check → verdict + attachments. Nothing is stored. */
export function createMailHandler(deps: MailDeps = defaultMailDeps) {
  return async function POST(req: Request): Promise<Response> {
    const started = Date.now();
    if (Number(req.headers.get("content-length") ?? 0) > MAX_EML_BYTES)
      return tooLarge();

    try {
      const raw = Buffer.from(await req.arrayBuffer());
      if (raw.length > MAX_EML_BYTES) return tooLarge();
      if (raw.length === 0)
        return error("bad_request", "No file was received.");

      const result = await deps.verify(raw);
      // Only the verdict is logged: no addresses, subjects or file names.
      logEvent(ROUTE, result.verdict, { ms: Date.now() - started });
      return Response.json(result, {
        headers: { "cache-control": "no-store" },
      });
    } catch (e) {
      if (e instanceof NotAnEmail)
        return error(
          "bad_request",
          "This file has no From line. Download the original message as .eml and try again.",
        );
      logEvent(ROUTE, "failed", {
        error: e instanceof Error ? e.name : "unknown",
        ms: Date.now() - started,
      });
      return error(
        "server_error",
        "The email could not be checked. Try again.",
      );
    }
  };
}
