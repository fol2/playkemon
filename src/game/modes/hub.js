import { MODE_IDS } from "../simulation/state.js";
import { createFloatingTexts, makeEventQueue } from "./shared.js";

export function createHubMode() {
  const events = makeEventQueue();
  const floatingTexts = createFloatingTexts();
  let pulse = 0;

  return {
    id: MODE_IDS.HUB,
    title: "Playkemon Park",
    action(actionId) {
      if (actionId === "cheer") {
        floatingTexts.add("Ready", 480, 245);
      }
    },
    update(delta) {
      pulse += delta * 0.002;
      floatingTexts.update(delta);
    },
    snapshot() {
      return {
        id: MODE_IDS.HUB,
        title: "Playkemon Park",
        pulse,
        floatingTexts: floatingTexts.list(),
        portals: [
          { id: MODE_IDS.SHOOTING, label: "Shooting", x: 210, y: 250, colour: 0xff5d73 },
          { id: MODE_IDS.RACING, label: "Racing", x: 420, y: 205, colour: 0xffb347 },
          { id: MODE_IDS.GARDENING, label: "Garden", x: 570, y: 335, colour: 0x49b66d },
          { id: MODE_IDS.PET, label: "Pet", x: 765, y: 255, colour: 0x62c6c8 }
        ],
        status: [
          { label: "Park", value: "Open" },
          { label: "Games", value: "4" }
        ]
      };
    },
    consumeEvents() {
      return events.drain();
    }
  };
}
