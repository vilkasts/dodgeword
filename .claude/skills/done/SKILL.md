---
name: done
description: Close the current Dodgeword plan item — checks, tick-off in PLAN.md, report to the user, commit proposal. Run when work on an item is finished, or when the user says «закрывай пункт», «пункт готов», "close the item".
---

# Closing a plan item

You have finished work on a `docs/PLAN.md` item. Walk the closing ritual strictly step by step; if any step fails — the item is NOT closed, fix it and rerun the ritual.

## Steps

1. **Checks:** `npm run lint` and `npm run typecheck` — both must be green. Red — fix and repeat.
2. **Criterion check:** open the current item in PLAN.md and its «Готово, когда». Honestly verify every criterion (including the referenced `SCENARIOS.md` scenarios — walk them step by step against the real behavior/code). Not met — the item does not close.
3. **Constraint self-check:** the new code has no rules numbers outside `GameConfig`, no UI strings bypassing i18next (ru + en both), no forbidden trap+word combinations, `src/game` stayed pure, interpolations are in the nominative case.
4. **Tick-off:** change `- [ ]` to `- [x]` for this item in `docs/PLAN.md`. This item only.
5. **Report to the chat** (mandatory, use this template):
   - **Item N.N closed**: what exactly was done (files, essence);
   - **How to verify**: concrete manual steps (what to run, where to tap, what must happen) + which SCENARIOS.md scenarios this covers;
   - **Notes**: trade-offs, deferred things, questions (if any).
6. **Propose a commit** in one line: `DW-<next number>: <short English description>` — but do NOT commit without the user's consent.
7. **Stop.** Do not start the next plan item — wait for the user's approval (see CLAUDE.md "Workflow").
