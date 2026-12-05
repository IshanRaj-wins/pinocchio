# Pinocchio

**Paper can lie. Pinocchio can tell.**

Pinocchio puts an Ed25519-signed seal (a QR code) on every certificate a college issues. Any phone camera can scan it to see what the paper *must* say. **X-Ray** takes one photo of the paper, reads the QR and the printed text from the same image, and draws a box over every field: green if it matches the seal, red if it was forged, amber if it can't be read. **Mail Seal** checks an emailed offer letter (`.eml`) against the sender's DKIM signature. A hash-chained **Public Register** lists every issued certificate and every revocation.

> Forge the pixels all you want. You can't forge the math. · AI reads. Math decides.

- Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Plan and phases: [docs/PLAN.md](docs/PLAN.md)
- Who owns what: [docs/LANES.md](docs/LANES.md)
- Design: [docs/DESIGN.md](docs/DESIGN.md)
- Khetan's start kit: [docs/KHETAN-START.md](docs/KHETAN-START.md)

**Live:** https://pinocchio-seal.vercel.app

## Pages
| Page | For | What it does |
|---|---|---|
| [/](https://pinocchio-seal.vercel.app) | everyone | Landing, the shelf of tools |
| [/xray](https://pinocchio-seal.vercel.app/xray) | anyone checking a paper | One photo (or a PDF): which printed field was changed |
| [/v](https://pinocchio-seal.vercel.app/v) | anyone | What the QR says the paper must say (opened by the QR itself) |
| [/mail](https://pinocchio-seal.vercel.app/mail) | anyone | Was an emailed letter (.eml) changed after it was sent? (DKIM) |
| [/register](https://pinocchio-seal.vercel.app/register) | public | Every certificate number, hash-chained, checked on your device |
| [/college](https://pinocchio-seal.vercel.app/college) | the college | Enter a class's marks (or paste from a spreadsheet); SGPA and PASS/FAIL are worked out and each certificate is sealed and listed |
| [/admin](https://pinocchio-seal.vercel.app/admin) | the college | All issuer tools, the register, revoke |
| [/issue](https://pinocchio-seal.vercel.app/issue) | the college | Issue one certificate by hand |
| [/demo](https://pinocchio-seal.vercel.app/demo) | presenters | Nine-step demo script |

Signing and revoking need the console passcode, which the server checks.

## Team
- Ishan Raj ([@IshanRaj-wins](https://github.com/IshanRaj-wins))
- Harshit Khetan ([@Harshit-Khetan-31](https://github.com/Harshit-Khetan-31))
- Manya Kapoor ([@manyakapoor251](https://github.com/manyakapoor251))

## Run
```
npm install                          # Node 22+
cp .env.example .env.local           # then fill in (or: node scripts/make-issuer-key.mjs)
npm run dev                          # http://localhost:3000 (phones: use the Vercel URL, the camera needs HTTPS)
npm test                             # seal vectors + unit tests
```

## Session loop (Claude Code)
`/resume` → build one slice → `/sync` (typecheck, test, commit, pull --rebase, push) → `/clear`. Run `/handoff` at about 60% context.

Built at the ACM BMSCE Hackathon, 5 Dec 2026. Harness from [vibe-kit](https://github.com/IshanRaj-wins/vibe-kit).
