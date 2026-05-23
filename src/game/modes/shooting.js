import { awardCoins, getUpgradeLevel } from "../simulation/economy.js";
import { updateRecord } from "../simulation/state.js";
import { WORLD, clamp, createFloatingTexts, distance, makeEventQueue, normaliseVector } from "./shared.js";

const PLAYER_RADIUS = 15;
const BASE_PLAYER_HEALTH = 100;
const BADDIE_REWARD = 3;

export const MAX_SHOOTING_LEVEL = 500;

export const SHOOTING_CHARACTERS = Object.freeze([
  {
    id: "piko",
    name: "Piko",
    ability: "Balanced",
    unlockKey: null,
    colour: 0x63d1ff,
    healthBonus: 0,
    speedBonus: 0,
    fireCooldownBonus: 0,
    damageBonus: 0,
    damageReduction: 0,
    healBonus: 0,
    healChanceBonus: 0
  },
  {
    id: "nova",
    name: "Nova",
    ability: "Rapid shots",
    unlockKey: "nova",
    colour: 0xff8fd2,
    healthBonus: -8,
    speedBonus: 0.028,
    fireCooldownBonus: 44,
    damageBonus: 0,
    damageReduction: 0,
    healBonus: 0,
    healChanceBonus: 0
  },
  {
    id: "bramble",
    name: "Bramble",
    ability: "Extra armour",
    unlockKey: "bramble",
    colour: 0x84d36f,
    healthBonus: 26,
    speedBonus: -0.012,
    fireCooldownBonus: 0,
    damageBonus: 2,
    damageReduction: 0.14,
    healBonus: 0,
    healChanceBonus: 0
  },
  {
    id: "mender",
    name: "Mender",
    ability: "Better healing",
    unlockKey: "mender",
    colour: 0xf4c95d,
    healthBonus: 8,
    speedBonus: 0,
    fireCooldownBonus: 0,
    damageBonus: 0,
    damageReduction: 0,
    healBonus: 14,
    healChanceBonus: 0.12
  }
]);

const ENEMY_ARCHETYPES = Object.freeze([
  {
    id: "scrambler",
    label: "Scrambler",
    colour: 0xe84966,
    radius: 15,
    health: 34,
    speed: 0.058,
    damageRate: 0.011
  },
  {
    id: "brute",
    label: "Brute",
    colour: 0xff8f4f,
    radius: 22,
    health: 68,
    speed: 0.04,
    damageRate: 0.017
  },
  {
    id: "sprinter",
    label: "Sprinter",
    colour: 0x8f7de0,
    radius: 12,
    health: 25,
    speed: 0.086,
    damageRate: 0.009
  }
]);

