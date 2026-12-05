---
name: design-system
description: Pinocchio's security-print design system. Read before building or styling ANY page or component: tokens, fonts, brand components, motion and the banned "AI look" patterns. Use whenever touching .tsx files, globals.css, or when asked to make something look better.
---

# Design system

1. Read `docs/DESIGN.md` (tokens, type, components, banned patterns).
2. Use `src/components/brand/*` and `src/components/ui/*`. Don't restyle them locally. If something is missing, Ishan owns them: add a request to your handoff.
3. Colours only through tokens (`bg-paper`, `text-ink`, `text-seal`, `border-rule`…), never raw hex in components.
4. Every async state needs loading, empty and error UI, in the same visual language: a form, a stamp, a rule.
5. After building a view, run the `verify-ui` skill (390 px and 1440 px) or the `ui-critic` agent, and fix what it flags.
6. Respect `prefers-reduced-motion`. Motion is 200–400 ms ease-out, and only where it explains something: the stamp lands, the scan sweeps, the chain links.
