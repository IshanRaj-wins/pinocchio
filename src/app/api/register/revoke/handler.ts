import "server-only";
import { RevokeRequest } from "@/lib/contracts";
import { supabaseRevoke, type RevokeOutcome } from "@/lib/register";
import { supabaseAdmin } from "@/lib/server/db";
import { issuerEnv } from "@/lib/server/env";
import { RateLimiter, clientIp } from "@/lib/server/limits";
import {
  error,
  json,
  logEvent,
  readJson,
  safeEqual,
} from "@/lib/server/respond";

const ROUTE = "api/register/revoke";
const MAX_BODY_BYTES = 4_096;

export interface RevokeDeps {
  /** The console passcode (server env). Throws if the env is not set. */
  passcode(): string;
  revoke(sealId: string, reason: string, at: Date): Promise<RevokeOutcome>;
  now(): Date;
  limiter: RateLimiter;
}

const defaultRevokeDeps: RevokeDeps = {
  passcode: () => issuerEnv().PINOCCHIO_ISSUER_PASSCODE,
  revoke: async (sealId, reason, at) =>
    supabaseRevoke(supabaseAdmin(), sealId, reason, at),
  now: () => new Date(),
  // Revoking is rare. A low limit slows passcode guessing.
  limiter: new RateLimiter(10, 5 * 60_000),
};

/** POST /api/register/revoke: passcode → mark one entry revoked. It cannot be undone. */
export function createRevokeHandler(deps: RevokeDeps = defaultRevokeDeps) {
  return async function POST(req: Request): Promise<Response> {
    const started = Date.now();
    if (!(await deps.limiter.allow(clientIp(req), deps.now().getTime())))
      return error(
        "rate_limited",
        "Too many attempts from this network. Wait a few minutes, then try again.",
      );

    let expected: string;
    try {
      expected = deps.passcode();
    } catch {
      logEvent(ROUTE, "not-configured");
      return error(
        "server_error",
        "Revoking is not configured on this server.",
      );
    }

    const body = await readJson(req, MAX_BODY_BYTES);
    if (body === null) return error("bad_request", "Request is too large.");
    if (body === undefined)
      return error("bad_request", "Request body must be JSON.");

    // The passcode is checked before the rest, so a wrong one always gets 401.
    const given = (body as { passcode?: unknown } | null)?.passcode;
    if (typeof given !== "string" || !given || !safeEqual(given, expected)) {
      logEvent(ROUTE, "unauthorized");
      return error("unauthorized", "Wrong passcode.");
    }

    const parsed = RevokeRequest.safeParse(body);
    const reason = parsed.success ? parsed.data.reason.trim() : "";
    if (!parsed.success || reason.length < 2)
      return error(
        "bad_request",
        "Give the certificate number and a reason of 2 to 120 characters.",
      );

    const { seal_id } = parsed.data;
    try {
      const at = deps.now();
      const outcome = await deps.revoke(seal_id, reason, at);
      if (outcome === "not-found")
        return error("not_found", "That number is not in the register.");
      if (outcome === "already-revoked")
        return error("bad_request", "That certificate is already revoked.");
      logEvent(ROUTE, "revoked", { id: seal_id, ms: Date.now() - started });
      return json({ seal_id, revoked_at: at.toISOString() });
    } catch (e) {
      logEvent(ROUTE, "failed", {
        error: e instanceof Error ? e.name : "unknown",
        ms: Date.now() - started,
      });
      return error(
        "server_error",
        "The register could not be updated. Reload it to see whether the change was made.",
      );
    }
  };
}
