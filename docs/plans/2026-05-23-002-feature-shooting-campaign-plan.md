---
status: completed
created: 2026-05-23
type: feature
deepened: false
---

# Playkemon Shooting Campaign Plan

## Problem Frame

Extend the existing Blaster Fields shooting mode into a level-based survival campaign. The player chooses a character with a distinct ability, survives varied baddies, gathers healing drops, defeats a final boss, and earns coins for shop progression across a 500-level campaign.

## Scope

In scope:

- A playable shooting campaign loop inside the existing shooting mode.
- Data-driven level scaling for 500 levels.
- Selectable characters with different abilities.
- Multiple baddie types with distinct movement or health behaviour.
- Healing pickups, per-baddie coin rewards, boss coin rewards, and clear or game-over outcomes.
- Shop items for weapons, armour, and helpful items that affect the shooting campaign.
- Focused simulation tests for campaign progression, rewards, shop purchases, and combat helpers.

Out of scope:

- New asset downloads, account systems, online saves, leaderboards, or multiplayer.
- Manually authored layouts for all 500 levels.
- A full RPG equipment screen separate from the current shop panel.
- New mini-game modes beyond the shooting campaign.

## Requirements Traceability

- "A shooting game" maps to extending `src/game/modes/shooting.js` rather than adding a separate game shell.
- "A character ... needs to stay alive from the baddies till the final boss comes out" maps to level objectives, enemy defeats, boss spawning, and player health survival.
- "Different characters have different abilities" maps to campaign character state and ability effects used by the shooting mode.
- "GAME OVER" and "YOU CLEARED THE LEVEL!" map to explicit end-state snapshots rendered by the canvas and announced by the DOM UI.
- "Things to heal the player" maps to healing pickups spawned during combat.
- "When the player kills a baddie ... they get 3 coins" maps to fixed baddie rewards before charm multipliers.
- "Different types of baddies" maps to small, tank, and sprinter enemy archetypes.
- "When they kill the boss they get around 100 - 1000 coins depending on the level" maps to a capped boss reward formula based on campaign level.
- "Loads of weapons, characters, armour and different items" maps to a broader shop catalogue with campaign-impacting upgrades and purchases.
- "A freezy knife that costs 350 coins ... can freeze the baddies" maps to a purchasable freeze item that slows or freezes enemies on hit.
- "500 levels ... get harder" maps to data-driven difficulty scaling and persisted campaign level.

## Existing Patterns to Follow

- Keep gameplay rules in mode modules and shared simulation helpers, with `src/game/phaser/scenes/PlayScene.js` acting as a thin bridge.
- Keep dense status, shop, and action controls in the DOM via `src/ui/appUi.js`.
- Keep persistent state serialisable through `src/game/simulation/state.js` and `src/game/simulation/save.js`.
- Keep shop data declarative in `src/game/content/shop.js` and use existing economy functions for pricing and purchases.
- Keep automated coverage in `tests/simulation.test.mjs`, which already exercises economy and normalisation rules.

## Key Technical Decisions

- Model 500 levels with formulas rather than hand-authored level files, so the campaign is complete without creating hundreds of brittle records.
- Store selected character, unlocked characters, equipment-style upgrades, and campaign level in shared state so progress survives reloads.
- Represent weapons, armour, and special items as shop targets on existing state groups to avoid building a separate inventory system.
- Add shooting-specific helper functions for level metadata and reward formulae so tests can cover campaign behaviour without needing Phaser.
- Make level clear and game over visible in both snapshot data and rendering, because canvas-only text is easy to miss in DOM status checks.

## Implementation Units

### U1 - Campaign State and Shop Catalogue

Files:

- `src/game/simulation/state.js`
- `src/game/content/shop.js`
- `src/game/simulation/economy.js`
- `src/ui/appUi.js`
- `tests/simulation.test.mjs`

Behaviour:

- Add shooting campaign progress with current level, cleared level, selected character, unlocked characters, and shooting item upgrades.
- Add shop entries for weapons, armour, character unlocks, and special items including the freezy knife.
- Render campaign-relevant inventory/status entries without breaking existing modes.
- Preserve existing saves by normalising missing campaign fields.

