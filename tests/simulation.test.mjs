import test from "node:test";
import assert from "node:assert/strict";

import { SHOP_ITEMS } from "../src/game/content/shop.js";
import {
  applyShootingHitEffects,
  createShootingMode,
  cycleShootingCharacter,
  getBaddieCoinReward,
  getBossCoinReward,
  getShootingLevelConfig,
  getShootingPlayerStats,
  getUnlockedShootingCharacters,
  MAX_SHOOTING_LEVEL,
  recordShootingLevelClear
} from "../src/game/modes/shooting.js";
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
  assert.equal(state.shootingCampaign.level, 1);
  assert.equal(state.shootingCampaign.selectedCharacter, "piko");
  assert.equal(state.characters.piko, 1);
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

test("character unlocks and freezy knife purchases update campaign fields", () => {
  const state = createDefaultState();
  state.coins = 600;

  const characterResult = purchaseItem(state, "nova_character");
  const freezyResult = purchaseItem(state, "freezy_knife");

  assert.equal(characterResult.ok, true);
  assert.equal(state.characters.nova, 1);
  assert.equal(freezyResult.ok, true);
  assert.equal(freezyResult.price, 350);
  assert.equal(state.upgrades.freezyKnife, 1);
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
    upgrades: { blaster: 99, armour: 99, freezyKnife: 12 },
    characters: { piko: 0, nova: 3 },
    shootingCampaign: { level: 900, clearedLevel: -20, selectedCharacter: "locked" },
    garden: { selectedPlot: 20, plots: [{ crop: "sunberry", growth: 140, water: -5 }] },
    pet: { hunger: 999, happiness: -5 }
  });

  assert.equal(state.coins, 0);
  assert.equal(state.inventory.seeds, 7);
  assert.equal(state.inventory.food, 0);
  assert.equal(state.upgrades.blaster, 5);
  assert.equal(state.upgrades.armour, 5);
  assert.equal(state.upgrades.freezyKnife, 1);
  assert.equal(state.characters.piko, 1);
  assert.equal(state.characters.nova, 1);
  assert.equal(state.shootingCampaign.level, 500);
  assert.equal(state.shootingCampaign.clearedLevel, 0);
  assert.equal(state.shootingCampaign.selectedCharacter, "piko");
  assert.equal(state.garden.selectedPlot, 5);
  assert.equal(state.garden.plots.length, 6);
  assert.equal(state.garden.plots[0].growth, 100);
  assert.equal(state.garden.plots[0].water, 0);
  assert.equal(state.pet.hunger, 100);
  assert.equal(state.pet.happiness, 0);
});

test("normaliseState rejects inherited selected character names", () => {
  const state = normaliseState({
    shootingCampaign: { selectedCharacter: "toString" }
  });

  assert.equal(state.shootingCampaign.selectedCharacter, "piko");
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

test("shooting level configuration scales across the 500-level campaign", () => {
  const levelOne = getShootingLevelConfig(1);
  const levelMid = getShootingLevelConfig(250);
  const levelFinal = getShootingLevelConfig(MAX_SHOOTING_LEVEL);

  assert.equal(levelOne.level, 1);
  assert.equal(levelFinal.level, 500);
  assert.equal(levelMid.baddiesRequired > levelOne.baddiesRequired, true);
  assert.equal(levelFinal.enemyHealthScale > levelMid.enemyHealthScale, true);
  assert.equal(levelFinal.bossHealth > levelMid.bossHealth, true);
});

test("shooting rewards match baddie and boss campaign rules", () => {
  assert.equal(getBaddieCoinReward(), 3);
  assert.equal(getBossCoinReward(1), 100);
  assert.equal(getBossCoinReward(250) > getBossCoinReward(1), true);
  assert.equal(getBossCoinReward(500), 1000);
  assert.equal(getBossCoinReward(900), 1000);
});

test("recordShootingLevelClear advances levels and caps at level 500", () => {
  const state = createDefaultState();

  assert.equal(recordShootingLevelClear(state, 1), 2);
  assert.equal(state.shootingCampaign.clearedLevel, 1);
  assert.equal(recordShootingLevelClear(state, 500), 500);
  assert.equal(state.shootingCampaign.clearedLevel, 500);
});

test("shooting character cycling only uses unlocked characters", () => {
  const state = createDefaultState();

  assert.deepEqual(getUnlockedShootingCharacters(state).map((character) => character.id), ["piko"]);
  assert.equal(cycleShootingCharacter(state).id, "piko");

  state.characters.nova = 1;
  assert.equal(cycleShootingCharacter(state).id, "nova");
  assert.equal(state.shootingCampaign.selectedCharacter, "nova");
});

test("shooting armour and freezy knife alter combat helpers", () => {
  const state = createDefaultState();
  const baseStats = getShootingPlayerStats(state);
  const enemy = { freezeTimer: 0 };

  assert.equal(applyShootingHitEffects(enemy, state), false);
  assert.equal(enemy.freezeTimer, 0);

  state.upgrades.armour = 3;
  state.upgrades.freezyKnife = 1;
  const armouredStats = getShootingPlayerStats(state);

  assert.equal(armouredStats.maxHealth > baseStats.maxHealth, true);
  assert.equal(armouredStats.damageTakenMultiplier < baseStats.damageTakenMultiplier, true);
  assert.equal(applyShootingHitEffects(enemy, state), true);
  assert.equal(enemy.freezeTimer > 0, true);
});

test("boss defeat wins the level when player health hits zero in the same tick", () => {
  const state = createDefaultState();
  const mode = createShootingMode(state);
  const snapshot = mode.snapshot();

  snapshot.player.health = 0;
  snapshot.enemies.push({
    type: "boss",
    label: "Final Boss",
    isBoss: true,
    x: snapshot.player.x,
    y: snapshot.player.y,
    radius: 10,
    health: 1,
    maxHealth: 1,
    speed: 0,
    damageRate: 0,
    wobble: 0,
    colour: 0x9c5cff,
    freezeTimer: 0
  });
  snapshot.bullets.push({
    x: snapshot.player.x,
    y: snapshot.player.y,
    dx: 0,
    dy: 0,
    speed: 0,
    damage: 2,
    life: 100,
    radius: 5
  });

  mode.update(16, {
    up: false,
    down: false,
    left: false,
    right: false,
    fire: false,
    pointer: { isDown: false, x: 0, y: 0 }
  });

  assert.equal(mode.snapshot().levelCleared, true);
  assert.equal(mode.snapshot().gameOver, false);
  assert.equal(state.shootingCampaign.level, 2);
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
