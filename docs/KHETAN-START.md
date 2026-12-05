# Khetan: start kit

> You are lane B. Files you own: [LANES.md](LANES.md). Architecture: [ARCHITECTURE.md](ARCHITECTURE.md). Design rules: [DESIGN.md](DESIGN.md).

**Step 0, right now (10 min, no Claude needed):**
1. `node -v` must print **22 or higher** (install Node 22 LTS if not). Check `git --version` and `gh auth login`. Claude Code should be installed and logged in with his Pro account.
2. Send Ishan your **GitHub username** and accept the collaborator invite when it arrives.
3. **Supabase:** create a project named `pinocchio`, region **Mumbai (ap-south-1)**. Copy the Project URL and the **service_role** key into a private note, never into chat with others.
4. **Gmail:** open 2–3 emails *from companies* with a PDF attachment (an offer or internship letter, an invoice, a ticket), then ⋮ → **Download message**. That gives `.eml` files. Also forward one to yourself from a personal Gmail account (the "signed by gmail.com" case).
5. Ishan sends the `mudre-kit` folder (zip on WhatsApp). Unzip it to `C:\05.12.2026\khetan-spike`, with an **uppercase C:**.

**Step 1, spike before the repo exists (10:20–10:50).** Open Claude Code in `C:\05.12.2026\khetan-spike`, then run `/model sonnet` and set effort **high**:
> Read reference/dkim-test.mjs and PLAN-MODE-BRIEF.md section 8 (mailauth gotchas: import from the package root; a tampered body gives "neutral" + "body hash did not verify"). In this folder run `npm i mailauth@8 mailparser@3`, then write `spike-mail.mjs` that takes .eml paths as arguments and, using REAL DNS (no custom resolver), prints for each file: every DKIM signature's result, signingDomain, selector, comment; the From address domain; and the attachment filenames and sizes. Run it on the .eml files in ./eml/. Then make a copy of one file where you change one character inside the base64 attachment, run it again, and confirm the result is no longer "pass". Report a table. Don't build any UI.

Then, at effort **high**:
> Write supabase/schema.sql (if pakka-saboot style helps: RLS on, revoke all from anon) for an append-only, hash-chained register, following this spec: [paste section F of docs/ARCHITECTURE.md]. Include: RLS on with no policies; revoke all from anon and authenticated; a plpgsql function append_entry(seal_id, payload_hash, kid, issued_at) that locks the current head row (FOR UPDATE), computes entry_hash = sha256('PINOCCHIO-REG1' || prev_hash || seal_id || payload_hash || issued_at) with genesis prev_hash = 64 zeros, and inserts; a trigger that blocks UPDATE except setting revoked_at/revoke_reason once, and blocks DELETE. Explain how to run it in the Supabase SQL editor.

Run the SQL in Supabase → SQL Editor. Keep `spike-mail.mjs`: its logic moves into the app in the Mail Seal slice.

