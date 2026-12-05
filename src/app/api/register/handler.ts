import "server-only";
import {
  buildSnapshot,
  readRegisterRows,
  type RegisterRow,
} from "@/lib/register";
import { supabaseAdmin } from "@/lib/server/db";
import { error, logEvent } from "@/lib/server/respond";

const ROUTE = "api/register";

export interface RegisterDeps {
  /** Every row of the register, oldest first. */
  rows(): Promise<RegisterRow[]>;
  now(): Date;
}

export const defaultRegisterDeps: RegisterDeps = {
  rows: async () => readRegisterRows(supabaseAdmin()),
  now: () => new Date(),
};

/**
 * GET /api/register: the whole register. The handler takes no request on purpose: there is no per-ID
 * lookup, so the server never learns which certificate someone is checking.
 */
export function createRegisterHandler(
  deps: RegisterDeps = defaultRegisterDeps,
) {
  return async function GET(): Promise<Response> {
    const started = Date.now();
    try {
      const snapshot = buildSnapshot(await deps.rows(), deps.now());
      logEvent(ROUTE, "snapshot", { ms: Date.now() - started });
      // A revocation has to show on the next load.
      return Response.json(snapshot, {
        headers: { "cache-control": "no-store" },
      });
    } catch (e) {
      logEvent(ROUTE, "failed", {
        error: e instanceof Error ? e.name : "unknown",
        ms: Date.now() - started,
      });
      return error(
        "server_error",
        "The register could not be read. Try again.",
      );
    }
  };
}
