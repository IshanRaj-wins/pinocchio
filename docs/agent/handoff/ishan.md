# Handoff: Ishan (lane A)
_Updated: 2026-12-05 11:08_

## State
- P1 done: seal port 16/16, contracts, server helpers, headers, issuer key, Vercel git-connected with all env vars on Production.
- P2 done: tokens, fonts, brand/* + ui/* (pushed 11:01 for Khetan), landing `/` verified at 390 and 1440 px.

## Next: P3 X-Ray core, api/ocr, Quick Check truth card [ishan] (slice I3)
- `/resume`, then read PLAN I3 and ARCHITECTURE section D (X-Ray pipeline).
- Use FieldRow (per-field table), Stamp (verdict), HashChip (key ID / seal ID), DropZone (photo, `capture="environment"`).

## Watch out for
- src/lib/seal.ts is locked. MUDRE1: and M1. stay.
- QrCode: the element's box IS the symbol (`size` + `unit`); the quiet zone hangs outside, so the layout must leave >= 4 modules of white around it. Khetan's /c places it at templates.ts `qr` mm.
- FieldRow, UVScan, HashChip, DropZone have not been looked at in a browser yet: check them when P3/P4 first uses them.
- Seal red only for FORGED, the stamp and the nose line.
- Pushes to main auto-deploy to https://pinocchio-seal.vercel.app. Gemini/Supabase env vars are on Production only.

## Requests
- (none)
