# Decisions

Why things are the way they are. Newest first. Change a decision by adding a new entry that supersedes the old one, not by editing history.

```
## YYYY-MM-DD: <decision as a sentence>
<context; the choice; what was rejected and why>
```

## 2026-12-05: Mail Seal is stricter than the one-line decision table
- The sender's own (aligned) signature settles it. If it fails the body hash, another passing signature cannot rescue the mail; if it cannot be checked (no key, DNS down, bad signature), the verdict is "can't tell", not "someone else signed".
- A pass with an `l=` tag that leaves bytes unsigned is "changed": text can be appended after signing. A message without exactly one From address is "can't tell".
- A bad header signature with a matching body is "can't tell" (edited header or replaced key), never "changed".
- Lookalike distance depends on brand length: 2 edits for 7+ letters, 1 for 5-6, character swaps only below that. Rejected: a flat 2, which flags sbi.co.in as IBM and miracle.org as Oracle.

## 2026-12-05: Start from the vibe-kit template
Every project shares one harness (hooks, skills, memory docs) so the working loop is the same everywhere. Project-specific rules go in `.claude/project.json` and domain skills, not in edited copies of the generic hooks.

## 2026-12-05: Product renamed Mudre → Pinocchio; seal format strings unchanged
- The product is called Pinocchio everywhere users see it. The seal's internal domain-separation prefix `MUDRE1:` and the seal prefix `M1.` stay, because they are part of the signed bytes and of `reference/test-vectors.json`.
- Rejected: regenerating the vectors with a new prefix (it would risk the one tested format for no user-visible gain).

## 2026-12-05: Changes to the brief
- The certificate page renders from `/c#<seal>`, not `/c/[id]`: the server stores no names, and the register holds hashes only.
- X-Ray downloads the whole register snapshot instead of looking up one ID: the server never learns which certificate was checked.
- The overlay boxes come from the QR's 4 corners plus the mm layout in templates.ts (a homography), not from LLM bounding boxes. Gemini only reads the text.
- Gemini keys rotate (`GEMINI_API_KEYS`, comma-separated); when all are exhausted the route returns `{fallback:true}` and tesseract.js reads on the device.
- Two-person hackathon mode: commit to main, per-person handoff files, merge=union on the shared memory docs.

## 2026-12-05: /c prints only verified seals; long values wrap, never shrink
- `/c#<seal>` verifies the seal against the pinned keys on the device and draws nothing otherwise, so a hand-made link cannot put the college's name on a page.
- A value too wide for its 72 mm box wraps to a second line at 14 pt. If it still does not fit (e.g. 32 W's), Print is blocked. Rejected: shrinking below 14 pt or truncating (OCR would misread or mismatch).

## 2026-12-05 khetan: rate limits live in the route handlers, not src/proxy.ts
- Each route has its own limit, injected like the other dependencies, so it is unit-tested; a proxy would also buffer the .eml body in front of /api/mail while its hang is unexplained. Counts are per server instance.
