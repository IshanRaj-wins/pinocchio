# Pinocchio: the technical walkthrough (3 minutes)

**Speakers:** Harshit Khetan (the seal, issuing, register: about 80 s) → Ishan (X-Ray, from photo to verdict: about 100 s).
**About 420 spoken words.** Khetan builds the trust first, then Ishan shows how one photo is checked against it.
**On screen:** `docs/architecture.png` while Khetan talks, `docs/xray-pipeline.png` while Ishan talks. Have the live `/xray` result of the forged certificate ready on a phone.

---

## Part 1: Harshit Khetan (the seal and the register) · about 80 s

> Everything starts with **one signed QR**.
>
> When the college issues a certificate on our issuer console, the server takes the fields: name, USN, programme, semester, SGPA, result. It writes them as **canonical JSON** (sorted keys, no spaces), so the same data always gives the same bytes. Then it signs them with **Ed25519**.
>
> The secret key lives **only in a server environment variable** on Vercel. The browser never sees it. The public key is **pinned inside the app**, so verification needs no server.
>
> The seal goes into the QR as a URL **fragment**, after the hash sign: `/v#M1...`. Browsers never send the fragment to a server, so just scanning the QR, with no app at all, shows "what this paper must say", checked entirely on your phone.
>
> Every certificate is also appended to a **public register** in Supabase. We store **no names**, only the ID and a SHA-256 hash of the payload. Each entry's hash includes the previous entry's hash, so it's a **hash chain**. Change one old row and every hash after it breaks. Your browser recomputes the whole chain itself.
>
> And for privacy, the checker **downloads the whole register**, never one certificate's record. So our server never learns whose certificate you checked.
>
> That's the trust layer. Ishan, how do we catch a forgery from a photo?

---

## Part 2: Ishan (X-Ray, from photo to verdict) · about 100 s

> One photo goes through **six steps**.
>
> **One: find the seal.** We decode the QR in the photo with jsQR. Dense QRs on a screen or under moiré are hard, so if the whole frame fails, we search enhanced crops around it.
>
> **Two: verify on the device.** We check the Ed25519 signature against the pinned key. If it's edited, it fails. If the key is unknown, the result is "not sealed". Now we know what the paper **should** say.
>
> **Three: the QR is the ruler.** The QR's four corners give us a **homography**, a mapping from the paper in millimetres to pixels in the photo. Our template knows every field's box in mm relative to the QR, so we know exactly where each field sits, even on a tilted photo. That's how the red box lands on the right line.
>
> **Four: read the text.** The photo goes to Gemini with **only the field labels**, never the sealed values. It returns a value and a confidence per field. **AI reads. Math decides.**
>
> **Five: compare, never guess.** A deterministic `compareField` normalises each value and compares it. Low confidence is unreadable. A name that differs only by an ambiguous character, like O and zero, is also unreadable. And because the model was confidently guessing on blurred text, we added a **sharpness gate**. We measure edge width of the printed strokes **in millimetres of paper**, and above 1.2 mm we don't call the model at all.
>
> **Six: the verdict.** A pure `verdict()` function gives one of four answers: **Genuine, Forged, Can't tell, Not sealed**. It never forces a binary answer.
>
> On the live site, the forged certificate comes back **"SGPA: printed 9.99. Sealed 9.90"** with the red box on that line. The genuine one gives **8 of 8 fields** matching. All of this is covered by **109 automated tests**, including the official seal test vectors.

---

## How it works (reference for questions, not for reading aloud)

### 1. The seal, byte by byte
```
payload    {v, kid, iss, typ, tpl, id, iat, reg, f:{name, usn, prog, sem, sgpa, result}}   (strings only)
canonical  sorted keys, no whitespace (a JCS subset)
message    "MUDRE1:" + canonical          (domain-separation prefix: this signature can't be reused elsewhere)
signature  Ed25519(issuer secret key, message)   (64 bytes)
seal       "M1." + base64url(canonical) + "." + base64url(signature)
QR text    https://pinocchio-seal.vercel.app/v#<seal>     (about 480 characters, QR version 17)
```
- The format is fixed by `reference/seal.mjs`, and `src/lib/seal.ts` is locked once it passes `reference/test-vectors.json`.
- `verifySeal` returns `valid`, `invalid` (edited or wrong key), `unknown-issuer` (key ID not pinned) or `malformed`.
- "MUDRE1" and "M1" are the project's original codename. They stay because they're inside the signed bytes.

### 2. The flow
```
COLLEGE /issue ──POST /api/sign──▶ server signs with the secret key ──▶ appends the hash to the register
        │
        ▼
  printed A4 (/c#seal) with the QR and "Verify only at pinocchio-seal.vercel.app"
        │
CHECKER ├─ scans the QR with any camera ─▶ /v#seal ─▶ signature checked on the phone ─▶ truth card (no server call)
        └─ takes one photo in /xray     ─▶ six-step pipeline ─▶ red box on the forged field
```

