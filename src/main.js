import { createAppUi } from "./ui/appUi.js";
import { purchaseItem } from "./game/simulation/economy.js";
import { MODE_IDS } from "./game/simulation/state.js";
import { loadState, resetState, saveState } from "./game/simulation/save.js";
import { PlayScene } from "./game/phaser/scenes/PlayScene.js";

const Phaser = globalThis.Phaser;
const state = loadState();
const bridge = {};

const ui = createAppUi({
  document,
  state,
  onModeSelect(modeId) {
    bridge.switchMode?.(modeId);
  },
  onAction(actionId) {
    bridge.triggerAction?.(actionId);
  },
  onShopPurchase(itemId) {
    const result = purchaseItem(state, itemId);
    ui.announce(result.message, result.ok ? "reward" : "danger");
    ui.render();
    saveState(state);
  },
  onResetSave() {
    replaceState(resetState());
    bridge.switchMode?.(MODE_IDS.HUB);
    ui.announce("Save reset.");
    ui.render();
    saveState(state);
  }
});

if (!Phaser) {
  ui.announce("Phaser could not be loaded.", "danger");
} else {
  class BoundPlayScene extends PlayScene {
    constructor() {
      super({
        state,
        ui,
        bridge,
        persist: () => saveState(state)
      });
    }
  }

  new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game-root",
    backgroundColor: "#202630",
    width: 960,
    height: 540,
    pixelArt: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 960,
      height: 540
    },
    scene: [BoundPlayScene]
  });
}

window.addEventListener("beforeunload", () => {
  saveState(state);
});

function replaceState(nextState) {
  for (const key of Object.keys(state)) {
    delete state[key];
  }
  Object.assign(state, nextState);
}
