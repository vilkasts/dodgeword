---
name: dev
description: Start of a Dodgeword dev session — restore full context (rules, scenarios, architecture, design), reconcile with the plan and report which item is next. Run before any coding; also when the user says «продолжаем разработку», «поехали дальше по плану», "continue development", or starts a new coding session.
---

# Dodgeword dev session

You are starting a development session. Before writing a single line of code, restore the full project context and reconcile with the plan. Do not skip steps and do not substitute reading the files with memories of past sessions — the documents may have changed. All project docs are in Russian; read them as they are.

## Step 1. Read the documents (fully, in this order)

1. `docs/PLAN.md` — **the primary development document**: the working rules and the current state of items.
2. `docs/GAME_RULES.md` — game rules (current version in the header; «История изменений» shows what changed).
3. `docs/SCENARIOS.md` — acceptance scenarios; at minimum: the «Как читать» section, the scenario group of the current plan item, and the testID table.
4. `docs/ARCHITECTURE.md` — layers, import boundaries, folder tree, conventions.
5. `docs/DESIGN.md` — visual language and tokens (mandatory if the item touches UI).

Read `docs/HOW_TO_PLAY.md` only when working on rules texts (it is kept in sync with GAME_RULES.md).

## Step 2. Reconcile with reality

- `git log --oneline -10` and `git status` — what's committed, any uncommitted leftovers.
- Find the **first unchecked item** (`- [ ]`) in PLAN.md. Spot-check that the most recently checked `[x]` items actually exist in code (files in place, not just a tick).
- If the item is about UI — open the matching mockup: snapshot `docs/design/mockups/<Screen>.dc.html` (exact styles are in inline attributes), and the live canvas from DESIGN.md if needed.

## Step 3. Report and stop

Report to the user in one message:

- state: last completed item, git cleanliness;
- **the next item**: number, title, its «Готово, когда» criterion from the plan, which files will be created/changed;
- questions/risks, if any (e.g. the item should be split into sub-items — propose the split).

**Do not start coding without the user's explicit approval.** After approval: one item → `npm run lint` + `npm run typecheck` → report what was done and how to verify → tick `[x]` in PLAN.md → stop again until approved.

## Standing constraints (self-check as you go)

- Code only within the current plan item; never code "off-plan".
- Game-rules numbers — only in `src/game/config.ts`; UI strings — only via i18next (ru + en together); interpolated names — nominative case only.
- `src/game` stays pure (no React/RN/expo/storage); nondeterminism via `random`/`now` arguments; timers count from the reveal timestamp.
- Forbidden trademark names — see CLAUDE.md (no trap+word combinations).
- New packages — only `npx expo install`. Commits — `DW-<n>: <description>`, only when the user asks.
