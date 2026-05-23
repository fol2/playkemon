---
status: completed
created: 2026-05-23
type: feature
deepened: false
---

# Playkemon Mini-Game Arcade Plan

## Problem Frame

Build Playkemon as a browser game hub with several playable activities inside one cohesive experience. The first version should feel like a real game rather than a landing page: players can pick a mode, earn shared coins, spend coins on upgrades or care items, and keep progress in the browser.

## Scope

In scope:

- A Phaser 2D canvas game with a DOM menu and HUD.
- Four playable modes: shooting, racing, gardening, and pet care.
- A shared wallet, inventory-style upgrades, and local save data.
- Keyboard and pointer controls that work on desktop and basic touch devices.
- Focused automated tests for shared simulation and economy rules.

Out of scope:

- Online multiplayer, accounts, leaderboards, cloud saves, or real-money purchases.
- External asset pipelines or large downloaded art packs.
- A full creature-collection RPG system beyond the pet companion layer.

## Requirements Traceability

- "A game called playkemon" maps to the shell, title screen, shared state, and visual identity.
- "Many games inside it" maps to a hub menu and separate mode controllers for shooting, racing, gardening, and pet care.
- "Advanced shooting game" maps to enemy waves, projectiles, dodge movement, health, scoring, and temporary power-ups.
- "Racing game" maps to lane movement, speed, obstacles, fuel, lap-style distance, and coin rewards.
- "Gardening game" maps to planting, watering, growth, harvest rewards, and purchasable seeds or tools.
- "Pet game" maps to hunger, happiness, energy, feeding, playing, resting, and cosmetic care purchases.
- "Coins or money to buy things with" maps to one shared coin balance, shop purchases, upgrade effects, and persisted progress.

## Key Technical Decisions

- Use Phaser from a browser module bundle rather than a package manager because the local shell currently has no working `npm`, while the project still needs to run by opening or serving static files.
- Keep simulation state in plain JavaScript modules under `src/game/simulation/`; Phaser scenes will render and adapt state rather than owning progression rules.
- Use a DOM overlay for menus, wallet, shop, mode selection, and status panels so text-heavy UI stays readable and responsive.
- Use simple generated shapes and tile graphics in Phaser for the first version, avoiding external asset dependencies.
- Persist only serialisable simulation state in `localStorage`, with reset/export affordances kept simple.

## Implementation Units

### U1 - Static Browser App Scaffold

Files:

- `index.html`
- `src/main.js`
- `src/styles.css`
- `README.md`

Behaviour:

- Loads Phaser and the game modules in a static browser app.
- Presents the Playkemon shell with game canvas, DOM HUD, mode selector, and shop.
- Documents local run options.

Test scenarios:

- Opening `index.html` or serving the repo displays the Playkemon title and hub controls.
- The shell remains usable at desktop and narrow mobile widths.

### U2 - Shared Simulation, Economy, and Save Data

Files:

- `src/game/simulation/state.js`
- `src/game/simulation/economy.js`
- `src/game/simulation/save.js`
- `src/game/content/shop.js`
- `tests/simulation.test.mjs`

Behaviour:

- Creates default state with coins, upgrades, inventory, pet stats, garden plots, and high scores.
- Awards coins from each mode and applies shop purchases with affordability checks.
- Persists and restores state through `localStorage` while tolerating missing or malformed data.

Test scenarios:

- Starting state has zero coins, valid pet stats, empty upgrades, and plantable garden plots.
- Coins cannot go negative when a player cannot afford an item.
- Successful purchases deduct coins and update the expected upgrade or inventory field.
- Save loading falls back to defaults when stored data is invalid.

### U3 - Phaser Scene Bridge and Hub

Files:

- `src/game/phaser/scenes/PlayScene.js`
- `src/game/phaser/view/drawing.js`
- `src/game/input/bindings.js`
- `src/ui/appUi.js`

Behaviour:

- Provides one Phaser scene that switches between mini-game controllers.
- Routes keyboard and pointer actions through a shared input map.
- Renders hub state, mode-specific status, reward messages, and simple effects.

Test scenarios:

- Switching modes resets transient mode state without losing wallet, shop, pet, or garden progress.
- Pausing or returning to the hub stops active mode timers and projectiles.

### U4 - Shooting Mode

Files:

- `src/game/modes/shooting.js`

Behaviour:

- Implements a top-down arena with player movement, aiming, projectiles, enemy waves, health, score, coin pickups, and upgrade-aware fire rate or damage.

Test scenarios:

- Projectiles damage enemies and defeated enemies award score and coins.
- Taking enemy contact damage reduces health and ends the run at zero health.
- Purchased weapon upgrades improve the shooting mode without affecting unrelated modes.

### U5 - Racing Mode

Files:

- `src/game/modes/racing.js`

Behaviour:

- Implements lane-based racing with acceleration, steering, obstacle avoidance, fuel, distance targets, combo rewards, and speed upgrades.

Test scenarios:

- Avoiding obstacles increases distance and pays coins at milestone thresholds.
- Collision reduces speed or fuel and can end the run.
- Purchased engine upgrades increase race performance only.

### U6 - Gardening Mode

Files:

- `src/game/modes/gardening.js`

Behaviour:

- Implements plot selection, planting, watering, growth timers, harvesting, seed inventory, and tool upgrades.

Test scenarios:

- Planting consumes seed inventory and creates a growing crop.
- Watering advances crop health or growth.
- Harvesting a ready crop awards coins and clears the plot.

### U7 - Pet Mode

Files:

- `src/game/modes/pet.js`

Behaviour:

- Implements pet hunger, happiness, energy, feeding, playing, resting, treat purchases, and care-based coin bonuses.

Test scenarios:

- Feeding reduces hunger when food is available.
- Playing increases happiness while spending energy.
- Resting restores energy and pet state persists after reload.

### U8 - Verification and Polish

Files:

- `tests/simulation.test.mjs`
- `README.md`

Behaviour:

- Adds a Node test command for simulation coverage.
- Smoke-tests the browser game manually with the bundled local runtime where possible.
- Ensures UI text, controls, and mode feedback use UK English.

Test scenarios:

- Automated tests pass for simulation and economy rules.
- Browser smoke check confirms the canvas renders, modes can be entered, coins can be earned, purchases can be made, and save/reset controls work.

## Dependencies and Sequencing

1. U1 creates the runnable static app surface.
2. U2 establishes saveable state and the economy contract.
3. U3 wires Phaser, input, and DOM UI around the shared state.
4. U4-U7 add the four mini-games independently against the shared contracts.
5. U8 verifies the result and tightens presentation.

## Risks

- The requested scope is broad, so the first version should prioritise a complete vertical slice for each mode over deep content volume.
- Without `npm`, package-managed build tooling is not currently available; the implementation should remain static and easy to run.
- Browser-only saves can be cleared by the user or browser, so progress is local rather than durable across devices.

## Verification Plan

- Run `node --test tests/simulation.test.mjs` using the bundled Node executable.
- Serve the static app locally and open it in a browser for a smoke check.
- Exercise each mode once, earn coins, buy an item, reload, and verify persistence.
