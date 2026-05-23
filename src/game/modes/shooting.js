import { awardCoins, getUpgradeLevel } from "../simulation/economy.js";
import { updateRecord } from "../simulation/state.js";
import { WORLD, clamp, createFloatingTexts, distance, makeEventQueue, normaliseVector } from "./shared.js";

const PLAYER_RADIUS = 15;

export function createShootingMode(sharedState) {
  const events = makeEventQueue();
  const floatingTexts = createFloatingTexts();
  let player;
  let enemies;
  let bullets;
  let pickups;
  let score;
  let wave;
  let spawnTimer;
  let fireTimer;
  let flash;
  let manualFireTimer;
  let gameOverTimer;

  resetRun();

  return {
    id: "shooting",
    title: "Blaster Fields",
    action(actionId) {
      if (actionId === "reset" || (actionId === "fire" && player.health <= 0)) {
        resetRun();
        events.push({ type: "info", text: "Blaster run ready." });
        return;
      }

      if (actionId === "fire") {
        manualFireTimer = 260;
      }
    },
    update(delta, input) {
      const upgrade = getUpgradeLevel(sharedState, "blaster");
      floatingTexts.update(delta);
      flash = Math.max(0, flash - delta);

      if (player.health <= 0) {
        gameOverTimer += delta;
        return;
      }

      movePlayer(delta, input, upgrade);
      updateBullets(delta);
      updateEnemies(delta, upgrade);
      updatePickups(delta);
      maybeFire(delta, input, upgrade);
      maybeSpawnEnemy(delta, upgrade);
      updateRecord(sharedState, "shooting", score);
    },
    snapshot() {
      return {
        id: "shooting",
        title: "Blaster Fields",
        player,
        enemies,
        bullets,
        pickups,
        score,
        wave,
        flash,
        gameOver: player.health <= 0,
        floatingTexts: floatingTexts.list(),
        status: [
          { label: "Score", value: score },
          { label: "Wave", value: wave },
          { label: "Health", value: Math.max(0, Math.ceil(player.health)) },
          { label: "Blaster", value: upgradeLabel(sharedState.upgrades.blaster) }
        ]
      };
    },
    consumeEvents() {
      return events.drain();
    }
  };

  function resetRun() {
    player = {
      x: WORLD.width / 2,
      y: WORLD.height / 2,
      radius: PLAYER_RADIUS,
      health: 100,
      aimX: 0,
      aimY: -1
    };
    enemies = [];
    bullets = [];
    pickups = [];
    score = 0;
    wave = 1;
    spawnTimer = 250;
    fireTimer = 0;
    flash = 0;
    manualFireTimer = 0;
    gameOverTimer = 0;
  }

  function movePlayer(delta, input, upgrade) {
    const axisX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const axisY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const move = normaliseVector(axisX, axisY);
    const speed = 0.22 + upgrade * 0.012;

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

  function maybeFire(delta, input, upgrade) {
    fireTimer -= delta;
    manualFireTimer = Math.max(0, manualFireTimer - delta);
    const wantsFire = input.fire || input.pointer?.isDown || manualFireTimer > 0;
    const cooldown = Math.max(105, 285 - upgrade * 32);

    if (!wantsFire || fireTimer > 0) {
      return;
    }

    const spread = upgrade >= 3 ? [-0.12, 0, 0.12] : [0];
    for (const offset of spread) {
      const angle = Math.atan2(player.aimY, player.aimX) + offset;
      bullets.push({
        x: player.x + Math.cos(angle) * 20,
        y: player.y + Math.sin(angle) * 20,
        dx: Math.cos(angle),
        dy: Math.sin(angle),
        speed: 0.55 + upgrade * 0.045,
        damage: 18 + upgrade * 5,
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

  function updateEnemies(delta, upgrade) {
    for (const enemy of enemies) {
      const chase = normaliseVector(player.x - enemy.x, player.y - enemy.y);
      enemy.x += chase.x * enemy.speed * delta;
      enemy.y += chase.y * enemy.speed * delta;
      enemy.wobble += delta * 0.005;

      if (distance(enemy, player) < enemy.radius + player.radius) {
        player.health -= (0.012 + wave * 0.0015) * delta;
        flash = 130;
      }
    }

    for (let enemyIndex = enemies.length - 1; enemyIndex >= 0; enemyIndex -= 1) {
      const enemy = enemies[enemyIndex];
      for (let bulletIndex = bullets.length - 1; bulletIndex >= 0; bulletIndex -= 1) {
        const bullet = bullets[bulletIndex];
        if (distance(enemy, bullet) < enemy.radius + bullet.radius) {
          enemy.health -= bullet.damage;
          bullets.splice(bulletIndex, 1);
          if (enemy.health <= 0) {
            defeatEnemy(enemy, enemyIndex, upgrade);
          }
          break;
        }
      }
    }

    if (player.health <= 0) {
      player.health = 0;
      events.push({ type: "danger", text: "Blaster run ended." });
      updateRecord(sharedState, "shooting", score);
    }
  }

  function defeatEnemy(enemy, enemyIndex, upgrade) {
    enemies.splice(enemyIndex, 1);
    const baseCoins = 3 + Math.floor(wave / 2) + Math.floor(upgrade / 2);
    const earned = awardCoins(sharedState, baseCoins, "shootingCoins");
    score += 22 + wave * 4;
    pickups.push({ x: enemy.x, y: enemy.y, age: 0, value: earned });
    floatingTexts.add(`+${earned}`, enemy.x, enemy.y - 14);
    events.push({ type: "reward", text: `Blaster reward: ${earned} coins.` });

    if (score > wave * 150) {
      wave += 1;
      events.push({ type: "info", text: `Wave ${wave}.` });
    }
  }

  function updatePickups(delta) {
    for (const pickup of pickups) {
      pickup.age += delta;
      pickup.y -= delta * 0.04;
    }

    for (let index = pickups.length - 1; index >= 0; index -= 1) {
      if (pickups[index].age > 900) {
        pickups.splice(index, 1);
      }
    }
  }

  function maybeSpawnEnemy(delta, upgrade) {
    spawnTimer -= delta;
    if (spawnTimer > 0) {
      return;
    }

    const side = Math.floor(Math.random() * 4);
    const enemy = {
      x: side === 0 ? -30 : side === 1 ? WORLD.width + 30 : 80 + Math.random() * 800,
      y: side === 2 ? -30 : side === 3 ? WORLD.height + 30 : 70 + Math.random() * 410,
      radius: 14 + Math.random() * 8,
      health: 34 + wave * 8,
      speed: 0.055 + wave * 0.004 + Math.random() * 0.018,
      wobble: Math.random() * 8,
      colour: Math.random() > 0.5 ? 0xff7a5c : 0xe84966
    };

    enemies.push(enemy);
    const targetCount = 4 + Math.min(8, wave);
    spawnTimer = enemies.length > targetCount
      ? 900
      : Math.max(260, 980 - wave * 42 - upgrade * 18);
  }
}

function upgradeLabel(level) {
  return level ? `Lv ${level}` : "Base";
}
