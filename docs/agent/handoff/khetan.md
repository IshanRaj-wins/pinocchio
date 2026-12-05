# Handoff: Khetan (lane B)
_Updated: 2026-12-05 10:30_

## State
Repo bootstrapped by Ishan. Ready for you:
- `src/lib/seal.ts` (locked, reference vectors pass): `issueSeal`, `verifySeal`, `peekSeal`, `hexToBytes`;
- `src/lib/trust.ts` (ISSUER, TRUSTED_KEYS);
- `src/lib/templates.ts` (mc-v1 fields + **mm layout**: /c must follow it exactly);
- `src/lib/contracts.ts` (zod request schemas + response types for every route);
- `src/lib/server/{env,limits,respond,db}.ts`: `issuerEnv()`, `supabaseEnv()`, `RateLimiter`, `clientIp`, `json`/`error`/`readJson`/`safeEqual`/`logEvent`, `supabaseAdmin()`;
- security headers (CSP etc.) already in `next.config.ts`. K5 only needs to verify them.

The design system (`src/components/brand`, `ui`) lands around 11:20. Until then, build logic and routes first and the UI after.

## Next: P10 Issuer console and api/sign [khetan] (slice K1)
Follow docs/KHETAN-START.md: K1, then K2 (/c, effort high), K3, K4 (Mail Seal, effort high), K5.

## Requests for Ishan
(Write here if you need a change in seal/trust/templates/contracts/brand/package.json, then tell Ishan.)

## Watch out for
- `git pull --rebase origin main` before every push. Never force-push.
- Test on the Vercel URL from a phone, not localhost (the camera needs HTTPS).
- Free Supabase projects pause when idle. Open the dashboard before each review.
