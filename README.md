# The Lantern Wilds — Connected World Campaign

An original single-player, top-down 2D exploration action RPG. Explore one connected continent, learn keeper arts, solve dungeon puzzles, defeat guardians, restore three lanterns and confront the Eclipse Harbinger.

[Play on GitHub Pages](https://earthsdirtiest.github.io/2d-exploration-game/). The game needs no account or external service. For local development, serve this directory with `python3 -m http.server`.

## Controls

| Action | Keyboard | Touch | Xbox / Steam Deck | PlayStation |
| --- | --- | --- | --- | --- |
| Move | WASD / arrows | Joystick | Left stick / D-pad | Left stick / D-pad |
| Attack (hold to repeat) | Space / click | Attack | X | Square |
| Interact | E | Interact | A | Cross |
| Dodge | Shift | Dash | B | Circle |
| Drink potion | Q | Heal | Y | Triangle |
| Inventory | I | Gear button | RB | R1 |
| Skill tree and runes | K | Skills | RT | R2 |
| Map | M | Map | LB / View | L1 / Create |
| Journal / keeper arts | J | Journal | LT | L2 |
| Pause / close panel | Esc | Pause / close | Menu / B | Options / Circle |
| Navigate menus | Mouse / Tab | Tap | Stick / D-pad, A to select | Stick / D-pad, Cross to select |
| Scroll long panels | Mouse wheel | Swipe | Right stick | Right stick |

Controller support uses the browser's Gamepad API. Open Controller from the title or pause menu to see the detected device, live input, reset the controller connection, temporarily switch to touch/keyboard, or enable the fallback mapping for an unmapped standard-shaped device. Connect a compatible controller by USB or Bluetooth, open the game in a focused browser tab, then press and release a controller button. The first press may only expose the device to the browser. Controls and interaction prompts switch automatically with the active input. In the character editor, left/right changes a focused appearance selector; select the name field to open a controller-operated keyboard. Disconnecting an active controller pauses the game. Standard-mapped devices are supported automatically. Recognized Xbox/PlayStation-style devices with two sticks and at least 16 buttons can also use the compatibility layout; the explicit fallback switch lets you try that layout for other unmapped devices, but their button assignments may differ. Unusual layouts may need an OS or Steam Input mapping. No multiplayer services are used.

## Display and sound

- The game fills the available viewport, with essential menus and a small minimap at the top and health at bottom center. The Journal contains the current objective; the Field Guide lists controls.
- Fullscreen is available in the title menu and Pause. On iOS, use Safari's Add to Home Screen if the Fullscreen API is unavailable; the installed web app can run without the normal browser toolbar.
- Touch controls can be resized, moved and faded independently using Touch controls in the title or pause menu. Portrait and landscape layouts are saved separately. The touch layer is hidden whenever the browser exposes a compatible connected controller.
- Original regional music, dungeon and guardian scores, restoration and victory cues, environmental ambience, and six effects are served from `audio/`. Audio starts after a browser-approved input; the Audio menu lets you enable it and set independent volume levels. Browser policies may require an initial tap or key press, even for controller players.
- The opening and each restored lantern have skippable animated panels, respecting reduced-motion preferences.
- Puzzle revision 2 preserves all previously solved puzzles, rewards, lanterns and achievements. An unfinished puzzle whose rules changed restarts from its new initial state.

## The campaign

The overworld is a persistent connected map with three distinct lantern regions and a final region. Instead of collecting scattered outdoor lights, find the keeper, learn an art, solve the entrance's environmental puzzle, enter the dungeon, solve its chamber puzzle, defeat its guardian, and **manually light its lantern**. Each guardian awards a new permanent keeper art used to open the next region. The final spire is sealed until all three regional lanterns have been lit. Its guardian ends the campaign and displays a victory screen with the active play time and discoveries.

| Region | Dungeon | Entrance puzzle | Dungeon puzzle | Guardian | Art earned |
| --- | --- | --- | --- | --- | --- |
| Hearthwood | Rootbound Sanctum | Ring the two forest songstones using Resonance, taught by Keeper Sable | Three-tone melody | Hollow Warden | Stonecall |
| Drowned Vale | Sunken Archive | Raise both buried counterweights | Linked pressure stones (four coupled lamps) | Tidebound Oracle | Tideweave |
| Crown of Ash | Glassfire Citadel | Open the cooling sluices in order | Route the light beam through three rotating water mirrors | Ashen King | Flameward |
| Eclipse Heights | Eclipse Spire | Restore all three lanterns and open the cursed gate | Five-step keeper brazier sequence | Eclipse Harbinger | Victory |

The main road network and dungeon room geometry are authored to ensure puzzles are consistent and solvable. Seeds vary terrain decoration, loot positions, enemy positions and some encounters. The journal tracks arts and campaign objectives. Three optional keepsake quests, hidden ability-locked caches and discovered-camp fast travel encourage returning to older regions. Quest, cache and puzzle rewards are granted only once.

The intended campaign is a compact adventure under two hours, with no mandatory shop grinding. Each regional dungeon has a guaranteed chest weapon before the boss; spending coins, finding upgrades, buying weapons, side quests and additional exploration are optional. Actual player completion times and difficulty still need broader first-time-player playtesting; there is no hard countdown limit.

## Boss encounters

| Guardian | Solo health | Mechanics |
| --- | ---: | --- |
| Hollow Warden | 3 × 700 (2,100 total) | Each of the first two depleted bars raises an invincible barrier. Defeat two, then three Oathguards. |
| Tidebound Oracle | 2 × 1,550 (3,100 total) | Ranged fan volleys, radial rings and close-range undertow pulses. Cleanse three tidal seals between lives. |
| Ashen King | 5,200 | Two invulnerable 12- and 16-second firestorms at health thresholds. Dodge telegraphed meteor circles while remaining inside the arena. |
| Eclipse Harbinger | 6,300 | Shields itself in an eclipse. Kindle a glowing Flameward brazier to expose it for 14 seconds; evade alternating beam attacks and radial volleys, with crossing beams below half health. Repeat when the shield returns. |

Each boss can be defeated only once. Retreating, dying or reloading resets an unfinished encounter, not solved puzzles or completed victories. Summoned Oathguards and shield phases never award repeatable XP or coins.

## Progression, loot and economy

Nine normal enemy species across regions (three regional additions: Tideclaw, Cinder Hound and Ashen Seer). Enemy level caps are 5, 15, 30 and 30 respectively. Enemies spawn at the player's level or one below, clamped to their home region's cap. Old-region XP falls to 1–4% above that cap (minimum 1 XP). Character levels cap at 30. Each level grants one skill point: invest in Vanguard (damage and speed), Guardian (health and defense), or Wayfarer (movement and stamina).

Collect twelve weapons. Shop weapons cost 350–11,000 coins, and healing potions cost 75 coins. Earn fictional coins from monsters, bosses, puzzles, crates and side quests. The optional fortune table uses earned fictional currency only. There are no real-money purchases or prizes. Each player holds a maximum of five potions and three runes. Rune discoveries can be declined or used to permanently replace one equipped rune. Camps provide free healing. Death returns you to a safe camp/checkpoint without removing coins, learned arts, gear or solved puzzles.

## Saves and availability

The connected campaign saves progress, current scene and position, fog, gear, currency, arts, puzzles, defeated bosses, restored lanterns, caches, quest completions, camp visits, runes and skill allocations in local storage. The new save key is `lantern-wilds-campaign-v2`; the earlier island save (`lantern-wilds-v1`) is not overwritten, but its incompatible campaign layout is not migrated. Character appearance is retained. Browser storage clearing removes local saves.

Multiplayer is intentionally disabled for this release. The previous transport source is retained in the repository but no relay script or multiplayer entry is loaded by the game. No changes to the Supabase backend are required.

## Release verification

Run:

```sh
node --check game.js
node tests/boss-render.test.cjs
node tests/controller.test.cjs
node tests/game.test.cjs --stress
node tests/multiplayer.test.cjs
node tests/transport.test.cjs
```

The current game tests execute the actual JavaScript in a minimal DOM/Canvas mock. They verify connected-world pathfinding, locked region and dungeon doors, the required arts, wrong-answer resets, all seven puzzles, four different boss encounters, shield invulnerability, one-time rewards, lantern lighting, final victory, returns to earlier regions, quests, camp travel, deterministic seeded landmarks, save/reload, economy and progression caps. Stress mode tests six additional seeds across the four regions and four dungeons. The boss-render regression checks the actual animation frame after challenging each guardian, strict gradient validation, player/boss drawing, movement, attacks, shield phases and resuming an active encounter. When the optional `@napi-rs/canvas` package is installed, run `node tests/boss-render.test.cjs --native-canvas` to exercise native rendering as well. The controller test simulates standard gamepad input, independent control arming with held triggers and stick drift, mobile focus recovery, missing mappings, disconnects, temporary touch fallback, and API read recovery. The multiplayer test verifies that multiplayer is disabled. The retained transport test exercises the legacy relay independently; it is not active in the game.

See [BUGS.md](BUGS.md) for the defect log and regression details.

Before marketing as a fully polished v1.0, complete first-time-player playtests on both desktop and touch devices, measure completion-time and difficulty, tune readability and the optional shop economy based on feedback, and check accessibility and browser compatibility. The campaign is playable without those future polish tasks.

Original game code, art, world layout, lore and characters, rendered with Canvas and vanilla JavaScript.
