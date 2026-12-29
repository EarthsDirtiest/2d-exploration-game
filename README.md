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
- **K** — character progression, skill tree, and rune discoveries
- **M** — map (including the current seed)
- **J** — journal and lore
- **Esc** — pause or close a panel
- Touch devices use the joystick and action buttons.

## Campaign
The Isle of Veil, Drowned Vale, and Crown of Ash form a three-chapter journey. Awaken 14 lanterns across the islands, fight the Hollow Warden, Tidebound Oracle and Ashen King, and restore the last dawn. Each chapter contains eight randomly placed supply and treasure chests, six hidden keepsakes, and its own lore. Six enemy species spawn at the party/player level or one level below, with island caps of 5, 15, and 30. Respawns and distant unengaged enemies re-scale; enemies already fighting keep their level. Guardians are fixed at their island caps. Low-level enemies grant less XP; above an island cap, repeated enemy XP falls to 1–4% (minimum 1 XP). Character levels cap at 30. Earn XP to improve base health and damage; find and purchase twelve weapons.

Defeat monsters and collect their coins. Shop weapons cost 350–11,000 coins, and potions cost 75 coins. Each player can carry at most five healing potions; excess chest or boss supplies are not added. Rest in camp to heal, or find potions and special weapons in chests. The optional fortune table uses earned fictional coins only (no real-money purchases or prizes). Bosses have distinct attack patterns and gated encounters. Completed bosses award coins and XP once; their summoned enemies and phase objectives do not provide repeatable rewards.

New journeys generate a random seed; maps, roads, chests, lanterns and encounters are deterministic for the seed and chapter. Prior saves retain their classic first island, existing gear and discoveries. Current world, chapter, loot, currency, player XP, and progress all save locally; no external libraries, services or accounts are needed to play.

## Boss encounters
Each guardian has a unique original appearance, attack pattern, and phase objective. Health scales by 40% for every additional party member present at the beginning of the attempt; the health scale is fixed for that attempt. Leaving the encounter as a whole party or dying in solo resets its lives and objectives. Active encounters restart from the beginning when an unfinished solo game is loaded.

| Guardian | Solo health | Mechanics |
| --- | ---: | --- |
| Hollow Warden | 3 × 480 (1,440 total) | Each of the first two depleted bars raises an invincible barrier. Defeat two, then three Oathguards (more in larger parties) to break it. Melee slams and faster attacks escalate each life. |
| Tidebound Oracle | 2 × 1,150 (2,300 total) | Ranged fan volleys, radial rings and close-range undertow pulses. Between lives, approach and interact with three tidal seals to cleanse them and break its shield. |
| Ashen King | 3,900 | One continuous health pool. At two-thirds and one-third HP, the King becomes invulnerable during 12- and 16-second firestorms. Dodge telegraphed meteor circles; the timer advances only while a party member stays inside the glowing arena ring. |

Boss HUD shows separate life bars, invulnerability, remaining summons/seals or the firestorm countdown. All shape and phase state is synchronized by the host, including late joins mid-encounter. A final defeat unlocks the existing chapter passage or victory screen.

## Character progression
Each level beyond level 1 grants one skill point, including points from existing XP. Spend points in three independent branches: Vanguard (damage and attack speed), Guardian (health, defense and potion healing), or Wayfarer (movement, stamina recovery and dash cost). Invest two points in the preceding node to unlock the next. Skill choices are personal and permanent for the journey.

Three rare/ancient chests per island contain one of nine unique runes. Rune discoveries go to every current party member, and late joiners can review existing party discoveries. Players independently equip up to three runes. When all slots are occupied, choose a rune to permanently sacrifice in exchange for the new buff, decline the discovery, or close the menu and decide later. Skill allocations, rune slots, pending discoveries and potion count persist in solo saves; co-op builds are session-only. Older saves keep their XP and gear, are clamped to five potions, and receive rune offers for previously opened eligible chests and completed islands.

## Development tests
Run `node tests/game.test.cjs` from the repository. Add `--stress` for 60 more generated-world reachability checks. The tests use a minimal DOM/Canvas mock and cover the actual game state, collision, economy, combat, all three guardians, victory and legacy-save migration; real browser rendering is tested separately.

Original world, art, and game code generated with Canvas and vanilla JavaScript.

## Co-op multiplayer (v7)

- On the title screen, choose **Customize character**, set a name and appearance, and save it. Appearance is stored locally and applies to single-player and online.
- Choose **Multiplayer → Create lobby**. Share the ten-character code; up to three friends can join from the same game page via **Join lobby**. The host can start the adventure at any time, and friends may join an active expedition.
- The host simulates the generated world, enemy AI, projectiles, guardians, loot, and chapter progress. Guests send movement and action inputs. Each wayfarer has individual health, stamina, equipped weapon, potions, skill allocation, runes, appearance, and name. The party shares unlocked weapons, coins, XP, rune discovery opportunities, and campaign progress. Chest potions go to the player who opens the chest. Players must refresh updated game versions before joining the same lobby. The fortune table remains single-player only to avoid wagering the whole party's funds.
- The host leads chapter travel. Keep the host tab open and active; ending the expedition or losing the host disconnects the other players. Co-op sessions are temporary and do not overwrite local single-player saves.
- Online play uses a separate Supabase project on its free plan. Supabase Realtime relays messages over secure WebSockets rather than WebRTC, so no peer connection or port forwarding is required. The host still simulates the world. The invite code is hashed into an ephemeral room topic; no game state is stored in the database, and no player account is required. Use only invite codes shared by people you trust. The free Realtime plan has monthly usage and throughput limits; snapshots and movement packets are rate-limited to reduce usage. Host migration and persistent online saves are not configured.

Tests: `node tests/game.test.cjs` and `node tests/multiplayer.test.cjs` and `node tests/transport.test.cjs`. The multiplayer tests simulate separate game clients, host validation and synchronized progression; the transport tests exercise server subscription, invite discovery, relayed messages, and disconnects.
