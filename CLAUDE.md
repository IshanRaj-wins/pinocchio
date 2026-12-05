# Pinocchio

Paper can lie. Pinocchio can tell: a signed QR seal on every certificate, and one phone photo shows exactly which printed field was forged.

**The coding rules live in [AGENTS.md](AGENTS.md). Read it before changing anything.** This file is the map and the workflow.

## Every session (two-person hackathon mode, 5 Dec 2026)

Two people (Ishan = lane A, Khetan = lane B) each drive their own Claude Code on this repo. **Read `CLAUDE.local.md` (who you are) and [docs/LANES.md](docs/LANES.md) (which files are yours) before anything else.** Edit only your own files.

1. Start a cleared chat with `/resume`. It loads YOUR handoff (`docs/agent/handoff/<name>.md`) and the first unticked phase tagged with your name.
2. Work directly on `main` in small commits. Run `git pull --rebase origin main` before every push. No phase branches today.
3. The first time code changes, add a dated "in progress" line to `docs/agent/PROGRESS.md` (the Stop hook asks for it).
4. Finish every slice with `/sync`: typecheck, test, handoff, commit, pull --rebase, push. Vercel deploys on push.
5. At about 60% context run `/handoff`, then `/clear`.
6. Use `/model sonnet` for building. Keep Opus for the design system, the homography and bugs that survived two fixes. Don't spawn subagents (Pro quota).

## Where the truth lives (check here; never guess)

| Question | Source |
|---|---|
| What are we building, in what order? | [docs/PLAN.md](docs/PLAN.md) |
| What is next, exactly? | your `docs/agent/handoff/<name>.md` |
| How does it fit together? | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Who owns which file? | [docs/LANES.md](docs/LANES.md) |
| How must it look? | [docs/DESIGN.md](docs/DESIGN.md) |
| What did the original brief say? | [docs/brief/](docs/brief/) (calls the product "Mudre") |
| What is done? | [docs/agent/TASKS.md](docs/agent/TASKS.md), [features.json](features.json) |
| What happened, session by session? | [docs/agent/PROGRESS.md](docs/agent/PROGRESS.md) |
| Why is it this way? | [docs/agent/DECISIONS.md](docs/agent/DECISIONS.md) |
| What has bitten us before? | [docs/agent/LEARNINGS.md](docs/agent/LEARNINGS.md) |
| When is a phase done? | [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md) |
| How does this external API really behave? | [docs/API-NOTES.md](docs/API-NOTES.md) |
| Where does this number come from? | [docs/FACTS.md](docs/FACTS.md) |

## Rules that are never broken

1. Never claim something works without running it. Say what you ran and what you saw; paste failures verbatim.
2. Never present a number you have not produced or sourced. Targets are labelled "target".
3. Never edit a locked path (`.claude/project.json` → `lockedPaths`) after it exists. The lock-guard hook enforces it.
4. Never commit secrets. `.env` is gitignored and blocked by the guard hook; document keys in `.env.example`.
5. Never bypass the gate (`--no-verify`, skipped tests, deleted assertions). Fix the cause or record it as not done.
6. Bugs: cause first. After two failed fixes, stop and propose a different approach (`/fix`).

## Product rules that are never broken (Pinocchio)

