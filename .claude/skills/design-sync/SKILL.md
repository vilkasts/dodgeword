---
name: design-sync
description: Dodgeword design sync — refresh the repo snapshot of mockups from the live canvas (or publish agent-side edits to the canvas). Run after the user edits the canvas by hand, or whenever docs/design/mockups/ may be stale.
---

# Design synchronization

The live canvas (URL — in `docs/DESIGN.md`) is the source of truth for mockups; `docs/design/mockups/` is the offline snapshot in the repo. This skill aligns them.

## Canvas → repository (the main direction)

1. Read `docs/DESIGN.md` — take the canvas URL.
2. With the Artifact tool (`action: "read"`) read `project/canvas.json` from the canvas — get the current board list.
3. Read every `project/<board>.dc.html` (batch via `paths`) and save the contents to `docs/design/mockups/<board>.dc.html`; `canvas.json` — same place. Boards removed from the canvas — delete from the snapshot; new ones — add.
4. Compare with the previous snapshot (git diff): if the user changed colors/typography/component rules on the canvas — check whether `docs/DESIGN.md` (tokens, rules) has drifted, and update it.
5. Report to the chat: which boards changed/appeared/disappeared, whether tokens changed.

## Repository → canvas (after the agent edits mockups)

1. Make edits in local copies of the sources and publish to the canvas per the Artifact tool rules: re-read the live files before publishing (the user may have edited the canvas — on conflict the publish returns the fresh version; merge your edits onto it, never overwrite someone else's work).
2. After a successful publish, immediately refresh the snapshot with the same files.
3. Send `canvas.json` only when the layout/board set changes; when merging, preserve every key of the live version (including service keys `attachments`, `pages`, `w` on notes).

## Invariants

- After a sync, snapshot and canvas are identical in board contents.
- Mockups obey `docs/DESIGN.md` (tokens, OFL fonts, nominative case in texts) and never contradict `SCENARIOS.md`; spotted a contradiction — report it, scenarios and rules outrank mockups.
