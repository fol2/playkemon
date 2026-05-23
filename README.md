# Playkemon

Gotta play them all.

Playkemon is a static Phaser browser game hub with four mini-games:

- Blaster Fields: a top-down shooting arena.
- Turbo Track: a lane racing game.
- Sprout Patch: a planting, watering, and harvesting game.
- Piko Den: a pet care game.

Coins are shared across every mode and can be spent in the shop. Progress is saved in the browser with `localStorage`.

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