1. **The seal format is `reference/seal.mjs`, byte for byte.** `src/lib/seal.ts` is LOCKED and passes `reference/test-vectors.json`. The internal strings `MUDRE1:` and `M1.` stay (they're in the signed bytes).
2. **AI reads, math decides.** The OCR model gets the photo and the field LABELS only, never sealed values. It never decides the verdict; `verdict()` does.
3. **Never force a binary verdict.** Low confidence or ambiguous characters give `unreadable`, shown as amber "Can't tell, retake".
4. **The issuer secret key lives only in the server env** (`PINOCCHIO_ISSUER_SECRET_KEY_HEX`). Public keys are pinned in `src/lib/trust.ts`.
5. **The seal stays in the URL fragment** (`/v#M1...`). `/v` makes no server calls. X-Ray downloads the whole register snapshot, never a per-ID lookup.
6. Print "Verify only at <domain>" under every QR. Printed certificates also say "SPECIMEN · Pinocchio demo".
7. Honest copy: say "photo sent only to read the text" when Gemini is used. Never claim "authentic" or "100% secure".

## Map

```
src/app/            Next.js App Router pages + api/ route handlers
src/lib/            seal.ts (LOCKED), trust, templates, contracts, xray/, mail/, server/
src/components/     brand/ (security-print design system), ui/ (primitives)
reference/          LOCKED reference implementation + test vectors (the seal format)
supabase/           schema.sql for the Public Register
public/ocr/         self-hosted tesseract.js files (offline OCR)
docs/agent/          memory: HANDOFF, PROGRESS, TASKS, DECISIONS, LEARNINGS
docs/                PLAN, SPEC, ACCEPTANCE, FACTS, API-NOTES, AI-LOG
.claude/project.json code paths, locked paths, gate, formatters (hooks read this)
.claude/hooks/       enforced rules (see Hooks)
.claude/skills/      on-demand routines (see Skills)
.claude/agents/      reviewer, test-writer, researcher, ui-critic, seal-auditor
scripts/gate.mjs     the gate: runs every check in project.json
pitch/               deck + render.ps1
features.json        one entry per phase; only `passes` may change
```

## Commands

```
npm install            # install (Node 22+)
npm run dev            # dev server on :3000 (camera needs HTTPS: test phones on the Vercel URL)
npm test               # vitest (seal vectors + unit tests)
npm run typecheck && npm run lint
node scripts/gate.mjs  # the full gate (same as CI; build runs in CI only)
```

## Skills

- `resume` / `sync`: start a session / finish a slice (commit, pull --rebase, push). `wrap-up` is the heavy version; skip it today.
- `design-system`: tokens, brand components, banned patterns. Read before any UI work.
- `verify-before-use`: check an API in the installed types before using it.
- `debug-on-phone`: phone-only bugs (QR not found, rotation, overlay offset).
- `vercel-deploy`, `demo-check`: deploy and the judge checklist on the prod URL.
- `handoff`: save state mid-phase before `/clear` or a break.
- `task <phase>`: plan a phase (files, steps, tests, acceptance) and wait for a go.
- `ship-check`: run the gate (`node scripts/gate.mjs`) and report the real result.
- `fix <problem>`: cause-first debugging.
- `verify-ui`: open the app with Playwright and screenshot the views that matter.
- `pitch-deck`: build or update the judges' deck from the plan and FACTS.
- `kit-sync`: copy a generic improvement back to the vibe-kit template.

## Hooks (.claude/settings.json)

- **SessionStart** `session-context.mjs`: prints HANDOFF, the latest PROGRESS entry, LEARNINGS and git state.
- **Stop** `docs-guard.mjs`: blocks once if code paths changed and `docs/agent/PROGRESS.md` did not.
- **PreToolUse** `guard.mjs`: blocks `.env` access, force-push, `reset --hard`, `clean -f`, `--no-verify`, `rm -rf`, env dumps.
- **PreToolUse** `lock-guard.mjs`: locked paths are write-once.
- **PostToolUse** `format.mjs`: formats the edited file using the rules in `project.json`.

## Git

- Hackathon mode: small conventional commits straight to `main` (`feat(p3): …`) with the Co-Authored-By trailer. Run `git pull --rebase origin main` before `git push`.
- Never force-push and never rewrite history. Tag checkpoints before judge visits (`git tag review-1`).

## Gotchas

- vitest breaks on Windows when the drive letter is lowercase (`c:\`). Open the repo as `C:\05.12.2026\pinocchio`.
- Next 16: `middleware.ts` is now `proxy.ts`; route `params` are async; `cacheComponents` is OFF (routes use `runtime = 'nodejs'`).
- zod 4 runs `jitless` (set in contracts.ts) because the CSP has no `unsafe-eval`.
- Vercel request bodies are capped at 4.5 MB. Resize photos to about 1600 px JPEG before `/api/ocr`.
- mailauth: import from the package root. A tampered body gives `neutral` + "body hash did not verify", not `fail`.
- The camera needs HTTPS: test phones on the Vercel URL, not localhost or a LAN IP.
- Free Supabase projects pause when idle. Open the dashboard before judge visits.
