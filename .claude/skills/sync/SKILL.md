---
name: sync
description: Light end-of-slice routine for the two-person hackathon: typecheck + tests, update your handoff and PROGRESS, commit, pull --rebase, push. Use after every finished slice, when asked to "sync", "push", "commit this" or "save and push".
---

# Sync (instead of the heavy /wrap-up during the hackathon)

1. `npm run typecheck` and `npm test`. If either fails, fix it or stop and say what fails. Never push red.
2. `git status --short`. Stage ONLY files in your lane (`docs/LANES.md`) plus docs you touched. Never stage `.env*`, `CLAUDE.local.md` or `.vercel/`. Read `git diff --cached` for secrets.
3. Update docs, briefly:
   - the top of `docs/agent/PROGRESS.md`: `## YYYY-MM-DD HH:MM <name>: P<n> <slice> (done | part)` with 2–4 bullets, including what you verified and what you did not;
   - tick the phase in `docs/agent/TASKS.md` if it is done;
   - rewrite `docs/agent/handoff/<name>.md`: State / Next / Watch out for;
   - one line in `docs/agent/LEARNINGS.md` if something cost more than 10 minutes.
4. Commit: `git commit -m "feat(p<n>): <what>"` with the Co-Authored-By trailer.
5. `git pull --rebase origin main`. On a conflict in a file you don't own, take theirs and tell the user. Then run `npm test` again.
6. `git push origin main`.
7. Say in 3 lines: what shipped, the deploy to check (Vercel builds on push), and what's next.
