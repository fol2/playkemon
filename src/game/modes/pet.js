import { awardCoins, getUpgradeLevel } from "../simulation/economy.js";
import { tickPetNeeds, updateRecord } from "../simulation/state.js";
import { clamp, createFloatingTexts, makeEventQueue } from "./shared.js";

export function createPetMode(sharedState) {
  const events = makeEventQueue();
  const floatingTexts = createFloatingTexts();
  let moodPulse = 0;
  let score = 0;
  let careCooldown = 0;

  return {
    id: "pet",
    title: "Piko Den",
    action(actionId) {
      if (actionId === "feed") {
        feedPet();
      } else if (actionId === "play") {
        playWithPet();
      } else if (actionId === "rest") {
        restPet();
      }
    },
    update(delta) {
      moodPulse += delta * 0.002;
      careCooldown = Math.max(0, careCooldown - delta);
      tickPetNeeds(sharedState, delta / 1000);
      floatingTexts.update(delta);
      updateRecord(sharedState, "pet", score);
    },
    snapshot() {
      return {
        id: "pet",
        title: "Piko Den",
        pet: sharedState.pet,
        moodPulse,
        score,
        floatingTexts: floatingTexts.list(),
        status: [
          { label: "Food", value: sharedState.inventory.food },
          { label: "Treats", value: sharedState.inventory.treats },
          { label: "Bed", value: upgradeLabel(sharedState.upgrades.petBed) },
          { label: "Care", value: sharedState.stats.petCare }
        ]
      };
    },
    consumeEvents() {
      return events.drain();
    }
  };

  function feedPet() {
    if (sharedState.inventory.food <= 0) {
      events.push({ type: "danger", text: "No food left." });
      return;
    }

    sharedState.inventory.food -= 1;
    sharedState.pet.hunger = clamp(sharedState.pet.hunger - 34, 0, 100);
    sharedState.pet.happiness = clamp(sharedState.pet.happiness + 5, 0, 100);
    sharedState.pet.sparkle = clamp(sharedState.pet.sparkle + 8, 0, 100);
    recordCare("Fed Piko.", 4);
  }

  function playWithPet() {
    if (sharedState.pet.energy < 12) {
      events.push({ type: "info", text: "Piko wants a rest." });
      return;
    }

    const treatBonus = sharedState.inventory.treats > 0 ? 8 : 0;
    if (sharedState.inventory.treats > 0) {
      sharedState.inventory.treats -= 1;
    }

    sharedState.pet.energy = clamp(sharedState.pet.energy - 16, 0, 100);
    sharedState.pet.happiness = clamp(sharedState.pet.happiness + 18 + treatBonus, 0, 100);
    sharedState.pet.hunger = clamp(sharedState.pet.hunger + 7, 0, 100);
    recordCare(treatBonus ? "Treat play!" : "Play time.", 6 + Math.floor(treatBonus / 2));
  }

  function restPet() {
    const bed = getUpgradeLevel(sharedState, "petBed");
    sharedState.pet.energy = clamp(sharedState.pet.energy + 24 + bed * 8, 0, 100);
    sharedState.pet.hunger = clamp(sharedState.pet.hunger + 3, 0, 100);
    sharedState.pet.happiness = clamp(sharedState.pet.happiness + 3 + bed, 0, 100);
    recordCare("Piko rested.", 3 + bed);
  }

  function recordCare(message, baseCoins) {
    sharedState.stats.petCare += 1;
    score += 35 + baseCoins * 2;
    const balanceBonus = sharedState.pet.hunger <= 55 && sharedState.pet.happiness >= 70 && sharedState.pet.energy >= 35;
    const earned = careCooldown <= 0 || balanceBonus
      ? awardCoins(sharedState, balanceBonus ? baseCoins + 4 : baseCoins, "petCoins")
      : 0;

    careCooldown = 900;
    floatingTexts.add(earned ? `+${earned}` : "Care", 480, 225);
    events.push({
      type: earned ? "reward" : "info",
      text: earned ? `${message} ${earned} coins.` : message
    });
  }
}

function upgradeLabel(level) {
  return level ? `Lv ${level}` : "Base";
}
