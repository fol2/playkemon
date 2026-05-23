# Playkemon

Gotta play them all.

Playkemon is a static Phaser browser game hub with four mini-games:

- Blaster Fields: a 500-level survival shooting campaign with characters, baddies, bosses, healing, and level-clear rewards.
- Turbo Track: a lane racing game.
- Sprout Patch: a planting, watering, and harvesting game.
- Piko Den: a pet care game.

Coins are shared across every mode and can be spent in the shop. Progress is saved in the browser with `localStorage`.

In Blaster Fields, survive each wave of baddies until the final boss arrives. Normal baddies pay 3 base coins, bosses pay a level-scaled base reward from 100 to 1000 coins, and healing pickups can keep your character alive. Unlock characters and buy weapons, armour, and items such as the Freezy Knife to help with harder levels.

## Run locally

Serve the folder with any static file server, then open the local URL in a browser. With Python available:

```powershell
python -m http.server 4173
```

Then open `http://localhost:4173`.

The game loads Phaser from jsDelivr, so the browser needs internet access the first time it opens.

## Tests

The automated tests cover the shared simulation, economy, and save-data rules:

```powershell
node --test tests/simulation.test.mjs
```