Test scenarios:

- Default state starts at shooting level 1, has at least one unlocked character, and has no paid campaign items.
- Malformed save data is repaired to valid campaign fields.
- A character unlock can be bought and recorded.
- The freezy knife costs 350 coins and updates the expected item field.
- Max-level weapon or armour purchases stop at their configured cap.

### U2 - Shooting Campaign Rules

Files:

- `src/game/modes/shooting.js`
- `tests/simulation.test.mjs`

Behaviour:

- Add level metadata, character definitions, enemy archetypes, healing rules, and boss reward calculations.
- Award 3 base coins for each normal baddie defeat.
- Spawn a final boss after the required number of baddies are defeated.
- Award a boss reward between 100 and 1000 base coins according to level.
- Progress to the next level after the boss is defeated, up to level 500.

Test scenarios:

- Level metadata scales enemy requirements and difficulty between levels 1, 250, and 500.
- Normal baddie rewards return exactly 3 base coins before multipliers.
- Boss rewards are 100 at early levels and never exceed 1000 at level 500.
- Clearing level 1 advances the campaign to level 2 and records the clear.
- Clearing level 500 leaves the campaign capped at level 500.

### U3 - Player Characters, Abilities, and Items in Combat

Files:

- `src/game/modes/shooting.js`
- `src/ui/appUi.js`
- `tests/simulation.test.mjs`

Behaviour:

- Provide multiple character choices with distinct abilities, such as balanced shooting, bonus health, faster movement, or higher boss rewards.
- Let the player cycle between unlocked characters from the shooting action controls.
- Apply weapon, armour, and special item effects during shooting combat.
- Apply the freezy knife as a hit effect that slows enemies for a short time.

Test scenarios:

- Character selection only moves through unlocked characters.
- Armour increases effective survivability in the shooting mode.
- Freezy knife ownership causes bullet hits to apply a freeze timer to enemies.
- Character ability metadata is exposed in the shooting snapshot for UI status.

### U4 - End States, Boss Presentation, and Healing

Files:

- `src/game/modes/shooting.js`
- `src/game/phaser/view/drawing.js`
- `src/ui/appUi.js`

Behaviour:

- Render a downed player pose and `GAME OVER!` when health reaches zero before the boss is defeated.
- Render `YOU CLEARED THE LEVEL!` when the boss is defeated.
- Render boss health, campaign level, selected character, and baddies remaining in the status panel.
- Spawn healing pickups during the level and allow player collision to restore health.

Test scenarios:

- Health reaching zero sets a terminal game-over snapshot.
- Defeating the boss sets a terminal level-clear snapshot and emits a reward event.
- Healing pickups do not raise health above the level's maximum health.

### U5 - Verification and Browser Smoke Check

Files:

- `tests/simulation.test.mjs`
- `README.md`

Behaviour:

- Document the expanded shooting campaign controls and shop progression.
- Run automated simulation tests.
- Serve the static app and smoke-test the shooting campaign in a browser at desktop and narrow viewport sizes.

Test scenarios:

- `node --test tests/simulation.test.mjs` passes.
- The game boots, enters Shooting, displays level and character status, can fire, can change character when more than one is unlocked, and shows terminal messages for game over or level clear.

## Dependencies and Sequencing

1. U1 expands persistent state and shop data, because combat and UI need those fields.
2. U2 adds campaign formulae and rewards, which can be tested without browser rendering.
3. U3 connects characters and item effects to combat.
4. U4 makes the requested win and loss states visible to players.
5. U5 verifies the result and updates player-facing documentation.

## Risks

- The requested content volume is large, so this implementation should make all 500 levels playable through scaling rather than handmade level content.
- The current app has no package-managed build setup, so verification should continue to use the static browser app and Node's built-in test runner.
- Browser smoke tests may need a static server because the Phaser script is loaded from a CDN.

## Verification Plan

- Run `node --test tests/simulation.test.mjs`.
- Serve the repo with `python -m http.server 4173` or another free port.
- Use the browser to enter Shooting, check status and controls, defeat enemies enough to see boss flow where practical, verify shop purchases, and capture screenshots for visual sanity.
