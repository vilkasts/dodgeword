# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Dodgeword — a fully offline mobile party game (pass-and-play, two teams, one phone) on Expo SDK 57 + TypeScript. Project docs are in Russian (the user's language) — read them as they are; sources of truth per topic:

- **`docs/GAME_RULES.md`** — game rules (the spec). All domain identifiers (`targetWord`, `bombWord`, `BOMB_HIT`, `tempo`, `gameMode`, `curseTier`, `RevealGate`…) come from its §2 verbatim — never invent synonyms. `§8`-style references in code comments point to sections of this file. The rules version lives in the file header and in «История изменений» (newest entries on top); any rules edit = a new history entry. The human-readable telling of the same rules — **`docs/HOW_TO_PLAY.md`**.
- **`docs/ARCHITECTURE.md`** — layers, full folder tree, conventions, the "deliberately not installed" list.
- **`docs/SCENARIOS.md`** — acceptance scenarios per screen (`JUDGE-03`…): components are written against them (mandatory `testID`s — table at the end) and future Maestro e2e flows are named after them. A rules change → update the affected scenarios in the same edit.
- **`docs/DESIGN.md`** — visual language (palette tokens, fonts, component rules) and the link to the live canvas with mockups of every screen; source snapshot — `docs/design/mockups/`. Read before any UI work; the canvas is primary for visuals, but rules and scenarios outrank mockups.

The project is in skeleton phase: most `src/` folders are intentionally empty; only the storage layer (`src/storage`) is implemented.

## Commands

```
npm start              # Metro + Expo Go
npm run lint           # ESLint (expo lint)
npm run format         # Prettier
npm run typecheck      # tsc --noEmit
npm run typecheck:watch # live type checking while writing code
```

- No unit tests — a decision, not an omission; do not install a test runner. E2e on Maestro will come later (scenarios — `docs/SCENARIOS.md`).
- New packages — only via `npx expo install <pkg>` (picks SDK-compatible versions); arbitrary expo-package versions via `npm install` are forbidden.
- Before committing: `lint` + `typecheck`. Commit messages carry the task prefix: `DW-<n>: <description>` (example: `DW-1: idea`).

## Architecture (essentials)

Import direction, top-down, only via the `@/` alias:

```
src/app (expo-router routes, thin)
  → src/components, src/hooks, src/store, src/i18n
src/store (zustand)  → src/game, src/storage
src/storage          → src/game (types and pure functions)
src/game             → nothing platform-specific
```

- **`src/game` — pure game rules** (§8 scoring, §12 invariants, §15 turn state machine). No React, no react-native, no expo-\*, no storage — that's an ESLint error (`no-restricted-imports`), not a suggestion. Nondeterminism is injected: `random` and `now` arrive as arguments.
- **Turn screens = states of the §15 machine**: `src/app/game/{trap-setup,handover,explainer,judge,result}.tsx` — navigation displays the state, but transitions are decided by `src/game`, not by routes.
- **Storage**: there is no database — §14 forbids long-term storage. Everything that survives a restart (settings, the game snapshot for "Continue", used words) lives in AsyncStorage via `src/storage` (keys only in `keys.ts`, reads/writes only through `json-store.ts`). Storage is a convenience cache: corrupted or version-mismatched values are silently discarded, never crash.

## Workflow

1. **Spec-driven development.** `docs/PLAN.md` is **the primary development document**. Every dev session starts with the **`/dev`** skill (`.claude/skills/dev/`): it walks through reading all docs, reconciling with the plan, and reporting to the user. Only then — code. Work strictly in order: from the first unchecked item downward, no skipping.
2. **Every piece of code maps to a plan item.** No suitable item — stop and agree a new item (or sub-plan) with the user; never code "off-plan".
3. **One item at a time, with approval gates.** Item finished → the **`/done`** skill (checks, tick-off, report, commit proposal). **The next item starts only after the user's approval.** A bulky item gets split into sub-items in the plan before starting; never create huge items.
4. **Specialized rituals are skills**: game-rules changes — **`/rules-change`** (synchronized edit of all documents), mockup/canvas sync — **`/design-sync`**. Guard hooks (`.claude/hookify.*.local.md`) warn about trademarks and rules desync — do not ignore their messages.
5. **Formatting is automatic**: after every `.ts`/`.tsx` edit a post-hook fires (`.claude/hooks/format-on-write.mjs` → eslint --fix + prettier). Don't format manually; `lint` + `typecheck` before commit are still mandatory.
6. **Live feedback**: types — `npm run typecheck:watch`; UI hot reload is built into `npm start` (Metro Fast Refresh).

## Code style

- **TypeScript only** — `.ts`/`.tsx`, no `.js` inside `src/` (infra configs `babel/metro/tailwind/eslint` stay `.js` — tooling requires it).
- **Strict typing everywhere**: `type` over `interface`, union types over `enum`, no `any`; public functions with explicit return types.
- **No classes.** Arrow functions everywhere; components — functional only:

  ```tsx
  type NewItemBadgeProps = { count: number };

  const NewItemBadge: FC<NewItemBadgeProps> = ({ count }) => {
    /* … */
  };
  ```

