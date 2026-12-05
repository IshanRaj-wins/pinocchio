# Handoff: Ishan (lane A)
_Updated: 2026-12-05 16:50_

## State
- P1, P2, P3, P5 done (P5 software side; tag review-1). P4 done except phone-only items. **P6 software side done and pushed** (commit 54c2198 for the offline reader + PWA; /demo and the Kannada line are in the commit after it).
- P6: offline reader = src/lib/xray/rectify.ts + tesseract.ts, self-hosted in public/ocr (~15 MB); XRay.tsx readPrinted() tries the server first, then the phone. PWA = src/app/manifest.ts, public/sw.js, public/icons, src/components/pwa/RegisterSW.tsx (production only). /demo = src/app/demo (nine-step presenter). Kannada line = src/lib/xray/kannada.ts, shown under the headline in XRay.tsx.
- Verified in Chromium on a production build: network off, /xray opens from cache, forged gives FORGED, genuine gives GENUINE 8 of 8, no /api request. NOT verified on a real phone.
- Test images (gitignored, .playwright-mcp/): cert-genuine.png, cert-forged.png, cert-textblur.jpg (sigma 5), cert-tb-1.5/2/3.jpg.

## Needs a person with a phone (ACCEPTANCE P4, P5, P6)
- Airplane mode: open https://pinocchio-seal.vercel.app/xray once online (wait ~10 s so the phone reader downloads), then switch to airplane mode, reload, photograph the printed forged certificate. Expect FORGED, and the footer "The photo never left this phone".
- Tilted (~30 deg) and rotated (90 deg) photo of a printed forged certificate: boxes on the values? Also: does the phone reader read a real printed page (it was only tried on screen renders)? If it says CAN'T TELL on sharp prints, look at MIN_TESS_CONFIDENCE (tesseract.ts) and STRIP_PX_PER_MM (rectify.ts).
- Thunk sound and Android vibration; BarcodeDetector; the camera app scanning a printed QR to open /v. Backup video of the genuine run, the forged run, /v.
- A Kannada reader should check src/lib/xray/kannada.ts (four short lines).
- iOS: tesseract keeps its language data in IndexedDB, which Safari can evict; after eviction it refetches /ocr/eng.traineddata.gz (online only).

## Next: P7 PDF upload in X-Ray [ishan] (the user asked for it after P6; needs a PDF renderer dep: check package size and the CSP first; X-Ray must render page 1 to an image on the device, then run the same steps).

## Watch out for
- src/lib/seal.ts is locked. MUDRE1: and M1. stay.
- Gemini's confidence is always 1.0: not calibrated. Tesseract's is usable but still gated at 80.
- Local .env.local has no Gemini keys, so local /api/ocr answers {fallback, disabled} and X-Ray now falls through to the phone reader: that is the easy way to test it locally. The blur gate runs before any reader.
- The service worker only registers in a production build (`npm run build` then `npx next start -p 3200`). To test offline use Playwright context.setOffline(true) after one online visit with the warm-up finished.
- Playwright MCP may only write under the repo (.playwright-mcp/ is gitignored) and can't open file: URLs. Call page.unrouteAll() before testing prod. Playwright screenshots can show a stale paint of a CSS transition: check getComputedStyle before calling it a bug.
- A dev server may be on :3100 (not :3000).
- Seal red only for FORGED, the stamp and the nose line.

## Requests
- (none)
