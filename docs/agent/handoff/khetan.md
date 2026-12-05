# Handoff: Khetan (lane B)
_Updated: 2026-12-05 11:25_

## State
- K1 built and pushed: POST /api/sign, /issue, `src/lib/register.ts`, `supabase/schema.sql`, `scripts/spike-mail.mjs`.
- `src/lib/seal.ts`, trust, templates, contracts, server helpers and brand/ui come from Ishan; use them as they are.
- NOT done for P10: one real sign with the right passcode against Supabase (and confirm schema.sql has been run there), then the same on the Vercel URL. P10 stays unticked until then.
- `scripts/spike-mail.mjs`: run only on an unsigned sample; real `.eml` files not tested yet.
- Fresh clone: run `npx next typegen` once, or typecheck fails on `LayoutProps`.

## Next: P11 printable certificate /c [khetan] (slice K2, effort high)
- docs/KHETAN-START.md K2. QrCode `size={templates qr w} unit="mm"` at qr x/y; keep the 4-module quiet zone clear.
- Under the QR "Verify only at pinocchio-seal.vercel.app"; on the page "SPECIMEN · Pinocchio demo".
- Values: Plex Sans 600, 14 pt or more, no pattern behind them. Seal red only for FORGED, the stamp and the nose line.
- K4 /mail upload: `<DropZone accept=".eml" title="…" />`.

## Requests for Ishan
(Write here if you need a change in seal/trust/templates/contracts/brand/package.json, then tell Ishan.)

## Watch out for
- `git pull --rebase origin main` before every push. Never force-push.
- Test on the Vercel URL from a phone, not localhost (the camera needs HTTPS).
- Free Supabase projects pause when idle. Open the dashboard before each review.
