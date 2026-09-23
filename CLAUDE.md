# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Dodgeword — a fully offline mobile party game (pass-and-play, two teams, one phone) on Expo SDK 57 + TypeScript. Project docs are in Russian (the user's language) — read them as they are; sources of truth per topic:

- **`docs/GAME_RULES.md`** — game rules (the spec). All domain identifiers (`targetWord`, `bombWord`, `BOMB_HIT`, `tempo`, `gameMode`, `prankTier`, `RevealGate`…) come from its §2 verbatim — never invent synonyms. `§8`-style references in code comments point to sections of this file. The rules version lives in the file header and in «История изменений» (newest entries on top); any rules edit = a new history entry. The human-readable telling of the same rules — **`docs/HOW_TO_PLAY.md`**.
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
- **Turn screens = states of the §15 machine**: one hub route `src/app/game/index.tsx` draws the step for the current state (`mine-setup-step`, `handover-step`, `explainer-step`, `judge-step`, `result-step` in `src/components/game`) — navigation displays the state, but transitions are decided by `src/game`, not by routes.
- **Storage**: there is no database — §14 forbids long-term storage. Everything that survives a restart (settings, the game snapshot for "Continue", used words) lives in AsyncStorage via `src/storage` (keys only in `keys.ts`, reads/writes only through `json-store.ts`). Storage is a convenience cache: corrupted or version-mismatched values are silently discarded, never crash.

## Workflow

1. **Spec-driven development.** `docs/PLAN.md` is **the primary development document**. Every dev session starts with the **`/dev`** skill (`.claude/skills/dev/`): it walks through reading all docs, reconciling with the plan, and reporting to the user. Only then — code. Work strictly in order: from the first unchecked item downward, no skipping.
2. **Every piece of code maps to a plan item.** No suitable item — stop and agree a new item (or sub-plan) with the user; never code "off-plan".
3. **A UI item is ticked only after the user ran it on a device** — until then it stays `[ ]` and sits in the "not checked by hand" table in PLAN.md. Closing several items at once ticks only the ones the user named; after a scripted edit of PLAN.md, `grep` the checkboxes you meant to change — one tick and its note were silently lost this way (DW-86). An item merged into another loses its checkbox (keep the heading and a "merged into N" note): an empty `[ ]` left behind blocks the strict order.
4. **One item at a time, with approval gates.** Item finished → the **`/done`** skill (checks, tick-off, report, commit proposal). **The next item starts only after the user's approval.** A bulky item gets split into sub-items in the plan before starting; never create huge items.
5. **A UI decision that contradicts the rules is a rules change.** It happens constantly — a screen feels wrong, and the fix turns out to touch §6 or §8. Run **`/rules-change`** _before_ writing the code, not after: the version bump, the history entry, HOW_TO_PLAY and the affected scenarios come first. While a version is still uncommitted, refine that entry instead of bumping again — three versions in one day for one decision is noise, not history. And when a decision is reversed (it will be), record the argument that failed in `docs/PLAN.md`, or someone restores it next month with the same reasoning.
6. **Specialized rituals are skills**: game-rules changes — **`/rules-change`** (synchronized edit of all documents), mockup/canvas sync — **`/design-sync`**. Guard hooks (`.claude/hookify.*.local.md`) warn about trademarks and rules desync — do not ignore their messages.
7. **Formatting is automatic**: after every `.ts`/`.tsx` edit a post-hook fires (`.claude/hooks/format-on-write.mjs` → eslint --fix + prettier). Don't format manually; `lint` + `typecheck` before commit are still mandatory.
8. **Live feedback**: types — `npm run typecheck:watch`; UI hot reload is built into `npm start` (Metro Fast Refresh).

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