export function createShootingMode(sharedState) {
  const events = makeEventQueue();
  const floatingTexts = createFloatingTexts();
  let player;
  let enemies;
  let bullets;
  let pickups;
  let score;
  let levelConfig;
  let character;
  let playerStats;
  let baddiesDefeated;
  let bossSpawned;
  let spawnTimer;
  let fireTimer;
  let flash;
  let manualFireTimer;
  let outcome;
  let outcomeTimer;
  let resultText;

  resetRun();

  return {
    id: "shooting",
    title: "Blaster Fields",
    action(actionId) {
      if (actionId === "character") {
        character = cycleShootingCharacter(sharedState);
        resetRun();
        events.push({ type: "info", text: `${character.name} selected.` });
        return;
      }

      if (actionId === "reset" || (actionId === "fire" && outcome !== "running")) {
        resetRun();
        events.push({ type: "info", text: `Level ${levelConfig.level} ready.` });
        return;
      }

      if (actionId === "fire") {
        manualFireTimer = 260;
      }
    },
    update(delta, input) {
      floatingTexts.update(delta);
      flash = Math.max(0, flash - delta);

      if (outcome !== "running") {
        outcomeTimer += delta;
        return;
      }

      movePlayer(delta, input);
      updateBullets(delta);
      updateEnemies(delta);
      if (outcome !== "running") {
        updateRecord(sharedState, "shooting", score);
        return;
      }
      updatePickups(delta);
      maybeFire(delta, input);
      maybeSpawnEnemy(delta);
      updateRecord(sharedState, "shooting", score);
    },
    snapshot() {
      const boss = getBoss();
      return {
        id: "shooting",
        title: "Blaster Fields",
        player,
        enemies,
        bullets,
        pickups,
        score,
        flash,
        outcome,
        outcomeTimer,
        resultText,
        gameOver: outcome === "gameOver",
        levelCleared: outcome === "cleared",
        level: levelConfig.level,
        maxLevel: MAX_SHOOTING_LEVEL,
        character,
        baddiesDefeated,
        baddiesRequired: levelConfig.baddiesRequired,
        boss,
        bossSpawned,
        floatingTexts: floatingTexts.list(),
        status: [
          { label: "Level", value: `${levelConfig.level}/${MAX_SHOOTING_LEVEL}` },
          { label: "Character", value: `${character.name}: ${character.ability}` },
          {
            label: "Baddies",
            value: boss ? "Boss battle" : `${baddiesDefeated}/${levelConfig.baddiesRequired}`
          },
          { label: "Health", value: `${Math.max(0, Math.ceil(player.health))}/${player.maxHealth}` },
          {
            label: "Boss",
            value: boss ? `${Math.ceil(boss.health)}/${boss.maxHealth}` : bossSpawned ? "Defeated" : "Waiting"
          },
          {
            label: "Weapons",
            value: `B ${getUpgradeLevel(sharedState, "blaster")} / H ${getUpgradeLevel(sharedState, "heavyBlaster")}`
          },
          { label: "Armour", value: upgradeLabel(sharedState.upgrades.armour) },
          { label: "Freezy", value: sharedState.upgrades.freezyKnife ? "Ready" : "No" }
        ]
      };
    },
    consumeEvents() {
      return events.drain();
    }
  };

  function resetRun() {
    levelConfig = getShootingLevelConfig(sharedState.shootingCampaign?.level || 1);
    character = getSelectedShootingCharacter(sharedState);
    playerStats = getShootingPlayerStats(sharedState, character);
    player = {
      x: WORLD.width / 2,
      y: WORLD.height / 2,
      radius: PLAYER_RADIUS,
      health: playerStats.maxHealth,
      maxHealth: playerStats.maxHealth,
      aimX: 0,
      aimY: -1,
      colour: character.colour,
      downed: false
    };
    enemies = [];
    bullets = [];
    pickups = [];
    score = 0;
    baddiesDefeated = 0;
    bossSpawned = false;
    spawnTimer = 250;
    fireTimer = 0;
    flash = 0;
    manualFireTimer = 0;
    outcome = "running";
    outcomeTimer = 0;
    resultText = "";
  }

  function movePlayer(delta, input) {
    const axisX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const axisY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const move = normaliseVector(axisX, axisY);
    const speed = 0.22 + getUpgradeLevel(sharedState, "blaster") * 0.012 + character.speedBonus;

    if (axisX || axisY) {
      player.aimX = move.x;
      player.aimY = move.y;
    }

    player.x = clamp(player.x + move.x * speed * delta, 40, WORLD.width - 40);
    player.y = clamp(player.y + move.y * speed * delta, 56, WORLD.height - 42);

    if (input.pointer?.isDown) {
      const aim = normaliseVector(input.pointer.x - player.x, input.pointer.y - player.y);
      player.aimX = aim.x;
      player.aimY = aim.y;
    }
  }

  function maybeFire(delta, input) {
    fireTimer -= delta;
    manualFireTimer = Math.max(0, manualFireTimer - delta);
    const wantsFire = input.fire || input.pointer?.isDown || manualFireTimer > 0;
    const blaster = getUpgradeLevel(sharedState, "blaster");
    const heavyBlaster = getUpgradeLevel(sharedState, "heavyBlaster");
    const cooldown = Math.max(90, 285 - blaster * 32 - character.fireCooldownBonus);

    if (!wantsFire || fireTimer > 0) {
      return;
    }

    const spread = blaster >= 3 ? [-0.12, 0, 0.12] : [0];
    for (const offset of spread) {
      const angle = Math.atan2(player.aimY, player.aimX) + offset;
      bullets.push({
        x: player.x + Math.cos(angle) * 20,
        y: player.y + Math.sin(angle) * 20,
        dx: Math.cos(angle),
        dy: Math.sin(angle),
        speed: 0.55 + blaster * 0.045,
        damage: 18 + blaster * 5 + heavyBlaster * 8 + character.damageBonus,
        life: 760,
        radius: 5
      });
    }

    fireTimer = cooldown;
  }

  function updateBullets(delta) {
    for (const bullet of bullets) {
      bullet.x += bullet.dx * bullet.speed * delta;
      bullet.y += bullet.dy * bullet.speed * delta;
      bullet.life -= delta;
    }

    for (let bulletIndex = bullets.length - 1; bulletIndex >= 0; bulletIndex -= 1) {
      const bullet = bullets[bulletIndex];
      if (
        bullet.life <= 0 ||
        bullet.x < -20 ||
        bullet.x > WORLD.width + 20 ||
        bullet.y < -20 ||
        bullet.y > WORLD.height + 20
      ) {
        bullets.splice(bulletIndex, 1);
      }
    }
  }

  function updateEnemies(delta) {
    for (const enemy of enemies) {
      enemy.freezeTimer = Math.max(0, enemy.freezeTimer - delta);
      const chase = normaliseVector(player.x - enemy.x, player.y - enemy.y);
      const frozenScale = enemy.freezeTimer > 0 ? 0.12 : 1;
      enemy.x += chase.x * enemy.speed * frozenScale * delta;
      enemy.y += chase.y * enemy.speed * frozenScale * delta;
      enemy.wobble += delta * 0.005;

      if (distance(enemy, player) < enemy.radius + player.radius) {
        player.health -= enemy.damageRate * playerStats.damageTakenMultiplier * delta;
        flash = 130;
      }
    }

    for (let enemyIndex = enemies.length - 1; enemyIndex >= 0; enemyIndex -= 1) {
      const enemy = enemies[enemyIndex];
      for (let bulletIndex = bullets.length - 1; bulletIndex >= 0; bulletIndex -= 1) {
        const bullet = bullets[bulletIndex];
        if (distance(enemy, bullet) < enemy.radius + bullet.radius) {
          enemy.health -= bullet.damage;
          applyShootingHitEffects(enemy, sharedState);
          bullets.splice(bulletIndex, 1);
          if (enemy.health <= 0) {
            defeatEnemy(enemy, enemyIndex);
          }
          break;
        }
      }
    }

    if (outcome === "running" && player.health <= 0) {
      player.health = 0;
      player.downed = true;
      outcome = "gameOver";
      resultText = "GAME OVER!";
      events.push({ type: "danger", text: "GAME OVER!" });
      updateRecord(sharedState, "shooting", score);
    }
  }

  function defeatEnemy(enemy, enemyIndex) {
    enemies.splice(enemyIndex, 1);

    if (enemy.isBoss) {
      clearLevel(enemy);
      return;
    }

    baddiesDefeated += 1;
    const earned = awardCoins(sharedState, getBaddieCoinReward(), "shootingCoins");
    score += 22 + levelConfig.level * 2;
    pickups.push({ kind: "coin", x: enemy.x, y: enemy.y, age: 0, value: earned, radius: 9 });
    maybeDropHeal(enemy);
    floatingTexts.add(`+${earned}`, enemy.x, enemy.y - 14);

    if (baddiesDefeated >= levelConfig.baddiesRequired && !bossSpawned) {
      spawnBoss();
    }
  }

  function clearLevel(enemy) {
    const baseReward = getBossCoinReward(levelConfig.level);
    const earned = awardCoins(sharedState, baseReward, "shootingBossCoins");
    score += baseReward;
    recordShootingLevelClear(sharedState, levelConfig.level);
    outcome = "cleared";
    resultText = "YOU CLEARED THE LEVEL!";
    floatingTexts.add(`+${earned}`, enemy.x, enemy.y - 36, 0xfff4a8);
    events.push({ type: "reward", text: `YOU CLEARED THE LEVEL! Boss reward: ${earned} coins.` });
    updateRecord(sharedState, "shooting", score);
  }

  function maybeDropHeal(enemy) {
    const medicBadge = getUpgradeLevel(sharedState, "medicBadge");
    const chance = Math.min(0.48, 0.16 + medicBadge * 0.05 + character.healChanceBonus);
    if (Math.random() > chance) {
      return;
    }

    pickups.push({
      kind: "heal",
      x: enemy.x,
      y: enemy.y,
      age: 0,
      value: 18 + medicBadge * 6 + character.healBonus,
      radius: 12
    });
  }

  function updatePickups(delta) {
    for (const pickup of pickups) {
      pickup.age += delta;
      if (pickup.kind === "coin") {
        pickup.y -= delta * 0.04;
      }

      if (pickup.kind === "heal" && distance(pickup, player) < pickup.radius + player.radius) {
        const before = player.health;
        player.health = clamp(player.health + pickup.value, 0, player.maxHealth);
        pickup.collected = true;
        if (player.health > before) {
          floatingTexts.add(`+${Math.round(player.health - before)} HP`, player.x, player.y - 28, 0x72df87);
        }
      }
    }

    for (let index = pickups.length - 1; index >= 0; index -= 1) {
      const pickup = pickups[index];
      const maxAge = pickup.kind === "heal" ? 7000 : 900;
      if (pickup.collected || pickup.age > maxAge) {
        pickups.splice(index, 1);
      }
    }
  }

  function maybeSpawnEnemy(delta) {
    if (bossSpawned || baddiesDefeated >= levelConfig.baddiesRequired) {
      return;
    }

    spawnTimer -= delta;
    if (spawnTimer > 0) {
      return;
    }

    enemies.push(createEnemy(levelConfig));
    spawnTimer = enemies.length > levelConfig.targetEnemies
      ? 900
      : levelConfig.spawnDelay;
  }

  function spawnBoss() {
    bossSpawned = true;
    const side = Math.floor(Math.random() * 4);
    enemies.push({
      type: "boss",
      label: "Final Boss",
      isBoss: true,
      x: side === 0 ? -60 : side === 1 ? WORLD.width + 60 : 110 + Math.random() * 740,
      y: side === 2 ? -60 : side === 3 ? WORLD.height + 60 : 80 + Math.random() * 380,
      radius: 38,
      health: levelConfig.bossHealth,
      maxHealth: levelConfig.bossHealth,
      speed: levelConfig.bossSpeed,
      damageRate: 0.024 * levelConfig.damageScale,
      wobble: Math.random() * 8,
      colour: 0x9c5cff,
      freezeTimer: 0
    });
    events.push({ type: "danger", text: "Final boss incoming!" });
  }

  function getBoss() {
    return enemies.find((enemy) => enemy.isBoss) || null;
  }
}

