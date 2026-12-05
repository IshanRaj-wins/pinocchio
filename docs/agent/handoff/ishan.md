# Handoff: Ishan (lane A)
_Updated: 2026-12-05 15:55_

## State
- P1, P2, P3 done. P4 done except the phone-only items. P5 software side done, tagged review-1 (gate green, prod checked with real Gemini).
- P5 found and fixed a rule-3 bug: blurred text gave FORGED. src/lib/xray/sharpness.ts now measures edge width in mm on the QR-mapped boxes; above 1.2 mm run.ts skips OCR and the answer is CAN'T TELL (reason "blurry"). Gate tuned on one real photo (a screen) plus synthetic and sharp-blurred renders, so slightly soft real phone photos may now ask for a retake: watch that on the first real phone test and raise MAX_EDGE_MM (sharpness.ts) if sharp-looking photos are refused.
- Test images (gitignored, .playwright-mcp/): cert-genuine.png, cert-forged.png, cert-textblur.jpg (sigma 5), cert-tb-1.5/2/3.jpg.

## Needs a person with a phone (ACCEPTANCE P4 and P5)
- Tilted (~30 deg) and rotated (90 deg) photo of a printed forged certificate on https://pinocchio-seal.vercel.app/xray: boxes on the values?
- Thunk sound and Android vibration at the stamp; BarcodeDetector on a phone; the camera app scanning a printed QR to open /v.
- Backup video (screen recording): genuine run, forged run with the red box, /v truth card.
- Not run: pasted QR (needs a second sealed certificate render), Mail Seal (/mail is 404 on prod until Khetan's P13), airplane mode (P6).

- Re-test the overlay on the Android phone after this deploy (forged 9.20 photo): boxes should sit on the values. If the phone's reader was the cause they do; if boxes vanish, jsQR couldn't re-read that photo and the photo shows without boxes (`approx`).

## Next: P6 offline OCR and PWA, demo screen, Kannada line [ishan] (after the 15:00 review), then P7 PDF upload in X-Ray (the user asked for it after P6; needs a PDF renderer dep, so check package size and the CSP first)

## Watch out for
- src/lib/seal.ts is locked. MUDRE1: and M1. stay.
- Gemini's confidence is always 1.0: not calibrated. Don't build features on it (that is why the sharpness gate exists).
- jsQR: Khetan saw failures at ~1120 px long side on a rendered /c page; QR_SIZES is 1600/1200 plus the crop search in qr-search.ts.
- .env.local has no Gemini keys, so local /api/ocr answers {fallback, disabled}. Test reading on prod. The blur gate runs before OCR, so it can be tested locally.
- Playwright MCP may only write under the repo (.playwright-mcp/ is gitignored) and can't open file: URLs. Call page.unrouteAll() before testing prod.
- A dev server may already be on :3100 (not :3000).
- Seal red only for FORGED, the stamp and the nose line.
- To see FORGED locally, intercept /api/ocr in the test browser (page.route) with the printed values; never in shipped code.

## Requests
- (none)
