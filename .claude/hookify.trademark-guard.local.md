---
name: trademark-guard
enabled: true
event: file
pattern: (?i)trap[\s_-]?word|word[\s_-]?trap|tripword|traptalk|tripwire|word[\s_-]?mines|mouth[\s_-]?trap|booby[\s_-]?trap|loose[\s_-]?lips|pitfall|blurt
---

⚠️ **Possible trademark violation!**

The text being written contains a forbidden combination (trap+word, Tripwords, Word Mines, Booby Trap, Pitfall, Tripwire, Blurt, etc.) — see CLAUDE.md "Forbidden names".

**Project rule:** these names must not be used anywhere — not in identifiers, not in UI texts, not in docs or commits. The domain term is `bombWord`/`BOMB_HIT`; the word `trap` alone is fine (`traps.ts`, `TRAP_SETUP`).

If this is a deliberate mention in documentation about the ban itself (CLAUDE.md, rules history) — proceed. Otherwise — replace with a neutral synonym; when in doubt, ask the user.