export function getShootingLevelConfig(level) {
  const safeLevel = clampLevel(level);
  return {
    level: safeLevel,
    baddiesRequired: Math.min(38, 5 + Math.floor(safeLevel / 15)),
    targetEnemies: Math.min(12, 4 + Math.floor(safeLevel / 45)),
    enemyHealthScale: 1 + safeLevel * 0.045,
    enemySpeedScale: 1 + safeLevel * 0.0026,
    damageScale: 1 + safeLevel * 0.011,
    bossHealth: Math.floor(240 + safeLevel * 14 + Math.floor(safeLevel / 25) * 80),
    bossSpeed: 0.045 + Math.min(0.11, safeLevel * 0.00022),
    spawnDelay: Math.max(270, 980 - safeLevel * 1.25)
  };
}

export function getBaddieCoinReward() {
  return BADDIE_REWARD;
}

export function getBossCoinReward(level) {
  const safeLevel = clampLevel(level);
  return Math.min(
    1000,
    100 + Math.floor((safeLevel - 1) * (900 / (MAX_SHOOTING_LEVEL - 1)))
  );
}

export function getUnlockedShootingCharacters(state) {
  return SHOOTING_CHARACTERS.filter((character) => (
    !character.unlockKey || Number(state.characters?.[character.unlockKey]) > 0
  ));
}