- **Any trap + word combination in one identifier or name**: Trapwords is a Czech Games Edition mark; Tripwords, Wordtrap, Traptalk and other variations are dangerously close (trademark law cares about likelihood of confusion, and the genre is the same). The word `trap` by itself is not a trademark problem (`traps.ts`, `TRAP_SETUP` exist), but it is being retired in favour of `mine` — see "Vocabulary" below; it's the trap + word combination that's banned outright. Hence the domain term is `bombWord`/`BOMB_HIT`, not "trap word".
- **Names taken by other games and studios**: Mouth Trap, Word Mines, Loose Lips, Booby Trap, Pitfall, Tripwire, Blurt!, Don't Say It.
- **Curse, in any language and any form** — «проклятие», «проклятье», `curse`, `Curse*`: the word belongs to another game. The shop card is a **пакость** (`prank`: `Prank`, `PrankId`, `prankTier`, `prankOffer`, `PrankCard`), in English UI text a "prank".

Need a new term from this zone — pick a neutral synonym; when in doubt, ask the user.

### Vocabulary: pranks and mines (decided 2026-09-23)

- **Пакость, not проклятие / усложнение** — `prank`, never `curse`. «Усложнение» is the old neutral name in the rules; the player-facing word is «пакость».
- **Мина, not ловушка** — in UI texts, docs and new identifiers: `mine` (`MINE_SETUP`, `miningTeam`, `minesPerRound`, `extraMines`, `mines.ts`). The screens already speak of mines (horned plates, «Мины готовы»), and the word «ловушка» is being retired.
- **Except next to "word"**: `bombWord` and `BOMB_HIT` stay as they are — `mineWord` would be the forbidden "Word Mines", just as `trapWord` is Trapwords.
- The rename landed with plan item **6.8** (rules 1.19): `src` holds no `curse`/`trap` at all, and it stays that way — `grep -riE "curse|trap|проклят|ловушк" src` must return nothing. Old names survive only in the rules history and in records of past plan items, which are a chronicle and are not rewritten.

## Rules no tool can catch

