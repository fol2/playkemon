import { getShopItem } from "../content/shop.js";

export function getCoinMultiplier(state) {
  return 1 + (state.upgrades.charm || 0) * 0.08;
}

export function awardCoins(state, baseAmount, source = "play") {
  const safeAmount = Math.max(0, Math.floor(Number(baseAmount) || 0));
  const finalAmount = Math.floor(safeAmount * getCoinMultiplier(state));

  state.coins += finalAmount;
  state.stats.coinsEarned += finalAmount;

  if (!state.stats[source]) {
    state.stats[source] = 0;
  }
  state.stats[source] += finalAmount;

  return finalAmount;
}

export function canAfford(state, itemId) {
  const item = getShopItem(itemId);
  return Boolean(item && state.coins >= getCurrentPrice(state, item));
}

export function getCurrentPrice(state, item) {
  if (!item.maxLevel) {
    return item.price;
  }

  const currentLevel = getTargetValue(state, item.target);
  return item.price + currentLevel * Math.ceil(item.price * 0.42);
}

export function purchaseItem(state, itemId) {
  const item = getShopItem(itemId);
  if (!item) {
    return { ok: false, reason: "unknown_item", message: "That item is not in the shop." };
  }

  const currentValue = getTargetValue(state, item.target);
  if (item.maxLevel && currentValue >= item.maxLevel) {
    return { ok: false, reason: "max_level", message: `${item.name} is fully upgraded.` };
  }

  const price = getCurrentPrice(state, item);
  if (state.coins < price) {
    return { ok: false, reason: "not_enough_coins", message: "Not enough coins yet." };
  }

  state.coins -= price;
  setTargetValue(state, item.target, currentValue + item.amount);
  state.stats.purchases += 1;

  return {
    ok: true,
    item,
    price,
    message: `${item.name} bought.`
  };
}

export function getUpgradeLevel(state, upgradeId) {
  return Math.max(0, Number(state.upgrades[upgradeId]) || 0);
}

function getTargetValue(state, target) {
  const [group, key] = target;
  return Math.max(0, Number(state[group]?.[key]) || 0);
}

function setTargetValue(state, target, value) {
  const [group, key] = target;
  if (!state[group]) {
    state[group] = {};
  }
  state[group][key] = Math.max(0, Math.floor(value));
}
