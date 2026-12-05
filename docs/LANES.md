# Lanes: who owns what

Two Claude Code sessions push to the same `main`. They don't conflict because **each file has exactly one owner**. Edit only your own files. If you need a change in someone else's file, write the request in your handoff (`docs/agent/handoff/<you>.md` → "Requests") and tell them.

## Lane A: Ishan (core: harness, crypto, design system, X-Ray)
| Path | Notes |
|---|---|
| `src/lib/seal.ts`, `src/lib/seal.test.ts` | **LOCKED.** The format is frozen (reference vectors) |
| `src/lib/trust.ts`, `src/lib/templates.ts`, `src/lib/contracts.ts`, `src/lib/bytes.ts` | **Shared contracts.** Change only with both people agreeing |
| `src/lib/server/{env,limits,respond,db}.ts`, `src/lib/server/gemini.ts` | Server helpers (Khetan *uses* them) |
| `src/components/brand/*`, `src/components/ui/*`, `src/app/globals.css`, `src/app/layout.tsx`, `docs/DESIGN.md` | Design system |
| `src/app/page.tsx` | Landing |
| `src/app/college/*`, `src/lib/grades.ts`, `src/app/admin/*` | College portal (batch marks entry) and admin page (imports Khetan's RegisterView, doesn't edit it) |
| `src/app/v/*` | Quick Check (truth card) |
| `src/app/xray/*`, `src/app/api/ocr/*`, `src/lib/xray/*`, `public/ocr/*` | X-Ray |
| `next.config.ts`, `package.json`, `package-lock.json`, `.claude/*`, `CLAUDE.md`, `AGENTS.md` | Config and harness (Khetan asks for new deps) |

## Lane B: Khetan (issuing, register, Mail Seal, hardening)
| Path | Notes |
|---|---|
| `src/app/issue/*`, `src/app/api/sign/*` | Issuer console + signing route |
| `src/app/c/*` | Printable A4 certificate (`/c#<seal>`), mm layout from templates.ts |
| `src/lib/register.ts`, `src/app/register/*`, `src/app/api/register/*`, `supabase/*` | Public Register |
| `src/app/mail/*`, `src/app/api/mail/*`, `src/lib/mail/*` | Mail Seal |
| `src/proxy.ts` | Rate limits (Next 16's name for middleware) |
| `scripts/seed-demo.mjs`, `scripts/spike-mail.mjs` | Demo data |

## Shared, append-only (merge=union in .gitattributes, so they never conflict)
`docs/agent/PROGRESS.md`, `docs/agent/LEARNINGS.md`, `docs/agent/DECISIONS.md`, `docs/AI-LOG.md`, `docs/API-NOTES.md`

## Personal
- `docs/agent/handoff/ishan.md`, `docs/agent/handoff/khetan.md`
- `CLAUDE.local.md` (gitignored, one per machine)

## Phases
P1–P6 are Ishan's; P10–P15 are Khetan's (see `docs/agent/TASKS.md`).