- **Game rules live in two files at once**: `docs/GAME_RULES.md` (spec for implementation) and `docs/HOW_TO_PLAY.md` (accessible telling for players). Any rules change — numbers, mechanics, purchases, rounds — goes into **both** files in one edit; if they diverge, that's a documentation bug.
- **Game-rules numbers** (points, prices, timers, limits) — only in `src/game/config.ts` (`GameConfig`). §16 promises the balance will shift after playtests; a number hard-coded in a component would be lost then.
- **UI texts** — only via i18next: `src/i18n/locales/ru.json` + `en.json`, both at once. Interpolated team names and player names are **never declined** (Russian grammar): templates are built for the nominative case — the name is either the subject or an apposition after the word «команда» («команде „Киты“», never «Китам»); no case forms in data, no morphology libraries (rules §4).
- **Paid content is gated in one place**: `src/game/content-locks.ts` says what is locked, and a single `isAddonUnlocked` flag (settings) says whether it is paid for (§14.1 — one `unlockAll` purchase). Adding a themed pack or a new difficulty means adding it there, not scattering checks across screens; and anything the "Микс" default could draw must respect the lock, or the padlock in the UI is decoration. Never unlock paid content in code "for testing" — the real purchase is plan stage 10.
- **The app has two names, and they live in four files.** In Russian the game is «Было близко!», in English "Dodgeword!" — the Russian one is not a translation but a different name, chosen because the English pun does not survive translation. Changing either means touching all of: `common.appName` in both `src/i18n/locales/*.json` (the logotype on the main screen), `assets/native-locales/<lang>.json` (iOS, via `expo.locales`), `plugins/with-localized-app-name.js` (Android `values-<lang>/strings.xml`) and `ios.infoPlist.CFBundleDisplayName` in `app.json` (the fallback for every other language). The store listing names are set in the consoles, not in the repo. `slug`, `bundleIdentifier` and `package` stay `dodgeword` forever — they cannot be renamed after release.
- **No system dialogs.** `Alert.alert` is never used: it renders in the platform's own chrome, looks foreign among the sticker cards, and reorders its buttons on Android. Every confirmation is `ConfirmDialog` over `ModalCard`, and the refusal is the cross plus a tap outside — so the one button inside always means "yes, do it".
- **A dialog is earned by the cost of the wrong outcome, not by the size of the target.** Before adding one, write down what the _mistaken_ result actually costs. Tapping the wrong mine in NORMAL costs nothing (every hit scores the same, §8), so the confirmation there was removed; "Guessed it!" is irreversible, yet its confirmation was removed too (rules 1.18): it is pressed while the room is shouting, and a question there read as a brake — cost of the mistake is weighed against the cost of asking in the hot moment. A frequent action with a cheap mistake is fixed by an undo **after**, never by a question **before**. When a dialog does appear the refusal is the cross — except "Time's up. Did you make it?" on the judge's screen: two equal answers, each deciding the outcome, so it has no cross and cannot be dismissed (`declineLabel` + `isDismissible={false}`).
- **A disabled button carries its own reason.** There is no explanation line under it, and a dead button without one reads as a bug: "You have not even looked at the word", "One of the mines is faulty". As many labels as there are reasons.
- **Expiry is a question about state, not an event.** Deadlines are computed from timestamps, so "has it run out?" can be asked any number of times with the same answer, while an event has to be caught — through backgrounding, re-renders and two timers racing. Only `MINE_SETUP` still auto-advances (`advanceIfExpired` accepts nothing else); everywhere else the screen asks `isExpired` and decides what to show.
- **A result nobody reads is a silent failure.** "Next" on the result screen called `void nextTurn()`; when the pack ran out the store answered `PACK_EXHAUSTED`, wrote nothing, and the button looked dead. If a store action returns a result, the screen has a branch for every refusal — and "not applicable" (`SKIPPED`: a double tap) is a different answer from a refusal, or the refusal UI fires falsely.
- **A screen that previews the store's next step computes it the same way.** The result button names the next team through `planNextTurn(game)` — before `applyTurnResult`, which the store runs on the tap, so it names the team that just played (open bug, plan 6.7.1). Same pure function, same input as the store, or the label lies.
- **Mark, don't delete, what another screen still shows.** Disarming used to strike the mine from `bombWords`; the judge then needed to see it grey in place. The turn now keeps `disarmedBombIndex` and live mines are derived (`activeBombWords`).
- **Two states showing the same thing are one screen.** `JUDGE_SETUP` and `RUNNING` were two screens until it turned out both hold the word, the mines and the timer — the difference is two props. Before adding a second screen, list what actually differs on it; under three lines means it is one screen with a flag.
- **What several places ask for belongs to the layer that joins them.** Quitting a game is asked by the cross, the edge swipe and the hardware back, so the dialog and its state live in the route (`src/app/game/index.tsx`), not in the steps.
- **A UI request can be a rules change in disguise.** Three on 2026-09-23: "minus and plus on the card" meant a purchase can be undone (§8 said charged at once, never returned — rules 1.20, the cart); "show a bought prank greyed as used" meant the slot is no longer refilled (1.21); "drag mines to reorder" changed the numbers the explainer disarms by (1.22). Before laying out a button, ask what it does to points, cards and numbers — if anything, `/rules-change` first.
- **After a rules change, the locales still speak the old rules.** The ritual edits the docs, not the UI strings: the round-4 banner promised "one random mine, and you'll see which" a day after 1.18, and the shop footnote said "a bought card goes to the pile" after 1.21. No tool sees it — grep `src/i18n/locales/*.json` for the old mechanic's words.
- **The locales must have identical key sets, plural forms included.** i18n is typed from `ru.json`, so a Russian `_few`/`_many` without English twins fails `typecheck`; English gets the same keys with the same word.
- **A word next to a changing number must not depend on it.** "2 очка / 5 очков" under the shop coin read as a glitch to the user; the label became a constant «очки». Where a plural is unavoidable (prices), the number sits inside the phrase, not next to a live counter.
- **Haptics go through `src/hooks/use-haptics.ts`**, never `expo-haptics` directly: plan item 9.1 hangs the settings switch there, and a direct call would ignore it.
- **Timers** — from timestamps (`startedAt` + `Date.now()`), never interval counters: the app gets backgrounded mid-round (§6).
- **Word packs** — JSON in `assets/word-packs/` (game data), not in `src/i18n/locales/` (interface texts) — different things, though both are "dictionaries". One file per language per pack (`classic.ru.json`, `classic.en.json`): the `id` is shared, the words are not translations of each other, and the pack's display name lives inside the pack. Because the words differ, the used-words storage key carries the language too — otherwise playing «дом» would also burn `house`. The language reaches the store from `_layout` (`setPackLanguage`); turning an i18next locale into a data language happens only in `src/hooks/use-pack-language.ts`.
- **AsyncStorage is the only storage**, accessed only through `src/storage`; screens and store never call it directly. Long-term data does not exist: profiles, player statistics, game history are forbidden by §14 — don't add them "for the future".
- **Russian is data, English is code.** Russian words (team nouns, adjectives, pack words) live in `assets/*.json` under English ids; every identifier a program reads — object keys, ids, union members — is English. A Russian string used as a lookup key is a bug: it ties code to text that will be localised. Names are never stored as built strings — a team is `adjectiveId` + `nounId`, a player is just its number (plus an optional typed-in `customName`), and the text is assembled only for display (`playerDisplayName`, `teamDisplayName`). That is also why renaming a team renames its players.
- **Grammar belongs to the data, never to the code.** Words live under English ids as `{ plural, singular }` in the case they are displayed in, and the assembly order is a template beside them (`{{adjective}} {{noun}}`, `{{noun}} {{number}}`) — French puts the adjective after the noun, and a hard-coded order is the localisation bug that stays invisible while only ru and en exist. Never `toUpperCase` a word in code: Turkish `i` uppercases to `İ`. Agreement is **avoided, not solved**: adjectives only ever appear in the plural (team names), and a player's name is a noun plus a number, so no gender is stored anywhere — rules 1.7 tried gendered singular adjectives and 1.8 dropped them. If that construction ever returns, follow ARCHITECTURE §3.1: an opaque agreement key on the noun, forms under it on the adjective, and the locale declares the classes.

