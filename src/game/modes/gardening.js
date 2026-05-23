import { awardCoins, getUpgradeLevel } from "../simulation/economy.js";
import { updateRecord } from "../simulation/state.js";
import { clamp, createFloatingTexts, makeEventQueue } from "./shared.js";

const PLOT_LAYOUT = Object.freeze({
  x: 230,
  y: 150,
  gap: 18,
  size: 102,
  columns: 3
});

export function createGardeningMode(sharedState) {
  const events = makeEventQueue();
  const floatingTexts = createFloatingTexts();
  let score = 0;
  let ambient = 0;

  return {
    id: "gardening",
    title: "Sprout Patch",
    action(actionId) {
      if (actionId === "plant") {
        plantSelectedPlot();
      } else if (actionId === "water") {
        waterSelectedPlot();
      } else if (actionId === "harvest") {
        harvestSelectedPlot();
      }
    },
    update(delta, input) {
      ambient += delta * 0.001;
      floatingTexts.update(delta);

      if (input.pointer?.justDown) {
        selectPlotAt(input.pointer.x, input.pointer.y);
      }

      growCrops(delta);
      updateRecord(sharedState, "gardening", score);
    },
    snapshot() {
      return {
        id: "gardening",
        title: "Sprout Patch",
        layout: PLOT_LAYOUT,
        plots: sharedState.garden.plots,
        selectedPlot: sharedState.garden.selectedPlot,
        ambient,
        score,
        floatingTexts: floatingTexts.list(),
        status: [
          { label: "Seeds", value: sharedState.inventory.seeds },
          { label: "Harvests", value: sharedState.stats.harvests },
          { label: "Can", value: upgradeLabel(sharedState.upgrades.wateringCan) },
          { label: "Plot", value: sharedState.garden.selectedPlot + 1 }
        ]
      };
    },
    consumeEvents() {
      return events.drain();
    }
  };

  function plantSelectedPlot() {
    const plot = selectedPlot();
    if (plot.crop) {
      events.push({ type: "info", text: "That plot is already planted." });
      return;
    }

    if (sharedState.inventory.seeds <= 0) {
      events.push({ type: "danger", text: "No seeds left." });
      return;
    }

    sharedState.inventory.seeds -= 1;
    plot.crop = "sunberry";
    plot.growth = 5;
    plot.water = 22;
    plot.ready = false;
    floatingTexts.add("Seed", plotCentre(sharedState.garden.selectedPlot).x, plotCentre(sharedState.garden.selectedPlot).y);
    events.push({ type: "info", text: "Sunberry planted." });
  }

  function waterSelectedPlot() {
    const plot = selectedPlot();
    if (!plot.crop) {
      events.push({ type: "info", text: "Plant a crop first." });
      return;
    }

    const upgrade = getUpgradeLevel(sharedState, "wateringCan");
    plot.water = clamp(plot.water + 34 + upgrade * 9, 0, 100);
    plot.growth = clamp(plot.growth + 4 + upgrade * 2, 0, 100);
    if (plot.growth >= 100) {
      plot.ready = true;
    }

    const centre = plotCentre(sharedState.garden.selectedPlot);
    floatingTexts.add("Water", centre.x, centre.y, 0x9ee8ff);
    events.push({ type: "info", text: "Crop watered." });
  }

  function harvestSelectedPlot() {
    const plot = selectedPlot();
    if (!plot.crop || !plot.ready) {
      events.push({ type: "info", text: "Nothing ready to harvest." });
      return;
    }

    const upgrade = getUpgradeLevel(sharedState, "wateringCan");
    const earned = awardCoins(sharedState, 18 + upgrade * 4, "gardeningCoins");
    const centre = plotCentre(sharedState.garden.selectedPlot);
    floatingTexts.add(`+${earned}`, centre.x, centre.y - 16);
    plot.crop = null;
    plot.growth = 0;
    plot.water = 0;
    plot.ready = false;
    sharedState.stats.harvests += 1;
    score += 60 + upgrade * 10;
    updateRecord(sharedState, "gardening", score);
    events.push({ type: "reward", text: `Harvest sold for ${earned} coins.` });
  }

  function growCrops(delta) {
    const upgrade = getUpgradeLevel(sharedState, "wateringCan");
    for (const plot of sharedState.garden.plots) {
      if (!plot.crop || plot.ready) {
        continue;
      }

      if (plot.water > 0) {
        plot.growth = clamp(plot.growth + delta * (0.0042 + upgrade * 0.001), 0, 100);
        plot.water = clamp(plot.water - delta * 0.003, 0, 100);
      } else {
        plot.growth = clamp(plot.growth + delta * 0.0008, 0, 100);
      }

      if (plot.growth >= 100) {
        plot.ready = true;
        events.push({ type: "reward", text: "A crop is ready." });
      }
    }
  }

  function selectPlotAt(x, y) {
    for (let index = 0; index < sharedState.garden.plots.length; index += 1) {
      const area = plotArea(index);
      const inside = x >= area.x && x <= area.x + area.size && y >= area.y && y <= area.y + area.size;
      if (inside) {
        sharedState.garden.selectedPlot = index;
        events.push({ type: "info", text: `Plot ${index + 1} selected.` });
        return;
      }
    }
  }

  function selectedPlot() {
    return sharedState.garden.plots[sharedState.garden.selectedPlot];
  }
}

export function plotArea(index) {
  const column = index % PLOT_LAYOUT.columns;
  const row = Math.floor(index / PLOT_LAYOUT.columns);
  return {
    x: PLOT_LAYOUT.x + column * (PLOT_LAYOUT.size + PLOT_LAYOUT.gap),
    y: PLOT_LAYOUT.y + row * (PLOT_LAYOUT.size + PLOT_LAYOUT.gap),
    size: PLOT_LAYOUT.size
  };
}

export function plotCentre(index) {
  const area = plotArea(index);
  return {
    x: area.x + area.size / 2,
    y: area.y + area.size / 2
  };
}

function upgradeLabel(level) {
  return level ? `Lv ${level}` : "Base";
}
