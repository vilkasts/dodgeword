---
name: rules-sync
enabled: true
event: file
conditions:
  - field: file_path
    operator: regex_match
    pattern: (GAME_RULES|HOW_TO_PLAY)\.md$
---

📋 **You are editing the game rules — they live in several files at once.**

Sync checklist (full ritual — the `/rules-change` skill):

- `GAME_RULES.md` and `HOW_TO_PLAY.md` change **in the same edit** — check the other file;
- the version in the GAME_RULES.md header is bumped and an entry added to «История изменений» (newest on top);
- affected scenarios in `SCENARIOS.md` updated (steps, numbers, testIDs);
- balance numbers live only in `GameConfig`; if code is already implemented — a PLAN.md item is needed;
- if the change is visible on screens — update the mockups (canvas + snapshot).