export function getSelectedShootingCharacter(state) {
  const unlocked = getUnlockedShootingCharacters(state);
  const selected = state.shootingCampaign?.selectedCharacter;
  return unlocked.find((character) => character.id === selected) || unlocked[0] || SHOOTING_CHARACTERS[0];
}

export function cycleShootingCharacter(state) {
  const unlocked = getUnlockedShootingCharacters(state);
  const current = getSelectedShootingCharacter(state);
  const currentIndex = unlocked.findIndex((character) => character.id === current.id);
  const next = unlocked[(currentIndex + 1) % unlocked.length] || current;

  if (!state.shootingCampaign) {
    state.shootingCampaign = { level: 1, clearedLevel: 0, selectedCharacter: next.id };
  } else {
    state.shootingCampaign.selectedCharacter = next.id;
  }

  return next;
}

export function getShootingPlayerStats(state, character = getSelectedShootingCharacter(state)) {
  const armour = getUpgradeLevel(state, "armour");
  const damageReduction = Math.min(0.62, armour * 0.08 + character.damageReduction);

  return {
    maxHealth: BASE_PLAYER_HEALTH + armour * 16 + character.healthBonus,
    damageReduction,
    damageTakenMultiplier: 1 - damageReduction
  };
}

export function applyShootingHitEffects(enemy, state) {
  if (!getUpgradeLevel(state, "freezyKnife")) {
    return false;
  }

  enemy.freezeTimer = Math.max(enemy.freezeTimer || 0, 1250);
  return true;
}

