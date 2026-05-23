import { SHOP_ITEMS } from "../game/content/shop.js";
import { canAfford, getCurrentPrice } from "../game/simulation/economy.js";
import { MODE_IDS } from "../game/simulation/state.js";

const MODES = Object.freeze([
  { id: MODE_IDS.HUB, label: "Park" },
  { id: MODE_IDS.SHOOTING, label: "Shooting" },
  { id: MODE_IDS.RACING, label: "Racing" },
  { id: MODE_IDS.GARDENING, label: "Garden" },
  { id: MODE_IDS.PET, label: "Pet" }
]);

const ACTIONS_BY_MODE = Object.freeze({
  [MODE_IDS.HUB]: [{ id: "cheer", label: "Ready" }],
  [MODE_IDS.SHOOTING]: [
    { id: "fire", label: "Blast" },
    { id: "character", label: "Character" },
    { id: "reset", label: "Retry" }
  ],
  [MODE_IDS.RACING]: [
    { id: "boost", label: "Boost" },
    { id: "reset", label: "Restart" }
  ],
  [MODE_IDS.GARDENING]: [
    { id: "plant", label: "Plant" },
    { id: "water", label: "Water" },
    { id: "harvest", label: "Harvest" }
  ],
  [MODE_IDS.PET]: [
    { id: "feed", label: "Feed" },
    { id: "play", label: "Play" },
    { id: "rest", label: "Rest" }
  ]
});

const CHARACTER_NAMES = Object.freeze({
  piko: "Piko",
  nova: "Nova",
  bramble: "Bramble",
  mender: "Mender"
});

export function createAppUi({ document, state, onModeSelect, onShopPurchase, onAction, onResetSave }) {
  const elements = {
    wallet: document.querySelector("[data-wallet]"),
    modeList: document.querySelector("[data-mode-list]"),
    activeTitle: document.querySelector("[data-active-title]"),
    statusList: document.querySelector("[data-status-list]"),
    inventoryList: document.querySelector("[data-inventory-list]"),
    actionList: document.querySelector("[data-action-list]"),
    shopList: document.querySelector("[data-shop-list]"),
    message: document.querySelector("[data-message]"),
    resetSave: document.querySelector("[data-reset-save]")
  };

  let snapshot = null;
  let lastMessage = "Welcome to Playkemon.";

  elements.modeList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-mode]");
    if (!button) {
      return;
    }
    onModeSelect(button.dataset.mode);
  });

  elements.actionList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (button) {
      onAction(button.dataset.action);
    }
  });

  elements.shopList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-shop-buy]");
    if (button) {
      onShopPurchase(button.dataset.shopBuy);
    }
  });

  elements.resetSave.addEventListener("click", () => {
    onResetSave();
  });

  renderModeButtons();
  render();

  return {
    announce(text, type = "info") {
      lastMessage = text;
      elements.message.textContent = text;
      elements.message.dataset.type = type;
    },
    setModeSnapshot(nextSnapshot) {
      snapshot = nextSnapshot;
      renderLive();
    },
    render
  };

  function render() {
    renderWallet();
    renderModeButtons();
    renderInventory();
    renderActions();
    renderShop();
    renderLive();
    elements.message.textContent = lastMessage;
  }

  function renderLive() {
    elements.activeTitle.textContent = snapshot?.title || "Playkemon Park";
    elements.statusList.replaceChildren(
      ...buildStatusItems(snapshot?.status || [])
    );
  }

  function renderWallet() {
    elements.wallet.textContent = `${state.coins.toLocaleString("en-GB")} coins`;
  }

  function renderModeButtons() {
    elements.modeList.replaceChildren(
      ...MODES.map((mode) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "mode-button";
        button.dataset.mode = mode.id;
        button.textContent = mode.label;
        button.setAttribute("aria-pressed", String(state.activeMode === mode.id));
        if (state.activeMode === mode.id) {
          button.classList.add("is-active");
        }
        return button;
      })
    );
  }

  function renderInventory() {
    const petMood = Math.round((state.pet.happiness + state.pet.energy + (100 - state.pet.hunger)) / 3);
    const entries = [
      ["Shooting level", state.shootingCampaign.level],
      ["Character", CHARACTER_NAMES[state.shootingCampaign.selectedCharacter] || "Piko"],
      ["Seeds", state.inventory.seeds],
      ["Food", state.inventory.food],
      ["Treats", state.inventory.treats],
      ["Armour", `Lv ${state.upgrades.armour}`],
      ["Freezy knife", state.upgrades.freezyKnife ? "Owned" : "No"],
      ["Pet mood", `${petMood}%`],
      ["Best blast", state.records.shooting],
      ["Best race", `${state.records.racing} m`],
      ["Harvests", state.stats.harvests]
    ];

    elements.inventoryList.replaceChildren(
      ...entries.map(([label, value]) => {
        const item = document.createElement("li");
        item.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
        return item;
      })
    );
  }

  function renderActions() {
    const actions = ACTIONS_BY_MODE[state.activeMode] || ACTIONS_BY_MODE[MODE_IDS.HUB];
    elements.actionList.replaceChildren(
      ...actions.map((action) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "action-button";
        button.dataset.action = action.id;
        button.textContent = action.label;
        return button;
      })
    );
  }

  function renderShop() {
    elements.shopList.replaceChildren(
      ...SHOP_ITEMS.map((item) => {
        const card = document.createElement("li");
        card.className = "shop-item";
        const price = getCurrentPrice(state, item);
        const level = getTargetValue(item.target);
        const isMaxed = Boolean(item.maxLevel && level >= item.maxLevel);
        const disabled = isMaxed || !canAfford(state, item.id);

        const title = document.createElement("div");
        title.className = "shop-item__title";
        title.innerHTML = `<strong>${item.name}</strong><span>${item.category}</span>`;

        const meta = document.createElement("div");
        meta.className = "shop-item__meta";
        meta.innerHTML = `<span>${isMaxed ? "Max" : `${price} coins`}</span><span>${formatLevel(item, level)}</span>`;

        const button = document.createElement("button");
        button.type = "button";
        button.dataset.shopBuy = item.id;
        button.disabled = disabled;
        button.textContent = isMaxed ? "Owned" : "Buy";

        card.append(title, meta, button);
        return card;
      })
    );
  }

  function buildStatusItems(items) {
    return items.map((item) => {
      const row = document.createElement("li");
      row.innerHTML = `<span>${item.label}</span><strong>${item.value}</strong>`;
      return row;
    });
  }

  function getTargetValue(target) {
    const [group, key] = target;
    return Math.max(0, Number(state[group]?.[key]) || 0);
  }
}

function formatLevel(item, level) {
  if (!item.maxLevel) {
    return `+${item.amount}`;
  }

  return `Lv ${level}/${item.maxLevel}`;
}
