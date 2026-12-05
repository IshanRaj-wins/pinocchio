---
name: resume
description: Start a work session from a cleared chat. Loads your personal handoff, your lane's tasks and the plan, syncs with main, and states the plan for this session before any code changes. Use at the start of every new chat, or when asked to "resume", "continue", "pick up where we left off" or "what's next".
---

# Resume (two-person hackathon mode)

The SessionStart hook has already printed HANDOFF, the latest PROGRESS entry, LEARNINGS and git state.

1. Read `CLAUDE.local.md` (who you are, your lane). If it is missing, ask "Ishan or Khetan?" and stop.
2. Read your own handoff: `docs/agent/handoff/ishan.md` or `docs/agent/handoff/khetan.md`. It wins over `docs/agent/HANDOFF.md`.
3. Read `docs/agent/TASKS.md`. Your current phase is the first unticked phase **tagged with your name**. Never start the other person's phase.
4. Read that phase's slice in `docs/PLAN.md` (I1–I6 for Ishan in Part 12, K1–K6 for Khetan in Part 11), `docs/LANES.md` (the files you own), and the `docs/ARCHITECTURE.md` sections the slice names.
5. Sync: `git pull --rebase origin main`.

We work directly on `main` in small commits. There are no phase branches today.

Reply in **at most 8 lines**: where things stand, which phase or slice you take, the steps, and anything unclear. Then start. Log the first code change as a dated "in progress" line at the top of `docs/agent/PROGRESS.md` (the Stop hook asks for it).

Finish every slice with `/sync`. Run `/handoff` at about 60% context; it writes to your own handoff file.
