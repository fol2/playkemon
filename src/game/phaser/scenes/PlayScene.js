import { MODE_IDS, setActiveMode } from "../../simulation/state.js";
import { createInputState, readInput } from "../../input/bindings.js";
import { createHubMode } from "../../modes/hub.js";
import { createShootingMode } from "../../modes/shooting.js";
import { createRacingMode } from "../../modes/racing.js";
import { createGardeningMode } from "../../modes/gardening.js";
import { createPetMode } from "../../modes/pet.js";
import { createDrawingView } from "../view/drawing.js";

const Phaser = globalThis.Phaser;

export class PlayScene extends Phaser.Scene {
  constructor({ state, ui, bridge, persist }) {
    super("PlayScene");
    this.sharedState = state;
    this.ui = ui;
    this.bridge = bridge;
    this.persist = persist;
    this.mode = null;
    this.inputState = null;
    this.view = null;
    this.saveTimer = 0;
  }

  create() {
    this.cameras.main.setBackgroundColor("#202630");
    this.inputState = createInputState(this);
    this.view = createDrawingView(this);

    this.bridge.switchMode = (modeId) => this.switchMode(modeId);
    this.bridge.triggerAction = (actionId) => this.triggerAction(actionId);
    this.bridge.resetMode = () => this.triggerAction("reset");

    this.switchMode(this.sharedState.activeMode || MODE_IDS.HUB);
  }

  update(_, delta) {
    if (!this.mode) {
      return;
    }

    const input = readInput(this, this.inputState);
    this.mode.update(delta, input, this.sharedState);
    this.handleEvents(this.mode.consumeEvents());

    const snapshot = this.mode.snapshot();
    this.view.draw(snapshot, this.sharedState);
    this.ui.setModeSnapshot(snapshot);

    this.saveTimer += delta;
    if (this.saveTimer >= 3500) {
      this.saveTimer = 0;
      this.persist();
    }
  }

  switchMode(modeId) {
    setActiveMode(this.sharedState, modeId);
    this.mode = this.createMode(modeId);
    this.saveTimer = 0;
    const snapshot = this.mode.snapshot();
    this.ui.setModeSnapshot(snapshot);
    this.ui.render();
    this.persist();
  }

  triggerAction(actionId) {
    if (!this.mode) {
      return;
    }

    this.mode.action(actionId);
    this.handleEvents(this.mode.consumeEvents());
    const snapshot = this.mode.snapshot();
    this.view.draw(snapshot, this.sharedState);
    this.ui.setModeSnapshot(snapshot);
    this.ui.render();
    this.persist();
  }

  createMode(modeId) {
    switch (modeId) {
      case MODE_IDS.SHOOTING:
        return createShootingMode(this.sharedState);
      case MODE_IDS.RACING:
        return createRacingMode(this.sharedState);
      case MODE_IDS.GARDENING:
        return createGardeningMode(this.sharedState);
      case MODE_IDS.PET:
        return createPetMode(this.sharedState);
      default:
        return createHubMode(this.sharedState);
    }
  }

  handleEvents(events) {
    if (!events.length) {
      return;
    }

    for (const event of events) {
      this.ui.announce(event.text, event.type);
    }

    this.ui.render();
    this.persist();
  }
}
