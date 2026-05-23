import test from "node:test";
import assert from "node:assert/strict";

import { SHOP_ITEMS } from "../src/game/content/shop.js";
import { awardCoins, canAfford, purchaseItem } from "../src/game/simulation/economy.js";
import { createDefaultState, normaliseState } from "../src/game/simulation/state.js";
import { loadState, resetState, saveState, STORAGE_KEY } from "../src/game/simulation/save.js";

test("default state starts with a valid wallet, pet, and garden", () => {
  const state = createDefaultState();

  assert.equal(state.coins, 0);
  assert.equal(state.inventory.seeds, 4);
  assert.equal(state.inventory.food, 3);
  assert.equal(state.garden.plots.length, 6);
  assert.equal(state.garden.plots.every((plot) => plot.crop === null), true);
  assert.equal(state.pet.hunger >= 0 && state.pet.hunger <= 100, true);
  assert.equal(state.pet.happiness >= 0 && state.pet.happiness <= 100, true);
});

test("purchases cannot make coins negative", () => {
  const state = createDefaultState();
  const result = purchaseItem(state, "blaster");

  assert.equal(result.ok, false);
  assert.equal(result.reason, "not_enough_coins");
  assert.equal(state.coins, 0);
  assert.equal(state.upgrades.blaster, 0);
});

test("successful purchases deduct coins and update the target field", () => {
  const state = createDefaultState();
  state.coins = 100;

  const result = purchaseItem(state, "blaster");

  assert.equal(result.ok, true);
  assert.equal(state.coins, 55);
  assert.equal(state.upgrades.blaster, 1);
  assert.equal(state.stats.purchases, 1);
});

test("consumable shop items can be bought repeatedly", () => {
  const state = createDefaultState();
  state.coins = 60;

  purchaseItem(state, "seed_pack");
  purchaseItem(state, "seed_pack");

  assert.equal(state.inventory.seeds, 12);
  assert.equal(state.coins, 24);
});

test("max-level upgrades stop accepting purchases", () => {
  const state = createDefaultState();
  state.coins = 10000;
  const blaster = SHOP_ITEMS.find((item) => item.id === "blaster");

  for (let index = 0; index < blaster.maxLevel; index += 1) {
    assert.equal(purchaseItem(state, "blaster").ok, true);
  }

  const result = purchaseItem(state, "blaster");
  assert.equal(result.ok, false);
  assert.equal(result.reason, "max_level");
  assert.equal(state.upgrades.blaster, blaster.maxLevel);
});

test("coin rewards use the charm multiplier", () => {
  const state = createDefaultState();
  state.upgrades.charm = 2;

  const earned = awardCoins(state, 50, "shootingCoins");

  assert.equal(earned, 57);
  assert.equal(state.coins, 57);
  assert.equal(state.stats.coinsEarned, 57);
  assert.equal(state.stats.shootingCoins, 57);
});

test("normaliseState repairs malformed values without losing valid progress", () => {
  const state = normaliseState({
    coins: -30,
    inventory: { seeds: "7", food: "bad" },
    upgrades: { blaster: 99 },
    garden: { selectedPlot: 20, plots: [{ crop: "sunberry", growth: 140, water: -5 }] },
    pet: { hunger: 999, happiness: -5 }
  });

  assert.equal(state.coins, 0);
  assert.equal(state.inventory.seeds, 7);
  assert.equal(state.inventory.food, 0);
  assert.equal(state.upgrades.blaster, 5);
  assert.equal(state.garden.selectedPlot, 5);
  assert.equal(state.garden.plots.length, 6);
  assert.equal(state.garden.plots[0].growth, 100);
  assert.equal(state.garden.plots[0].water, 0);
  assert.equal(state.pet.hunger, 100);
  assert.equal(state.pet.happiness, 0);
});

test("save loading falls back to defaults when storage data is invalid", () => {
  const storage = createMemoryStorage();
  storage.setItem(STORAGE_KEY, "{bad-json");

  const state = loadState(storage);

  assert.equal(state.coins, 0);
  assert.equal(state.inventory.seeds, 4);
});

test("saveState writes normalised state and resetState clears it", () => {
  const storage = createMemoryStorage();
  const state = createDefaultState();
  state.coins = 25;

  assert.equal(saveState(state, storage), true);
  assert.equal(loadState(storage).coins, 25);

  const reset = resetState(storage);
  assert.equal(reset.coins, 0);
  assert.equal(storage.getItem(STORAGE_KEY), null);
});

test("storage write failures do not crash save or reset", () => {
  const throwingStorage = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
    removeItem() {
      throw new Error("blocked");
    }
  };

  assert.equal(loadState(throwingStorage).coins, 0);
  assert.equal(saveState(createDefaultState(), throwingStorage), false);
  assert.equal(resetState(throwingStorage).coins, 0);
});

test("canAfford reflects current wallet state", () => {
  const state = createDefaultState();

  assert.equal(canAfford(state, "engine"), false);
  state.coins = 50;
  assert.equal(canAfford(state, "engine"), true);
});

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    }
  };
}
