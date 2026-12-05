import "server-only";
import { z } from "zod";

// Server-only settings, validated on first use (so pages that don't need them still build).
// Values live in .env.local and in Vercel's Environment Variables. Errors name the variable, never its value.
function load<T extends z.ZodRawShape>(shape: T) {
  const schema = z.object(shape);
  let cached: z.infer<typeof schema> | undefined;
  return (): z.infer<typeof schema> => {
    if (cached) return cached;
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const names = [
        ...new Set(parsed.error.issues.map((i) => String(i.path[0]))),
      ];
      throw new Error(
        `Missing or invalid environment variable: ${names.join(", ")}. Set it in .env.local and in Vercel.`,
      );
    }
    cached = parsed.data;
    return cached;
  };
}

/** Issuer signing key (Ed25519, 32-byte hex) + the console passcode. Used by /api/sign and revoke. */
export const issuerEnv = load({
  PINOCCHIO_ISSUER_KID: z.string().min(1),
  PINOCCHIO_ISSUER_SECRET_KEY_HEX: z.string().regex(/^[0-9a-f]{64}$/),
  PINOCCHIO_ISSUER_PASSCODE: z.string().min(6),
});

/** Supabase (Public Register). Service-role key: server only, never sent to the browser. */
export const supabaseEnv = load({
  SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
});

/** Gemini OCR. GEMINI_API_KEYS is a comma-separated list, tried in order on 429. */
export const geminiEnv = load({
  GEMINI_API_KEYS: z.string().min(10),
  GEMINI_MODEL: z.string().min(3).default("gemini-3.5-flash-lite"),
  /** Tried after every key failed on GEMINI_MODEL (429 included: each model has its own free quota). */
  GEMINI_FALLBACK_MODEL: z.string().min(3).default("gemini-3.8-flash"),
});
