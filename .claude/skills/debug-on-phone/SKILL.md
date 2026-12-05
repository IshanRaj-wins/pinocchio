---
name: debug-on-phone
description: Find and fix bugs that only show up on a real phone (QR not found in photo, wrong rotation, camera input not opening, OCR misreads, overlay boxes offset, iOS-only failures). Use with /fix whenever a phone problem is reported, or before claiming a phone-facing change works.
---

# Debugging on the phone (adapted from pakka-saboot)

Claude can't see the phone. Loop: **real evidence → list causes → confirm one → smallest fix → a test that would have caught it → LEARNINGS line.**

## 1. Evidence to ask for
- `?debug=1` on-screen log (copy and paste it), or Android USB debugging → laptop Chrome `chrome://inspect/#devices` → Console. For iPhone: Safari Web Inspector from a Mac.
- Phone model, OS and browser version, the exact **Vercel HTTPS URL** (not a LAN IP), what was tapped, expected vs actual, and a screenshot.
- **The photo itself.** Add it to `tests/fixtures/photos/` so the bug becomes a test.

## 2. Known causes
| Symptom | Likely cause | Fix |
|---|---|---|
| "No seal found" on a sharp photo | Image too large for jsQR, or the QR too small in frame | Downscale to 1600/1200/2000 px with retries; `inversionAttempts: 'attemptBoth'`; ask for a closer photo |
| Rotated or sideways result | EXIF orientation ignored | `createImageBitmap(file, { imageOrientation: 'from-image' })` |
| Overlay boxes offset | Print not at 100% scale, or wrong QR corner order | Check the printout with a ruler against templates.ts; log the jsQR corners |
| OCR reads O for 0 | Font or blur | `compareField` already returns `unreadable` for O/0 in text; exact fields need a clearer photo |
| `/api/ocr` 413 | Image > 4.5 MB (Vercel limit) | Resize to ~1600 px JPEG q0.85 before upload |
| `/api/ocr` 429 | Gemini free quota | Key rotation, then `{fallback:true}` → tesseract |
| Camera input does nothing in an in-app browser | WhatsApp/Instagram webview | Open in Chrome or Safari |
| Works on Android, not iPhone | No BarcodeDetector, a HEIC photo | We use jsQR; decode through `createImageBitmap` |

## 3. Confirm before fixing
Add the smallest log line or a vitest test with the saved photo. Change behaviour only after the cause is confirmed. Two failed fixes means stop and propose a different approach.