**Step 2, join the repo (about 10:50, when Ishan says "pushed"):**
```powershell
cd C:\05.12.2026
gh repo clone IshanRaj-wins/pinocchio
cd C:\05.12.2026\pinocchio
npm ci
git config user.name "khetan"
```
- Create `.env.local` by pasting the values Ishan sends privately. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from Step 0.
- Create `CLAUDE.local.md` with:
  > I am Khetan. My lane is B: issuing (/issue, /api/sign, /c), the register (/register, /api/register, supabase/), Mail Seal (/mail, /api/mail, src/lib/mail/), and hardening (headers, src/proxy.ts). I only take phases tagged [khetan]. I never edit src/lib/seal.ts, trust.ts, templates.ts, contracts.ts, src/components/brand/* or package.json. If I need a change there, I write it in docs/agent/handoff/khetan.md under "Requests for Ishan" and tell Ishan.
- Copy `supabase/schema.sql` and `spike-mail.mjs` from the spike folder into the repo (`supabase/`, `scripts/`).
- Open Claude Code in `C:\05.12.2026\pinocchio`, then `/model sonnet`.

**Step 3, slice prompts (run `/clear` between slices, and `/sync` after each one):**

| # | Effort | Prompt |
|---|---|---|
| K1 | medium | "/resume. Read CLAUDE.md, CLAUDE.local.md, docs/ARCHITECTURE.md (sections B, C, G), docs/LANES.md and docs/DESIGN.md. Build **/issue** (passcode field + mc-v1 fields from src/lib/templates.ts, using src/components/brand and ui only) and **POST /api/sign** per contracts.ts: zod-validate, 401 without the right PINOCCHIO_ISSUER_PASSCODE, build the payload (v, kid, iss, typ, tpl, id = BMSCE-2026-<6-digit seq>, iat = today), issueSeal with the env secret, call append_entry in Supabase, return {id, seal, url}. Store issued seals in localStorage for a 'recently issued' list. Add a vitest for the route handler with a fake DB. Then /sync." |
| K2 | **high** | "Build **/c** — the printable A4 certificate rendered from location.hash (the seal); decode the payload client-side (no server call). Use print CSS with @page A4 and margin 0. Position the QR and every field's value box **absolutely in mm from the layout in src/lib/templates.ts** (this is critical: X-Ray maps boxes from the QR corners). Values in IBM Plex Sans 600 ≥ 14pt, no art behind values; Guilloche frame + Seal emblem (seeded by the seal id) + Microtext border only outside the values area; QR ≥ 45 mm with a quiet zone; under it 'Verify only at pinocchio-seal.vercel.app' (use PUBLIC_DOMAIN from trust.ts; QR text = sealToUrl(PUBLIC_ORIGIN, seal)). A 'Print' button. Then /sync." |
| K3 | medium | "Build **GET /api/register** (the whole snapshot, per contracts.ts) and the **/register** page: a table of entries with HashChip, chain links drawn between rows, and a 'Verify chain' button that recomputes every entry_hash on device with WebCrypto and marks each link ✓. Write scripts/seed-demo.mjs that issues 6 demo certificates (one is Ananya Rao, SGPA 7.20) through /api/sign and prints their /c URLs. Then /sync." |
| K4 | **high** | "Build **Mail Seal**: move the spike logic into src/lib/mail/verify.ts (Node runtime) plus lookalike.ts (Levenshtein ≤ 2 against a brand list: infosys, tcs, wipro, accenture, google, microsoft, amazon, flipkart, deloitte, cognizant, hcl, capgemini, ibm, oracle, zoho; also brand + extra words like infosys-careers.co; and a free-mailbox list). POST /api/mail takes a raw .eml (≤ 4 MB) and returns the contract shape, using the decision table in docs/ARCHITECTURE.md section E. /mail page: DropZone, the signing domain shown HUGE, a verdict Stamp, the attachment list with sha256 and a PDF preview (blob URL). Add tests using reference/dkim-test.mjs's fake resolver for pass and tampered cases. Then /sync." |
| K5 | medium | "Add **POST /api/register/revoke** (passcode) and a revoke button on /register. Security headers are ALREADY in next.config.ts (Ishan did them in P1): just check them with curl -I on prod. Add per-IP rate limits for /api/* using RateLimiter + clientIp from src/lib/server/limits.ts (in each route handler, or in src/proxy.ts). Check that /api/sign without a passcode gives 401 on prod. Then /sync." |
| K6 (after review) | medium | "Batch-issue a 'Certificate of Judging' for each judge name in docs/judges.txt (template cj-v1 if Ishan added it, else mc-v1 fields reused) and print them." |

**Rules for Khetan's Claude:**
- Pull before starting a slice: `git pull --rebase origin main`.
- Never force-push.
- If a brand component is missing something, don't restyle it locally; request it from Ishan.
- Test on the Vercel prod URL from a phone, not localhost.