## Verification without a test runner

There are no unit tests by decision (ARCHITECTURE), so each `src/game` and `src/store` item is checked by a **throwaway script**, then deleted before the commit:

- write `src/<module>/__check.ts` asserting the numbers from the matching SCENARIOS ids, compile it with `npx tsc <file> --ignoreConfig --outDir <tmp> --module commonjs --target es2020 --strict`, run with `node`, delete both the script and the output;
- the harness fakes what the module cannot reach: copy `src/` into a temp folder and `sed` the `@/assets/*` aliases to relative paths, and `@react-native-async-storage/async-storage` to an in-memory stub — that exercises the real `json-store`, not a mock of it;
- on Windows (Git Bash) the copy needs three more things, each learned the hard way: rewrite `@/…` imports to **literal** `../../` prefixes (`realpath --relative-to` returns an absolute path there, and `require` then points at `.ts` sources); make `zustand` resolvable with a junction `<tmp>/node_modules` → the project's `node_modules` (PowerShell `New-Item -ItemType Junction`); and remove that junction with `[System.IO.Directory]::Delete(<junction>)` **before** deleting the temp folder — a recursive delete follows the junction and empties the real `node_modules`. Add `--skipLibCheck` and set `globalThis.__DEV__ = true` for the store's invariant checks;
- put the verified table into the module's header comment (SCORE-01 → B +1, A 0). The comment is the only trace that remains.

**Anything with React in it cannot be checked this way.** For UI, prove what the machine can — `typecheck`, `lint`, `prettier`, and a Metro bundle request (`curl .../.expo/.virtual-metro-entry.bundle?platform=android&dev=true`, then grep it for the new testIDs) — then hand the user a concrete checklist of what only a device shows.