### 3. X-Ray pipeline, in detail
| Step | What happens | Where |
|---|---|---|
| Load | EXIF rotation applied, downscaled to about 1600 px (keeps the request under Vercel's 4.5 MB limit) | `xray/capture.ts` |
| Find QR | jsQR on the whole frame, then enhanced crops (area resize and box blur) for dense or moiré QRs | `xray/qr.ts`, `qr-search.ts` |
| Verify | Ed25519 check on the device against the pinned public keys | `seal.ts`, `trust.ts` |
| Locate | Homography from the 4 QR corners → paper mm. The template's mm boxes are mapped onto the photo | `xray/homography.ts`, `templates.ts` |
| Sharpness | Median edge width of strokes inside the field boxes, in mm. Above 1.2 mm, OCR is skipped and the result is CAN'T TELL | `xray/sharpness.ts` |
| Read | `/api/ocr` sends the photo and the labels to Gemini, which returns `{value, confidence}` per field. Keys rotate on a 429 | `api/ocr`, `server/gemini.ts` |
| Compare | `compareField`: NFKC, uppercase, collapse spaces. Confidence < 0.6 gives unreadable. Ambiguous-only differences (O/0, 1/I, 5/S, 8/B, 2/Z) in text give unreadable | `seal.ts` |
| Verdict | `verdict()` gives GENUINE, FORGED, CAN'T TELL or NOT SEALED | `seal.ts`, `xray/run.ts` |
| Show | UV sweep reveals the boxes, a stamp lands, and a red "nose" line runs to the sealed value | `app/xray/XRay.tsx` |

### 4. The register (hash chain)
```
entry_hash = sha256("PINOCCHIO-REG1" ‖ prev_hash ‖ seal_id ‖ payload_hash ‖ issued_at)
```
- One append-only Postgres table. Row-level security is on, with no anonymous access. A trigger blocks updates.
- No names are stored, only the ID and `sha256(canonical payload)`.
- `/register` recomputes every hash in the browser. On the live site, 8 entries verify.

### 5. Security choices
- Secrets (issuer key, passcode, Gemini keys, Supabase service key) exist only in the Vercel server env.
- The seal stays in the URL fragment, so `/v` makes no server call.
- X-Ray downloads the whole register, so the server never learns which ID was checked.
- A strict Content-Security-Policy with `connect-src 'self'`: the page can only talk to our own API.
- Every API input is validated with zod.
- The OCR model never receives sealed values, so it can't be prompted into "agreeing" with them.

### 6. What it catches, and what it doesn't
| Attack | Result |
|---|---|
| Change a field with a pen or a photo editor | **FORGED**, with a red box on that field |
| Paste a genuine QR onto a fake page | **FORGED**: the printed fields don't match the sealed ones |
| Make a new QR with your own values | **NOT SEALED**: no trusted key signed it |
| Edit the data inside the QR | **Signature invalid** |
| Blurry or ambiguous photo | **CAN'T TELL, retake** |
| Someone holding another person's genuine paper | Not stopped (we say so) |
| A QR that points to a fake lookalike site | Defended only by "Verify only at <domain>" and using our X-Ray |

### 7. Stack
Next.js 16 (App Router) on Vercel · `@noble/curves` Ed25519 · jsQR · our own homography · Gemini for text reading · Supabase Postgres · zod 4 · vitest.

---

## Likely technical questions

| Question | Answer |
|---|---|
| Why Ed25519? | Small (64-byte) signatures fit in a QR, signing is fast and deterministic, and well-audited libraries exist. |
| Why not just put an ID in the QR and look it up? | That leaks who is being checked, needs the network, and still doesn't prove the *printed* text matches. |
| Why does the LLM never see the sealed values? | If it did, it could be biased toward "reading" the expected answer. Blind reading keeps the comparison honest. |
| What if Gemini is down or out of quota? | Keys rotate on 429. If all fail, the result is "reader switched off", not a guess. An on-device reader (tesseract.js) is being added now. **Not finished: don't claim offline works.** |
| How do you know the 1.2 mm threshold is right? | It was measured. A sharp page is 0.3–0.4 mm. Synthetic blur at sigma 1.5/2/3/5 gives 0.76/1.10/1.73/2.48 mm. Gemini started guessing wrong at sigma 5. **It has been tuned on one real photo only.** |
| What about key compromise? | Each key has a key ID. Pin a new one and stop trusting the old one. A revoke flow is planned (P14), but **not built yet**. |
| Mail Seal? | Designed (DKIM verification of the `.eml` plus lookalike-domain check). **Not built yet.** |

## Don't claim

- Offline OCR, Mail Seal, revocation or rate limits as working. They're in progress or planned.
- "100% secure", "unforgeable", "authentic". Say **"matches what the issuer signed"**.
- That pen forgeries on real printed paper were tested through a phone. That hasn't been done yet.
