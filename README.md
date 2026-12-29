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

## Co-op multiplayer (v5)

- On the title screen, choose **Customize character**, set a name and appearance, and save it. Appearance is stored locally and applies to single-player and online.
- Choose **Multiplayer → Create lobby**. Share the ten-character code; up to three friends can join from the same game page via **Join lobby**. The host can start the adventure at any time, and friends may join an active expedition.
- The host simulates the generated world, enemy AI, projectiles, guardians, loot, and chapter progress. Guests send movement and action inputs. Each wayfarer has individual health, stamina, equipped weapon, appearance, and name. The party shares unlocked weapons, coins, potions, XP, discoveries, and campaign progress. The fortune table remains single-player only to avoid wagering the whole party's funds.
- The host leads chapter travel. Keep the host tab open and active; ending the expedition or losing the host disconnects the other players. Co-op sessions are temporary and do not overwrite local single-player saves.
- Online play uses a separate Supabase project on its free plan. Supabase Realtime relays messages over secure WebSockets rather than WebRTC, so no peer connection or port forwarding is required. The host still simulates the world. The invite code is hashed into an ephemeral room topic; no game state is stored in the database, and no player account is required. Use only invite codes shared by people you trust. The free Realtime plan has monthly usage and throughput limits; snapshots and movement packets are rate-limited to reduce usage. Host migration and persistent online saves are not configured.

Tests: `node tests/game.test.cjs` and `node tests/multiplayer.test.cjs` and `node tests/transport.test.cjs`. The multiplayer tests simulate separate game clients, host validation and synchronized progression; the transport tests exercise server subscription, invite discovery, relayed messages, and disconnects.
