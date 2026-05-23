export const GAME_VERSION = 1;

export const MODE_IDS = Object.freeze({
  HUB: "hub",
  SHOOTING: "shooting",
  RACING: "racing",
  GARDENING: "gardening",
  PET: "pet"
});

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createDefaultState() {
  return {
    version: GAME_VERSION,
    coins: 0,
    activeMode: MODE_IDS.HUB,
    inventory: {
      seeds: 4,
      food: 3,
      treats: 1
    },
    upgrades: {
      blaster: 0,
      heavyBlaster: 0,
      armour: 0,
      freezyKnife: 0,
      medicBadge: 0,
      engine: 0,
      wateringCan: 0,
      petBed: 0,
      charm: 0
    },
    characters: {
      piko: 1,
      nova: 0,
      bramble: 0,
      mender: 0
    },
    shootingCampaign: {
      level: 1,
      clearedLevel: 0,
      selectedCharacter: "piko"
    },
    pet: {
      name: "Piko",
      hunger: 38,
      happiness: 68,
      energy: 72,
      sparkle: 0
    },
    garden: {
      selectedPlot: 0,
      plots: Array.from({ length: 6 }, () => ({
        crop: null,
        growth: 0,
        water: 0,
        ready: false
      }))
    },
    records: {
      shooting: 0,
      racing: 0,
      gardening: 0,
      pet: 0
    },
    stats: {
      coinsEarned: 0,
      purchases: 0,
      harvests: 0,
      petCare: 0
    }
  };
}

export function normaliseState(candidate) {
  const defaults = createDefaultState();
  if (!candidate || typeof candidate !== "object") {
    return defaults;
  }

  const state = {
    ...defaults,
    ...candidate,
    inventory: { ...defaults.inventory, ...(candidate.inventory || {}) },
    upgrades: { ...defaults.upgrades, ...(candidate.upgrades || {}) },
    characters: { ...defaults.characters, ...(candidate.characters || {}) },
    shootingCampaign: { ...defaults.shootingCampaign, ...(candidate.shootingCampaign || {}) },
    pet: { ...defaults.pet, ...(candidate.pet || {}) },
    garden: {
      ...defaults.garden,
      ...(candidate.garden || {}),
      plots: normalisePlots(candidate.garden?.plots, defaults.garden.plots)
    },
    records: { ...defaults.records, ...(candidate.records || {}) },
    stats: { ...defaults.stats, ...(candidate.stats || {}) }
  };

  state.version = GAME_VERSION;
  state.coins = Math.max(0, Math.floor(Number(state.coins) || 0));
  state.activeMode = Object.values(MODE_IDS).includes(state.activeMode)
    ? state.activeMode
    : MODE_IDS.HUB;

  state.inventory.seeds = clampInteger(state.inventory.seeds, 0, 999);
  state.inventory.food = clampInteger(state.inventory.food, 0, 999);
  state.inventory.treats = clampInteger(state.inventory.treats, 0, 999);

  state.upgrades.blaster = clampInteger(state.upgrades.blaster, 0, 5);
  state.upgrades.heavyBlaster = clampInteger(state.upgrades.heavyBlaster, 0, 5);
  state.upgrades.armour = clampInteger(state.upgrades.armour, 0, 5);
  state.upgrades.freezyKnife = clampInteger(state.upgrades.freezyKnife, 0, 1);
  state.upgrades.medicBadge = clampInteger(state.upgrades.medicBadge, 0, 5);
  state.upgrades.engine = clampInteger(state.upgrades.engine, 0, 5);
  state.upgrades.wateringCan = clampInteger(state.upgrades.wateringCan, 0, 5);
  state.upgrades.petBed = clampInteger(state.upgrades.petBed, 0, 5);
  state.upgrades.charm = clampInteger(state.upgrades.charm, 0, 5);

  state.characters.piko = 1;
  state.characters.nova = clampInteger(state.characters.nova, 0, 1);
  state.characters.bramble = clampInteger(state.characters.bramble, 0, 1);
  state.characters.mender = clampInteger(state.characters.mender, 0, 1);

  state.shootingCampaign.level = clampInteger(state.shootingCampaign.level, 1, 500);
  state.shootingCampaign.clearedLevel = clampInteger(state.shootingCampaign.clearedLevel, 0, 500);
  state.shootingCampaign.level = Math.max(
    state.shootingCampaign.level,
    Math.min(500, state.shootingCampaign.clearedLevel + 1)
  );
  if (
    !Object.prototype.hasOwnProperty.call(state.characters, state.shootingCampaign.selectedCharacter) ||
    !state.characters[state.shootingCampaign.selectedCharacter]
  ) {
    state.shootingCampaign.selectedCharacter = "piko";
  }

  state.pet.hunger = clampInteger(state.pet.hunger, 0, 100);
  state.pet.happiness = clampInteger(state.pet.happiness, 0, 100);
  state.pet.energy = clampInteger(state.pet.energy, 0, 100);
  state.pet.sparkle = clampInteger(state.pet.sparkle, 0, 100);

  state.garden.selectedPlot = clampInteger(
    state.garden.selectedPlot,
    0,
    state.garden.plots.length - 1
  );

  for (const key of Object.keys(state.records)) {
    state.records[key] = Math.max(0, Math.floor(Number(state.records[key]) || 0));
  }

  for (const key of Object.keys(state.stats)) {
    state.stats[key] = Math.max(0, Math.floor(Number(state.stats[key]) || 0));
  }

  return state;
}

export function cloneState(state) {
  return normaliseState(JSON.parse(JSON.stringify(state)));
}

export function setActiveMode(state, modeId) {
  if (Object.values(MODE_IDS).includes(modeId)) {
    state.activeMode = modeId;
  }

  return state.activeMode;
}

export function updateRecord(state, modeId, score) {
  if (!state.records[modeId]) {
    state.records[modeId] = 0;
  }

  state.records[modeId] = Math.max(state.records[modeId], Math.floor(score));
  return state.records[modeId];
}

export function tickPetNeeds(state, elapsedSeconds) {
  const amount = Math.max(0, elapsedSeconds);
  state.pet.hunger = clamp(state.pet.hunger + amount * 0.35, 0, 100);
  state.pet.happiness = clamp(state.pet.happiness - amount * 0.18, 0, 100);
  state.pet.energy = clamp(state.pet.energy - amount * 0.12, 0, 100);
  state.pet.sparkle = clamp(state.pet.sparkle - amount * 0.08, 0, 100);
}

function normalisePlots(candidatePlots, defaultPlots) {
  const source = Array.isArray(candidatePlots) ? candidatePlots : [];
  return defaultPlots.map((defaultPlot, index) => {
    const plot = source[index] || defaultPlot;
    return {
      crop: typeof plot?.crop === "string" ? plot.crop : null,
      growth: clampInteger(plot?.growth, 0, 100),
      water: clampInteger(plot?.water, 0, 100),
      ready: Boolean(plot?.ready)
    };
  });
}

function clampInteger(value, min, max) {
  return clamp(Math.floor(Number(value) || 0), min, max);
}