export function recordShootingLevelClear(state, level) {
  const safeLevel = clampLevel(level);
  if (!state.shootingCampaign) {
    state.shootingCampaign = { level: 1, clearedLevel: 0, selectedCharacter: "piko" };
  }

  state.shootingCampaign.clearedLevel = Math.max(
    Number(state.shootingCampaign.clearedLevel) || 0,
    safeLevel
  );
  state.shootingCampaign.level = Math.max(
    Number(state.shootingCampaign.level) || 1,
    Math.min(MAX_SHOOTING_LEVEL, safeLevel + 1)
  );

  return state.shootingCampaign.level;
}

function createEnemy(config) {
  const archetype = chooseEnemyArchetype(config.level);
  const side = Math.floor(Math.random() * 4);
  const health = Math.floor(archetype.health * config.enemyHealthScale);

  return {
    type: archetype.id,
    label: archetype.label,
    isBoss: false,
    x: side === 0 ? -30 : side === 1 ? WORLD.width + 30 : 80 + Math.random() * 800,
    y: side === 2 ? -30 : side === 3 ? WORLD.height + 30 : 70 + Math.random() * 410,
    radius: archetype.radius,
    health,
    maxHealth: health,
    speed: archetype.speed * config.enemySpeedScale,
    damageRate: archetype.damageRate * config.damageScale,
    wobble: Math.random() * 8,
    colour: archetype.colour,
    freezeTimer: 0
  };
}

function chooseEnemyArchetype(level) {
  const roll = Math.random();
  if (level >= 20 && roll > 0.72) {
    return ENEMY_ARCHETYPES[1];
  }
  if (level >= 8 && roll < 0.28) {
    return ENEMY_ARCHETYPES[2];
  }
  return ENEMY_ARCHETYPES[0];
}

function clampLevel(level) {
  return clamp(Math.floor(Number(level) || 1), 1, MAX_SHOOTING_LEVEL);
}

function upgradeLabel(level) {
  return level ? `Lv ${level}` : "Base";
}
