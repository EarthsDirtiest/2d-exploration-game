# The Lantern Wilds

An original 2D exploration and combat adventure across three procedurally generated islands.

[Play on GitHub Pages](https://earthsdirtiest.github.io/2d-exploration-game/), or serve the project with `python3 -m http.server`.

## How to play
- **WASD / arrow keys** — move
- **Space / click** — attack nearby enemies; hold Space to keep attacking
- **Shift** — dodge using stamina
- **Q** — drink a healing potion
- **E** — interact with lanterns, chests, merchants and the sanctuary
- **I** — weapon inventory
- **M** — map (including the current seed)
- **J** — journal and lore
- **Esc** — pause or close a panel
- Touch devices use the joystick and action buttons.

## Campaign
The Isle of Veil, Drowned Vale, and Crown of Ash form a three-chapter journey. Awaken 14 lanterns across the islands, fight the Hollow Warden, Tidebound Oracle and Ashen King, and restore the last dawn. Each chapter contains eight randomly placed supply and treasure chests, six hidden keepsakes, and its own lore. Six regular enemy species become stronger across chapters and farther from camp. Earn XP to improve health and damage; find and purchase twelve different weapons.

Defeat monsters and pick up their coins. Visit the Iron Lantern shop for weapons and healing potions. Rest in camp to heal, or find potions and special weapons in chests. The optional fortune table uses earned fictional coins only (no real-money purchases or prizes). Guardians reset after death or retreat, and their attack phases change with health.

New journeys generate a random seed; maps, roads, chests, lanterns and encounters are deterministic for the seed and chapter. Prior saves retain their classic first island, existing gear and discoveries. Current world, chapter, loot, currency, player XP, and progress all save locally; no external libraries, services or accounts are needed to play.

## Development tests
Run `node tests/game.test.cjs` from the repository. Add `--stress` for 60 more generated-world reachability checks. The tests use a minimal DOM/Canvas mock and cover the actual game state, collision, economy, combat, all three guardians, victory and legacy-save migration; real browser rendering is tested separately.

Original world, art, and game code generated with Canvas and vanilla JavaScript.