**The bundle proves imports, never styles.** NativeWind compiles classes through a separate CSS pipeline, so the JS bundle holds the class _strings_ and not a single palette value — grepping it for a new colour returns nothing even when everything works. A new token or an off-scale class (`w-9/10`, `text-body-xl`) is verified by running Tailwind itself: `npx tailwindcss -i src/global.css -o <tmp>/out.css --content <tmp>/probe.html` over a throwaway file that uses the class, then reading the generated rule.

The visual nudges the user asks for ("16 lower", "20 to the left", "5 more degrees") almost never land on the stock scale — it has no 30px spacing, no numeric `min-w`, nothing between 6° and 12° of rotation. Each one becomes a **named token** in `tailwind.config.js` with the reason written next to it, and when a nudge replaces an earlier one, the old token goes rather than accumulating dead values. Compute the target from the class the element already has (`top-3.5` is 14px at `inlineRem: 16`), not from a guess at what it renders.

## Animation and layout traps (each one cost a real bug)

- **A worklet cannot read a ref.** Reanimated captures closure values when the worklet is created, so `someRef.current` inside it is frozen at that moment. Callbacks reached from a worklet go through a **stable** JS function that reads the ref on the JS side (`useCallback(() => ref.current?.(), [])`), otherwise the animation keeps calling a callback built for a screen state that is long gone.
- **Don't cross threads per frame.** An animation that pushes state to React on every step tears: the transform updates on the UI thread while the content waits for a render. Build the whole strip once, animate it in one motion (see `name-reel.tsx`).
- **`onLayout` and `absolute inset-0` measure from different boxes.** A child's `onLayout` y is relative to its parent's content box; an absolutely positioned sibling spans the padding box. On any screen with padding they differ by exactly that padding — add `SCREEN_PADDING` from `screen.tsx` when placing an overlay against a measured area.
- **Overlays are layers, not routes.** A celebration or confirmation rendered as its own route lands in the navigation stack, and "back" then returns to it. Render it inside the screen and drop it with state.
- **Never change a transform class on a mounted element — swap the element instead.** NativeWind parses `rotate-*`, `translate-*`, `scale-*` (and `shadow-*`, `opacity-*`, `bg-white/30`) at runtime, and **changing** such a class on a live element races with expo-router's navigation context: the app dies with "Couldn't find a navigation context", pointing at an innocent `<View>` (nativewind#1536, #1557, #1711). The screen renders fine and crashes on the first re-render, which makes it look like a navigation bug. Fix: give the element a `key` that changes with the variant so React remounts it with a constant class, or mount/unmount two separate elements (see `mode-card.tsx`, `dropdown.tsx`). Toggling **colour** classes is safe — it is the runtime-parsed ones that bite.
- **The React Compiler lint is on and is usually right**: no reading refs during render, no `setState` inside an effect. Both rules caught real defects here, not style issues. It also forbids `sharedValue.value = …` in a component body ("This value cannot be modified") — Reanimated 4 has `.get()`/`.set()` for exactly that, and the animation still starts from an effect, never from render.
- **Nothing native blurs a sibling node.** `expo-blur` was installed and removed the same day: on Android `BlurView` blurs the window backdrop, not the `Text` next to it, so the "hidden" word stayed perfectly readable. Hiding content is a layer that _covers_ it — an opaque veil with its own texture (`spoiler-veil.tsx`), dropped by animating opacity. Blurring the letters themselves (`color` + `textShadowRadius`) fails for a different reason: the outline shows through and the word is guessable.
- **An uneven `interpolate` scale is a speed control, and a repeated keyframe is a pause.** `progress` runs linearly; what varies is how much of the cycle each segment gets. Give a 134px leg 26% and an 89px leg 10% and the first reads half as fast. Repeat a waypoint's coordinates three times in a row and the cat stands still for that long. No second animation, no state — the whole choreography is one array of numbers (`dodge-demo.tsx`).
- **To flip a static value mid-path, duplicate the knot.** Values can only be set at keyframes, so a tilt set at two distant corners drifts the whole way between them. Two points `±0.008` around the corner make the flip take ~100 ms while the coordinates barely move: the cat holds its lean along a leg and snaps it at the turn.
- **Cross-fading two drawings of the same thing flickers, however short the fade.** A 0.001-of-a-cycle edge is 8 ms against a 17 ms frame: usually the frame steps over it, but eventually one lands inside, both layers render at half opacity and their outlines show through each other — a one-frame blink every few loops. Where the swap must be invisible, opacity has to be **binary**: a worklet returning 0 or 1 (`isWithin` in `dodge-demo.tsx`), never `interpolate`.
- **Symmetric padding is not visual symmetry.** A drawing sits wherever its own box puts it: the sword's pivot is the middle of the **blade**, not of the sword, so after a 38° tilt the heavy pommel swings 60 below the axis while the thin tip reaches only 31 above. Equal margins left 44 of air above and 15 below. Centre by the **measured** ink — walk the real feature points through the same rotation — not by the box (`versus-overlay.tsx`).
- **The screen padding is part of the safe area, not an addition to it.** `Screen` adds 24 on every side and the inset was added on top, so the bottom carried 72px of nothing on gesture-nav Android. A thin gesture pill (and the iOS home indicator) is drawn _over_ content, so the design padding alone clears it; a three-button bar takes real space and must be added to. The background reaches the physical edge either way — it lives on the same node as the padding.
- **Art that leaves the layout box eats the gap.** A mine's horns sit on an absolutely positioned canvas and take part in no layout, so two plates 16 apart overlap: the horns spend 10 on each side. Set the gap from the **ink**, not the box — 36 in the layout is 16 to the eye — and write the arithmetic next to it.
- **A pinned header plus an inner ScrollView does not survive the keyboard.** The mine screen pinned the word and the timer and scrolled only the fields; the keyboard took height from the whole screen and the fields were left a two-line slit. A screen with inputs scrolls **as a whole** (`Screen isScrollable`), its button follows the fields through a `flex-1` spacer and hides while the keyboard is up.
- **Reserve the space that appearing content will take.** A 42px word draws slightly taller than its own line, so revealing it stretched the card by a couple of pixels and shoved the whole screen down. Fix the slot to the line height, give a changing label its fixed number of lines, and check both by running Tailwind — `min-h-*` and `h-*` do not behave alike.
- **A veil goes over the content, not instead of it.** Keeping the hidden word in the tree keeps the plate as wide as the word, so mines stand in a scatter of different lengths before anyone can read them. Removing the text collapses every plate to the same size and gives away more than it hides.
- **A text input under a drag gesture loses focus after one character.** `Pan` + `activateAfterLongPress` over a `TextInput`: the input swallows the touch, the gesture never sees the finger lift, activates after 200 ms, lifts the row and steals focus — the keyboard hides after the first letter. Do what `player-card.tsx` always did: the row rests as **text**, the input appears on tap with `autoFocus`, and dragging is off while it is open (`isDragEnabled` on `ui/reorderable-list.tsx`). Keep a row's state keyed by the row, not by its place (`{ key, value, isBlurred }`), or a reorder leaves it behind.
- **On a flip card, what both faces show sits in one place on both.** The price stood right-centre on the face and above the buttons on the back, and jumped on every flip. The fix is one identical right column on both faces, not a static layer over the card. Both faces are stacked, so only the visible one takes touches (`pointerEvents` switches with the angle) and only the visible one carries testIDs — two identical ids on screen break e2e.
- **Tailwind cannot see a class assembled from pieces.** `` `bg-${surface}` `` never reaches the build — classes are found as whole strings in the source — and the colour silently doesn't render. Use a lookup of full class names.
- **Animate many particles as a few fields, not one by one.** A hundred twinkling dots means a hundred shared values; three fields of dots cross-fading out of phase read as the same noise and cost three interpolations (`spoiler-veil.tsx`, same idea as `name-reel.tsx`).

