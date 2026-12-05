# Handoff: Ishan (lane A)
_Updated: 2026-12-05 10:30_

## State
P1 is being done in the planning session:
- repo, harness, seal port (16/16 vector tests), contracts;
- server helpers, security headers;
- issuer keypair (public key in trust.ts, secret in .env.local).

## Next: P2 Design system and landing page [ishan] (slice I2)
1. `/clear`, `/model opus`, effort high, then `/resume`.
2. Turn docs/DESIGN.md into Tailwind tokens in globals.css and fonts in layout.tsx. Build src/components/brand/*:
   - Guilloche, Seal (from pakka-saboot, restyled), Stamp, Microtext, HashChip;
   - FieldRow, UVScan, QrCode (symbol box exact in mm), PaperCard.
   - Then src/components/ui/*: Button, Chip, DropZone, Toaster.
3. Landing page `/`. **Push before 11:20**, because Khetan builds /issue and /c with these components.

## Watch out for
- src/lib/seal.ts is locked. The format strings MUDRE1: and M1. stay.
- Khetan owns /issue, /c, /register, /mail and api/sign, api/register, api/mail. Don't edit them.
- QrCode must render the QR *symbol* to exactly templates.ts `qr` mm with the quiet zone outside, or the X-Ray overlay will be offset.