- **Naming**: files — kebab-case (`new-item-badge.tsx`); component — PascalCase matching the file name (`NewItemBadge`).
- **No magic values**: every literal goes into a named constant. Shared ones — into a shared module (game-rules numbers — only `GameConfig`, see below), local ones — a constant next to the usage.
- **Styles — native NativeWind classes only** (v4, not v5), tokens from `tailwind.config.js`. No arbitrary values (`w-[37px]`), no overrides, no `StyleSheet.create`, no inline styles (exception: runtime values like timer progress). If it can't be expressed with native classes — stop and ask the user.
- **Leaf components are dumb**: take props and render. Logic, store, storage — a level above (hooks/store/game).
- **Reusables go to their folders**: hooks → `src/hooks`, UI primitives → `src/components/ui`, pure rule functions → `src/game`. Helpers are never duplicated across screens.
- **SOLID and clean code**: small single-responsibility functions, the most lightweight working option; compact yet readable even for a junior.
- **Code comments** — in Russian (the user reads the code), brief, only where the "why" is non-obvious; with rule-section references (`§8`).
- Early returns over nested `if`s; boolean names — `is`/`has`/`can`; derived data is computed, not stored in state.
- Named exports everywhere **except** `src/app/**` routes — expo-router requires `export default` there.
- A component past ~80–100 lines is a signal to extract pieces into `src/components`.

## Forbidden names (trademarks)

The following names must not be used anywhere for anything: not in the app name or UI texts, not in docs or commits, not in identifiers — variables, types, files, i18n keys. Use synonyms instead.

- **Any trap + word combination in one identifier or name**: Trapwords is a Czech Games Edition mark; Tripwords, Wordtrap, Traptalk and other variations are dangerously close (trademark law cares about likelihood of confusion, and the genre is the same). The word `trap` by itself is fine (`traps.ts`, `hitTrapIndex`, `TRAP_SETUP`); it's the combination that's banned. Hence the domain term is `bombWord`/`BOMB_HIT`, not "trap word".
- **Names taken by other games and studios**: Mouth Trap, Word Mines, Loose Lips, Booby Trap, Pitfall, Tripwire, Blurt!, Don't Say It.

Need a new term from this zone — pick a neutral synonym; when in doubt, ask the user.

## Rules no tool can catch

- **Game rules live in two files at once**: `docs/GAME_RULES.md` (spec for implementation) and `docs/HOW_TO_PLAY.md` (accessible telling for players). Any rules change — numbers, mechanics, purchases, rounds — goes into **both** files in one edit; if they diverge, that's a documentation bug.
- **Game-rules numbers** (points, prices, timers, limits) — only in `src/game/config.ts` (`GameConfig`). §16 promises the balance will shift after playtests; a number hard-coded in a component would be lost then.
- **UI texts** — only via i18next: `src/i18n/locales/ru.json` + `en.json`, both at once. Interpolated team names and player names are **never declined** (Russian grammar): templates are built for the nominative case — the name is either the subject or an apposition after the word «команда» («команде „Киты“», never «Китам»); no case forms in data, no morphology libraries (rules §4).
- **Timers** — from timestamps (`startedAt` + `Date.now()`), never interval counters: the app gets backgrounded mid-round (§6).
- **Word packs** — JSON in `assets/word-packs/` (game data), not in `src/i18n/locales/` (interface texts) — different things, though both are "dictionaries".
- **AsyncStorage is the only storage**, accessed only through `src/storage`; screens and store never call it directly. Long-term data does not exist: profiles, player statistics, game history are forbidden by §14 — don't add them "for the future".

## Repository gotchas

- `react-dom` in dependencies is pinned to the `react` version — the app doesn't use it, but without the pin npm breaks peer resolution on any next install. Do not remove.
- The app requests zero permissions and has no network in gameplay (§14 bans online, analytics, ads in v1) — don't add dependencies that violate this.
- `babel.config.js` and `metro.config.js` exist on purpose (SDK 57 doesn't require them by default): both serve NativeWind (`jsxImportSource` + `withNativeWind`) — don't "clean" them on Expo upgrades.
- `babel-preset-expo` sits in `devDependencies` even though only `expo` depends on it: npm keeps its copy nested in `node_modules/expo/node_modules/`, while `babel.config.js` resolves the preset by name from the project root. Without the explicit entry Metro bundles nothing at all — `expo start` and `expo export` both die with `Cannot read properties of undefined (reading 'transformFile')`. Don't remove it; if a lockfile regeneration drops it, put it back with `npx expo install babel-preset-expo`.
- `metro.config.js` passes `inlineRem: 16` to `withNativeWind`. NativeWind defaults the rem base to 14 (React Native's default font size), which silently renders the whole stock Tailwind scale 12.5% smaller than the mockups — `h-14` becomes 49px instead of 56, `text-base` 14px instead of 16. The mockups are drawn in CSS pixels, so the base must stay 16. Don't drop the option.
- `src/components/ui/svg-colors.ts` is the one place palette values are allowed to live outside `tailwind.config.js`. `react-native-svg` knows nothing about `className` — NativeWind only reaches it through manual `cssInterop` registration — so `stroke` and `fill` need literal values. Change a colour there and in `tailwind.config.js` together; nothing catches the drift automatically.
- `nativewind-env.d.ts` declares `*.css` itself. The same declaration ships in `expo/types`, but that reaches TypeScript only through the generated `expo-env.d.ts`, which is gitignored — so on a fresh clone `npm run typecheck` (and the pre-commit hook) would fail on the `global.css` import before anyone runs `expo start`.
