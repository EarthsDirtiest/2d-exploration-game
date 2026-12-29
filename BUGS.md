# Defect log

## 2026-12-29 — Boss encounter freezes the game (fixed)

**Reported:** Entering the Rootbound Sanctum boss room and choosing “Challenge guardian” caused the player to disappear, the Hollow Warden not to appear, and movement to stop.

**Severity:** Critical — blocked campaign progression. The same renderer affected all four guardians.

### Mistakes

1. Boss creation used an undeclared chapter property, `bossColor`, rather than the chapter's existing `color`. When the boss renderer appended an alpha suffix to the undefined value it generated the invalid color `undefined40`.
2. The Canvas gradient rejected that value. The exception occurred before the player was drawn and before the next animation frame was scheduled. This made the game appear to freeze even though the boss had spawned in the game state.
3. Prior automated combat tests primarily verified state and boss logic; their permissive Canvas mock accepted invalid gradient colors, and they did not run the actual render loop immediately after challenging each guardian. The earlier browser smoke test verified the title, menus and overworld, not a complete boss encounter.

### Resolution

- Boss stats now use each chapter's declared RGB color, with the existing valid guardian color as a defensive fallback.
- Added `tests/boss-render.test.cjs`: runs the actual animation-frame callback after pressing Challenge in every boss room. It checks that the player and boss are drawn, movement still works, frames continue to be scheduled, attacks and shields render correctly, and an active encounter loads from its existing save.
- Reproduced the original exception both with strict gradient validation and with a native Canvas implementation. The four-boss regression test passes after the fix in both modes.
- Updated the game script cache revision to 11. No change to save keys or saved campaign progress. Resuming an active encounter restarts that boss at full health as before.

### Remaining verification

Automated rendering tests exercise the real game JavaScript using simulated DOM events and, optionally, a native Canvas renderer. They are not a complete human playthrough in every browser or controller configuration. Before a full release, play each boss from the regular game UI on desktop and mobile, including shield phases and a saved-fight reload.