## Repository gotchas

- `react-dom` in dependencies is pinned to the `react` version — the app doesn't use it, but without the pin npm breaks peer resolution on any next install. Do not remove.
- The app requests zero **dangerous** permissions (no runtime prompts ever) and has no network in gameplay — §14 bans online, analytics and ads in v1, so don't add dependencies that violate this. The two manifest entries are Android `VIBRATE` (from `expo-haptics`) and `MODIFY_AUDIO_SETTINGS` (from `expo-audio`) — both normal permissions, granted silently at install. `expo-audio` is configured in `app.json` with `recordAudioAndroid: false`, `microphonePermission: false` and background playback off: left at its defaults the plugin adds `RECORD_AUDIO` and a microphone usage string, and the app would start asking for a microphone it never uses. Verify after any SDK upgrade with `npx expo config --type introspect`.
- `babel.config.js` and `metro.config.js` exist on purpose (SDK 57 doesn't require them by default): both serve NativeWind (`jsxImportSource` + `withNativeWind`) — don't "clean" them on Expo upgrades.
- `babel-preset-expo` sits in `devDependencies` even though only `expo` depends on it: npm keeps its copy nested in `node_modules/expo/node_modules/`, while `babel.config.js` resolves the preset by name from the project root. Without the explicit entry Metro bundles nothing at all — `expo start` and `expo export` both die with `Cannot read properties of undefined (reading 'transformFile')`. Don't remove it; if a lockfile regeneration drops it, put it back with `npx expo install babel-preset-expo`.
- `metro.config.js` passes `inlineRem: 16` to `withNativeWind`. NativeWind defaults the rem base to 14 (React Native's default font size), which silently renders the whole stock Tailwind scale 12.5% smaller than the mockups — `h-14` becomes 49px instead of 56, `text-base` 14px instead of 16. The mockups are drawn in CSS pixels, so the base must stay 16. Don't drop the option.
- `src/components/ui/svg-colors.ts` is the one place palette values are allowed to live outside `tailwind.config.js`. `react-native-svg` knows nothing about `className` — NativeWind only reaches it through manual `cssInterop` registration — so `stroke` and `fill` need literal values. Change a colour there and in `tailwind.config.js` together; nothing catches the drift automatically.
- `src/components/ui/animal-shapes.ts` is **generated**, not hand-written: a script reads the approved preview canvas and emits the shape data. 350 path strings copied by eye collect typos that only show on a device. Redraw an animal in the preview first, then regenerate — and keep the keys in step with the ids in `assets/team-names.json` (a one-line node script compares the two lists).
- `ANIMAL_COLORS` in `svg-colors.ts` is a separate object from `SVG_COLORS` on purpose: the first describes a beaver's tail, the second means danger or success. Never colour an interface element from `ANIMAL_COLORS`, and never reach into `SVG_COLORS.tomato` for an illustration — that is how a drawing starts looking like a warning.
- Long-running Metro writes `.expo/types/router.d.ts`, and an instance started before a route folder existed can write a **corrupted** one (component files listed as routes), which fails `typecheck` and the pre-commit hook while a fresh clone is fine. Restart Metro after adding routes.
- **`core.autocrlf` is on and there is no `.gitattributes`**, so a checkout — including reverting a file in the IDE — writes it back with CRLF, and Prettier (`endOfLine: "lf"`) then fails `format:check` on a file whose content is byte-identical to what it wants. The pre-commit hook checks **every** `.ts`/`.tsx`, not just the staged ones, so one reverted file blocks an unrelated commit. `npx prettier --write` on it fixes the endings; git normalises them on staging, so the file contributes nothing to the diff. A `.gitattributes` (`* text=auto eol=lf`) or `endOfLine: "auto"` would end this for good — not done yet, the user knows.
- `nativewind-env.d.ts` declares `*.css` itself. The same declaration ships in `expo/types`, but that reaches TypeScript only through the generated `expo-env.d.ts`, which is gitignored — so on a fresh clone `npm run typecheck` (and the pre-commit hook) would fail on the `global.css` import before anyone runs `expo start`.
