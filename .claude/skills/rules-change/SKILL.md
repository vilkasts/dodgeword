---
name: rules-change
description: The ritual for changing Dodgeword game rules — synchronized edit of every related document (GAME_RULES, HOW_TO_PLAY, SCENARIOS, config, mockups, memory). Run for any change to rules, mechanics, balance numbers, purchases or rounds — before making the first edit.
---

# Changing the game rules

Dodgeword rules live in several synchronized artifacts. Any rules edit that doesn't propagate to all affected ones is a documentation bug. Work through the checklist without skipping.

## Checklist

1. **`docs/GAME_RULES.md`** — apply the change to the affected sections (§). Domain identifiers — only from §2; add new terms to §2. Check whether §12 (invariants) and §15 (state machine) are affected — they are the most often forgotten.
2. **Version and history:** bump the version in the file header and add an entry to «История изменений» (newest on top, with date and essence).
3. **`docs/HOW_TO_PLAY.md`** — the same change in human language, in the same edit. Tone — friendly, with humor, but the mechanics described precisely.
4. **`docs/SCENARIOS.md`** — update the affected scenarios (steps, expected numbers, testIDs); for a new mechanic — add scenarios with new stable IDs. Recalculate scenario numbers against the new §8/§3.
5. **`src/game/config.ts`** (if it exists) — the changed numbers; **`src/game`** — affected logic (that is a separate plan item; if the change is big — agree it with the user).
   **UI texts:** grep `src/i18n/locales/*.json` (both) for words of the old mechanic — banners, notes, hints, button labels. The docs are edited by this ritual, the strings are not, and they keep describing the old rules unnoticed (2026-09-23: the round-4 banner after 1.18, the shop footnote after 1.21). A stale string is fixed in the same change.
6. **Mockups** — if the change is visible on screens: update the canvas boards (see `docs/DESIGN.md`; re-read live files before publishing) and the snapshot `docs/design/mockups/`.
7. **Project memory** — if the change cancels or adds an "irreversible decision", update the `rules-decisions` memory note.
8. **Trademarks:** check new names/terms against the forbidden list in CLAUDE.md (no trap+word combinations, no other games' names).
9. **Report to the chat:** as a list — what changed in the rules, which files were touched, the new rules version, which scenarios were added/changed.

## Notes

- Mark disputable balance numbers with `⚠ проверить` and add the question to §16.
- If the change affects already-implemented code — propose a new item in `docs/PLAN.md` to the user; never silently edit code.
