import { awardCoins, getUpgradeLevel } from "../simulation/economy.js";
import { updateRecord } from "../simulation/state.js";
import { WORLD, clamp, createFloatingTexts, makeEventQueue } from "./shared.js";

const LANES = [312, 480, 648];

export function createRacingMode(sharedState) {
  const events = makeEventQueue();
  const floatingTexts = createFloatingTexts();
  let car;
  let obstacles;
  let sparks;
  let distance;
  let speed;
  let fuel;
  let score;
  let spawnTimer;
  let laneCooldown;
  let milestone;
  let boostTimer;
  let ended;

  resetRace();

  return {
    id: "racing",
    title: "Turbo Track",
    action(actionId) {
      if (actionId === "reset") {
        resetRace();
        events.push({ type: "info", text: "Turbo track ready." });
        return;
      }

      if (actionId === "boost") {
        boostTimer = 700;
      }
    },
    update(delta, input) {
      const engine = getUpgradeLevel(sharedState, "engine");
      floatingTexts.update(delta);
      updateSparks(delta);

      if (ended) {
        return;
      }

      updateLane(delta, input);
      updateSpeed(delta, input, engine);
      updateDistance(delta, engine);
      updateObstacles(delta, engine);
      maybeSpawnObstacle(delta, engine);
      updateRecord(sharedState, "racing", score);

      if (fuel <= 0) {
        fuel = 0;
        ended = true;
        events.push({ type: "danger", text: "Race finished." });
      }
    },
    snapshot() {
      return {
        id: "racing",
        title: "Turbo Track",
        lanes: LANES,
        car,
        obstacles,
        sparks,
        distance,
        speed,
        fuel,
        score,
        ended,
        boostTimer,
        floatingTexts: floatingTexts.list(),
        status: [
          { label: "Distance", value: `${Math.floor(distance)} m` },
          { label: "Speed", value: `${Math.floor(speed * 100)} kph` },
          { label: "Fuel", value: Math.ceil(fuel) },
          { label: "Engine", value: upgradeLabel(sharedState.upgrades.engine) }
        ]
      };
    },
    consumeEvents() {
      return events.drain();
    }
  };

  function resetRace() {
    car = {
      lane: 1,
      x: LANES[1],
      y: 440,
      width: 42,
      height: 70,
      lean: 0
    };
    obstacles = [];
    sparks = [];
    distance = 0;
    speed = 1.1;
    fuel = 100;
    score = 0;
    spawnTimer = 500;
    laneCooldown = 0;
    milestone = 120;
    boostTimer = 0;
    ended = false;
  }

  function updateLane(delta, input) {
    laneCooldown -= delta;
    if (laneCooldown <= 0) {
      if (input.left && car.lane > 0) {
        car.lane -= 1;
        car.lean = -1;
        laneCooldown = 165;
      } else if (input.right && car.lane < LANES.length - 1) {
        car.lane += 1;
        car.lean = 1;
        laneCooldown = 165;
      }
    }

    car.x += (LANES[car.lane] - car.x) * Math.min(1, delta * 0.014);
    car.lean *= Math.pow(0.001, delta / 1000);
  }

  function updateSpeed(delta, input, engine) {
    const topSpeed = 2.1 + engine * 0.22;
    const boost = input.boost || boostTimer > 0;
    speed += (topSpeed - speed) * 0.004 * delta;

    if (boost && fuel > 0) {
      speed += (0.55 + engine * 0.08) * Math.min(1, delta / 380);
      fuel -= (0.018 + engine * 0.002) * delta;
    } else {
      fuel -= 0.0045 * delta;
    }

    boostTimer = Math.max(0, boostTimer - delta);
    speed = clamp(speed, 0.65, topSpeed + 0.8);
    fuel = clamp(fuel, 0, 100);
  }

  function updateDistance(delta, engine) {
    distance += speed * delta * 0.025;
    score = Math.floor(distance + speed * 40);

    if (distance >= milestone) {
      const earned = awardCoins(sharedState, 8 + engine * 2, "racingCoins");
      floatingTexts.add(`+${earned}`, car.x, car.y - 52);
      events.push({ type: "reward", text: `Race milestone: ${earned} coins.` });
      milestone += 120;
    }
  }

  function updateObstacles(delta, engine) {
    const roadSpeed = speed * (0.22 + engine * 0.006);
    for (const obstacle of obstacles) {
      obstacle.y += roadSpeed * delta;
      obstacle.spin += delta * 0.004;
    }

    for (let index = obstacles.length - 1; index >= 0; index -= 1) {
      const obstacle = obstacles[index];
      const hitLane = obstacle.lane === car.lane && Math.abs(obstacle.y - car.y) < 55;
      if (hitLane) {
        speed = Math.max(0.65, speed * 0.55);
        fuel = Math.max(0, fuel - 18);
        sparks.push({ x: car.x, y: car.y - 20, age: 0 });
        events.push({ type: "danger", text: "Collision on the track." });
        obstacles.splice(index, 1);
        continue;
      }

      if (obstacle.y > WORLD.height + 80) {
        const earned = awardCoins(sharedState, 2, "racingCoins");
        floatingTexts.add(`+${earned}`, obstacle.x, 410, 0xb8ffca);
        obstacles.splice(index, 1);
      }
    }
  }

  function maybeSpawnObstacle(delta, engine) {
    spawnTimer -= delta;
    if (spawnTimer > 0) {
      return;
    }

    const lane = Math.floor(Math.random() * LANES.length);
    obstacles.push({
      lane,
      x: LANES[lane],
      y: -60,
      width: 54,
      height: 38,
      spin: Math.random() * 6
    });

    spawnTimer = Math.max(360, 900 - speed * 90 - engine * 30);
  }

  function updateSparks(delta) {
    for (const spark of sparks) {
      spark.age += delta;
      spark.y -= delta * 0.035;
    }

    for (let index = sparks.length - 1; index >= 0; index -= 1) {
      if (sparks[index].age > 650) {
        sparks.splice(index, 1);
      }
    }
  }
}

function upgradeLabel(level) {
  return level ? `Lv ${level}` : "Base";
}
