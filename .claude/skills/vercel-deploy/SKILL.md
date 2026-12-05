---
name: vercel-deploy
description: Deploy Pinocchio to Vercel and check it on a phone. Env vars, prod deploy, the Hobby-plan author rule, Deployment Protection, smoke checks. Use when asked to deploy, when a push didn't deploy, or before a judge visit.
---

# Deploy

- Pushes to `main` deploy automatically (the Vercel project is linked to GitHub). Check them in the Vercel dashboard → Deployments.
- **A push from Khetan didn't deploy?** That's the Hobby plan's commit-author rule. Ishan runs `git pull` and then `npx vercel --prod` from his machine.
- **Env vars** (Production and Preview):
  - `PINOCCHIO_ISSUER_KID`, `PINOCCHIO_ISSUER_SECRET_KEY_HEX`, `PINOCCHIO_ISSUER_PASSCODE`;
  - `GEMINI_API_KEYS` (comma-separated), `GEMINI_MODEL`;
  - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
  - Add them in the Vercel dashboard → Settings → Environment Variables, or with `npx vercel env add NAME production`, pasting the value at the prompt and never in chat. Redeploy afterwards.
- **Deployment Protection** must be OFF (Settings → Deployment Protection), or judges' phones get a Vercel login wall.
- **Smoke check after every deploy:**
  1. `/` loads on a phone;
  2. `POST /api/sign` with an empty JSON body gives 400 or 401, never 500;
  3. `/v#<reference seal>` renders;
  4. no secret in the client bundle: after `npm run build`, `grep -rl PINOCCHIO_ISSUER_SECRET .next/static` finds nothing.
- **Supabase free projects pause when idle.** Open the dashboard 10 minutes before each judge visit.
