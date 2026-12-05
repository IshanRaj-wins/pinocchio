import "server-only";
import { SignRequest, type SignResponse } from "@/lib/contracts";
import {
  canonicalize,
  hexToBytes,
  issueSeal,
  publicKeyFromSecret,
  sealToUrl,
  type TrustedKeys,
} from "@/lib/seal";
import { equalBytes, sha256, toHex, utf8 } from "@/lib/bytes";
import { issuerEnv, supabaseEnv } from "@/lib/server/env";
import {
  error,
  json,
  logEvent,
  readJson,
  safeEqual,
} from "@/lib/server/respond";
import { supabaseAdmin } from "@/lib/server/db";
import { RateLimiter, clientIp } from "@/lib/server/limits";
import { supabaseRegister, type SealRegister } from "@/lib/register";
import { getTemplate } from "@/lib/templates";
import { PUBLIC_ORIGIN, TRUSTED_KEYS } from "@/lib/trust";
import { buildPayload, checkFields, formatSealId, issueDate } from "./issue";

const ROUTE = "api/sign";
/** A signing request is ~300 bytes. Anything near 16 KB is not from the console. */
const MAX_BODY_BYTES = 16_384;

/** Everything the handler touches from outside. Production wires the real ones; tests inject fakes. */
export interface SignDeps {
  /** Console passcode and the issuer key (server env). Throws if the env is not set. */
  issuer(): { passcode: string; kid: string; secretKeyHex: string };
  /** Public keys this server trusts. The secret key must match the pinned public key for its kid. */
  trustedKeys: TrustedKeys;
  /** The Public Register. */
  register(): SealRegister;
  now(): Date;
  /** Per-IP limit: slows passcode guessing and keeps a script from filling the register. */
  limiter: RateLimiter;
}

export const defaultSignDeps: SignDeps = {
  issuer() {
    const env = issuerEnv();
    return {
      passcode: env.PINOCCHIO_ISSUER_PASSCODE,
      kid: env.PINOCCHIO_ISSUER_KID,
      secretKeyHex: env.PINOCCHIO_ISSUER_SECRET_KEY_HEX,
    };
  },
  trustedKeys: TRUSTED_KEYS,
  register() {
    supabaseEnv(); // fail with the variable names if Supabase is not configured
    return supabaseRegister(supabaseAdmin());
  },
  now: () => new Date(),
  limiter: new RateLimiter(30, 5 * 60_000),
};

/** POST /api/sign: passcode → validate → number → payload → Ed25519 seal → register append → {id, seal, url, registered}. */
export function createSignHandler(deps: SignDeps = defaultSignDeps) {
  return async function POST(req: Request): Promise<Response> {
    const started = Date.now();
    if (!(await deps.limiter.allow(clientIp(req), started)))
      return error(
        "rate_limited",
        "Too many attempts from this network. Wait a few minutes, then try again.",
      );
    let issuer: ReturnType<SignDeps["issuer"]>;
    try {
      issuer = deps.issuer();
    } catch {
      logEvent(ROUTE, "not-configured");
      return error("server_error", "Signing is not configured on this server.");
    }

    const body = await readJson(req, MAX_BODY_BYTES);
    if (body === null) return error("bad_request", "Request is too large.");
    if (body === undefined)
      return error("bad_request", "Request body must be JSON.");

    // The passcode is checked before the rest of the body is validated, so a wrong or missing
    // passcode always gets 401, whatever else is in the request.
    const passcode =
      typeof body === "object" &&
      body !== null &&
      typeof (body as { passcode?: unknown }).passcode === "string"
        ? (body as { passcode: string }).passcode
        : "";
    if (!passcode || !safeEqual(passcode, issuer.passcode)) {
      logEvent(ROUTE, "unauthorized");
      return error("unauthorized", "Wrong passcode.");
    }

    const parsed = SignRequest.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const where = issue.path.map(String).join(".");
      return error("bad_request", `${where || "request"}: ${issue.message}`);
    }

    const template = getTemplate(parsed.data.tpl);
    if (!template)
      return error("bad_request", `Unknown template ${parsed.data.tpl}.`);

    const fields = Object.fromEntries(
      Object.entries(parsed.data.fields).map(([key, value]) => [
        key,
        value.trim(),
      ]),
    );
    const fieldProblem = checkFields(template, fields);
    if (fieldProblem) return error("bad_request", fieldProblem);

    // The key in the env must be a key we pin, and it must be the secret for that pinned public key.
    const pinned = Object.prototype.hasOwnProperty.call(
      deps.trustedKeys,
      issuer.kid,
    )
      ? deps.trustedKeys[issuer.kid]
      : undefined;
    let secretKey: Uint8Array;
    try {
      secretKey = hexToBytes(issuer.secretKeyHex);
    } catch {
      logEvent(ROUTE, "bad-key");
      return error("server_error", "Issuer key is not valid hex.");
    }
    if (
      !pinned ||
      !equalBytes(publicKeyFromSecret(secretKey), pinned.publicKey)
    ) {
      logEvent(ROUTE, "key-mismatch");
      return error(
        "server_error",
        "Issuer key does not match the pinned public key.",
      );
    }

    try {
      const register = deps.register();
      const seq = await register.nextSealNo();
      const id = formatSealId(seq);
      const now = deps.now();
      const payload = buildPayload({
        template,
        kid: issuer.kid,
        id,
        iat: issueDate(now),
        fields,
      });
      const seal = issueSeal(payload, secretKey);
      const payloadHash = toHex(await sha256(utf8(canonicalize(payload))));

      // The certificate is valid even if the register write fails. It is then shown as "not listed".
      let registered = true;
      try {
        await register.append({
          sealId: id,
          payloadHash,
          kid: issuer.kid,
          issuedAt: now,
        });
      } catch (e) {
        registered = false;
        logEvent(ROUTE, "register-failed", {
          id,
          error: e instanceof Error ? e.name : "unknown",
        });
      }

      logEvent(ROUTE, "issued", { id, ms: Date.now() - started });
      const response: SignResponse = {
        id,
        seal,
        url: sealToUrl(PUBLIC_ORIGIN, seal),
        registered,
      };
      return json(response);
    } catch (e) {
      logEvent(ROUTE, "failed", {
        error: e instanceof Error ? e.name : "unknown",
        ms: Date.now() - started,
      });
      return error(
        "server_error",
        "Could not issue the certificate. Nothing was listed. Try again.",
      );
    }
  };
}
