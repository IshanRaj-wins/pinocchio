# Progress

Newest first. One entry per session or phase: what changed, what was verified, what was not. The SessionStart hook prints the top entry; the Stop hook blocks a turn that changed code without touching this file.

Entry format:

```
## 2026-12-05 11:00 ishan: P2 design system and landing (in progress)
- Brand + ui components first (Khetan needs them at 11:20), landing page after.

## 2026-12-05 10:35 ishan: P1 scaffold, harness, seal port, contracts, deploy (part, nearly done)
- Next 16.5 app plus the vibe-kit harness in two-person mode (LANES, per-person handoff, /sync, seal-auditor, design-system/vercel-deploy/demo-check skills).
- src/lib/seal.ts ported, locked. Verified: npm test, 16/16 against reference/test-vectors.json, including a node:crypto cross-check and a jsQR round trip.
- trust.ts (issuer key bmsce-2026, pub 19d568db…), templates.ts (mc-v1 plus mm layout), contracts.ts, server helpers and CSP headers from pakka-saboot.
- Deployed: https://pinocchio-three.vercel.app (200, CSP present). Issuer env vars set on Vercel.
- Not done: Vercel GitHub auto-deploy (the app needs repo access), Khetan collaborator invite, GEMINI_API_KEYS and SUPABASE_* env vars, the pinocchio-seal.vercel.app domain.

## YYYY-MM-DD: P<n> <name> (done | part k | in progress)
<one-line summary>
- <change, with file paths and measured numbers>
- Verified: <commands run and their results>
- Not checked: <explicit list, or "nothing">
```

## 2026-12-05: Bootstrap
Project created from the vibe-kit template.
- Harness: CLAUDE.md, AGENTS.md, .claude/{settings.json, project.json, hooks, skills, agents}, docs/agent/*, features.json, scripts/gate.mjs.
- Verified: hook smoke test (kit/test-hooks.mjs) passed
- Not checked: gate commands against real code (no code yet).
