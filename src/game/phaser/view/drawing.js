import { MODE_IDS } from "../../simulation/state.js";
import { plotArea } from "../../modes/gardening.js";

export function createDrawingView(scene) {
  const graphics = scene.add.graphics();
  const textPool = [];
  let textIndex = 0;

  return {
    draw(snapshot, sharedState) {
      textIndex = 0;
      graphics.clear();

      switch (snapshot.id) {
        case MODE_IDS.SHOOTING:
          drawShooting(graphics, snapshot, drawText);
          break;
        case MODE_IDS.RACING:
          drawRacing(graphics, snapshot);
          break;
        case MODE_IDS.GARDENING:
          drawGardening(graphics, snapshot);
          break;
        case MODE_IDS.PET:
          drawPet(graphics, snapshot, sharedState);
          break;
        default:
          drawHub(graphics, snapshot);
      }

      drawFloatingTexts(snapshot.floatingTexts || []);
      hideUnusedText();
    }
  };

  function drawFloatingTexts(items) {
    for (const item of items) {
      const alpha = Math.max(0, 1 - item.age / 1200);
      drawText(item.text, item.x, item.y, {
        fontFamily: "Verdana, Arial, sans-serif",
        fontSize: "20px",
        fontStyle: "700",
        color: numberToHex(item.colour || 0xfff4a8),
        stroke: "#1f2430",
        strokeThickness: 4
      }, alpha);
    }
  }

  function drawText(text, x, y, style, alpha = 1) {
    let label = textPool[textIndex];
    if (!label) {
      label = scene.add.text(0, 0, "", style).setOrigin(0.5);
      textPool.push(label);
    }

    label.setText(String(text));
    label.setPosition(x, y);
    label.setStyle(style);
    label.setAlpha(alpha);
    label.setVisible(true);
    textIndex += 1;
  }

  function hideUnusedText() {
    for (let index = textIndex; index < textPool.length; index += 1) {
      textPool[index].setVisible(false);
    }
  }
}

function drawHub(g, snapshot) {
  g.fillStyle(0x26332e, 1);
  g.fillRect(0, 0, 960, 540);
  g.fillStyle(0x375543, 1);
  g.fillEllipse(480, 284, 760, 370);
  g.fillStyle(0xd8b66b, 1);
  g.fillRect(0, 304, 960, 48);
  g.fillRect(456, 80, 52, 460);
  g.fillStyle(0x20352f, 0.72);
  g.fillEllipse(480, 280, 176, 112);
  g.lineStyle(5, 0xf5df91, 0.75);
  g.strokeCircle(480, 280, 64 + Math.sin(snapshot.pulse) * 5);

  for (const portal of snapshot.portals) {
    const bob = Math.sin(snapshot.pulse + portal.x * 0.02) * 8;
    g.fillStyle(0x17202a, 0.55);
    g.fillEllipse(portal.x, portal.y + 36, 94, 20);
    g.fillStyle(portal.colour, 0.95);
    g.fillCircle(portal.x, portal.y + bob, 46);
    g.lineStyle(7, 0xfff4c2, 0.8);
    g.strokeCircle(portal.x, portal.y + bob, 50);
    g.fillStyle(0xffffff, 0.45);
    g.fillCircle(portal.x - 14, portal.y - 14 + bob, 12);
  }
}

function drawShooting(g, snapshot, drawText) {
  g.fillStyle(0x171c26, 1);
  g.fillRect(0, 0, 960, 540);
  g.lineStyle(1, 0x2d394b, 0.65);
  for (let x = 0; x <= 960; x += 48) {
    g.lineBetween(x, 0, x, 540);
  }
  for (let y = 0; y <= 540; y += 48) {
    g.lineBetween(0, y, 960, y);
  }

  if (snapshot.flash > 0) {
    g.fillStyle(0xff3f5e, Math.min(0.22, snapshot.flash / 600));
    g.fillRect(0, 0, 960, 540);
  }

  for (const bullet of snapshot.bullets) {
    g.fillStyle(0xfff0a6, 1);
    g.fillCircle(bullet.x, bullet.y, bullet.radius);
  }

  for (const enemy of snapshot.enemies) {
    const frozen = enemy.freezeTimer > 0;
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(enemy.x, enemy.y + enemy.radius, enemy.radius * 2, 10);
    g.fillStyle(frozen ? 0x9eeaff : enemy.colour, 1);
    if (enemy.isBoss) {
      g.fillCircle(enemy.x + Math.sin(enemy.wobble) * 3, enemy.y, enemy.radius);
      g.fillCircle(enemy.x - 18, enemy.y - 22, 15);
      g.fillCircle(enemy.x + 18, enemy.y - 22, 15);
      drawBar(g, enemy.x - 62, enemy.y - 58, 124, 10, enemy.health / enemy.maxHealth, 0xe84966, 0x3a2433);
    } else {
      g.fillCircle(enemy.x + Math.sin(enemy.wobble) * 3, enemy.y, enemy.radius);
    }
    if (frozen) {
      g.lineStyle(3, 0xc7f8ff, 0.85);
      g.strokeCircle(enemy.x, enemy.y, enemy.radius + 4);
    }
    g.fillStyle(0xfff4d2, 1);
    g.fillCircle(enemy.x - 4, enemy.y - 4, 3);
  }

  for (const pickup of snapshot.pickups) {
    if (pickup.kind === "heal") {
      g.fillStyle(0x72df87, Math.max(0.35, 1 - pickup.age / 7000));
      g.fillCircle(pickup.x, pickup.y, 12);
      g.fillStyle(0x143021, 1);
      g.fillRect(pickup.x - 7, pickup.y - 2, 14, 4);
      g.fillRect(pickup.x - 2, pickup.y - 7, 4, 14);
    } else {
      g.fillStyle(0xffcb45, Math.max(0, 1 - pickup.age / 900));
      g.fillCircle(pickup.x, pickup.y, 9);
    }
  }

  const p = snapshot.player;
  g.fillStyle(0x000000, 0.25);
  g.fillEllipse(p.x, p.y + 18, 42, 14);
  g.fillStyle(p.colour || 0x63d1ff, 1);
  if (snapshot.gameOver) {
    g.fillEllipse(p.x, p.y + 10, p.radius * 2.5, p.radius * 1.15);
    g.fillStyle(0xfff5bf, 1);
    g.fillCircle(p.x + 12, p.y + 5, 4);
  } else {
    g.fillCircle(p.x, p.y, p.radius);
    g.fillStyle(0xfff5bf, 1);
    g.fillCircle(p.x + p.aimX * 10, p.y + p.aimY * 10, 6);
  }
  drawBar(g, 32, 30, 190, 14, p.health / p.maxHealth, 0x55df7f, 0x5d2a36);

  if (snapshot.gameOver || snapshot.levelCleared) {
    const colour = snapshot.gameOver ? 0xe84966 : 0x72df87;
    const fill = snapshot.gameOver ? 0x241923 : 0x163124;
    drawBanner(g, 480, 270, 560, 104, fill, colour);
    drawText(snapshot.resultText, 480, 270, {
      fontFamily: "Verdana, Arial, sans-serif",
      fontSize: "34px",
      fontStyle: "900",
      color: snapshot.gameOver ? "#ffc4cb" : "#d8ffe1",
      stroke: "#121820",
      strokeThickness: 6
    });
  }
}

function drawRacing(g, snapshot) {
  g.fillStyle(0x253834, 1);
  g.fillRect(0, 0, 960, 540);
  g.fillStyle(0x1c1f25, 1);
  g.fillRect(240, 0, 480, 540);
  g.lineStyle(4, 0xf4d06f, 0.9);
  g.lineBetween(240, 0, 240, 540);
  g.lineBetween(720, 0, 720, 540);
  g.lineStyle(3, 0xf8f8e8, 0.55);
  for (const lane of snapshot.lanes.slice(0, -1)) {
    const x = lane + 84;
    for (let y = -40; y < 560; y += 86) {
      g.lineBetween(x, y + (snapshot.distance % 86), x, y + 42 + (snapshot.distance % 86));
    }
  }

  for (const obstacle of snapshot.obstacles) {
    g.fillStyle(0xff8f4f, 1);
    g.fillRoundedRect(obstacle.x - 28, obstacle.y - 20, 56, 38, 8);
    g.fillStyle(0x3d2731, 1);
    g.fillCircle(obstacle.x - 18, obstacle.y + 16, 7);
    g.fillCircle(obstacle.x + 18, obstacle.y + 16, 7);
  }

  for (const spark of snapshot.sparks) {
    g.fillStyle(0xffe35d, Math.max(0, 1 - spark.age / 650));
    g.fillCircle(spark.x + Math.sin(spark.age) * 20, spark.y, 7);
  }

  const car = snapshot.car;
  g.fillStyle(0x000000, 0.25);
  g.fillEllipse(car.x, car.y + 40, 70, 20);
  g.fillStyle(snapshot.boostTimer > 0 ? 0xfff17a : 0x45c4b0, 1);
  g.fillRoundedRect(car.x - 24 + car.lean * 5, car.y - 35, car.width, car.height, 10);
  g.fillStyle(0x132126, 1);
  g.fillRoundedRect(car.x - 14 + car.lean * 5, car.y - 24, 28, 20, 5);
  g.fillStyle(0xf7f0d2, 1);
  g.fillRect(car.x - 18 + car.lean * 5, car.y + 24, 36, 8);
  drawBar(g, 32, 30, 190, 14, snapshot.fuel / 100, 0xffce57, 0x55383b);
}

function drawGardening(g, snapshot) {
  g.fillStyle(0x253b2d, 1);
  g.fillRect(0, 0, 960, 540);
  g.fillStyle(0x87c56c, 0.6);
  g.fillEllipse(480, 280, 700, 330);
  g.fillStyle(0x5aa95b, 0.55);
  for (let i = 0; i < 24; i += 1) {
    const x = 80 + ((i * 137) % 820);
    const y = 70 + ((i * 67) % 400);
    g.fillEllipse(x, y, 44, 16);
  }

  snapshot.plots.forEach((plot, index) => {
    const area = plotArea(index);
    const selected = index === snapshot.selectedPlot;
    g.fillStyle(0x5b3d2a, 1);
    g.fillRoundedRect(area.x, area.y, area.size, area.size, 8);
    g.fillStyle(0x7a5638, 1);
    g.fillRoundedRect(area.x + 9, area.y + 9, area.size - 18, area.size - 18, 5);
    if (selected) {
      g.lineStyle(5, 0xfff1a8, 1);
      g.strokeRoundedRect(area.x - 4, area.y - 4, area.size + 8, area.size + 8, 10);
    }

    if (plot.crop) {
      const centreX = area.x + area.size / 2;
      const baseY = area.y + area.size - 22;
      const height = 18 + plot.growth * 0.55;
      g.lineStyle(6, 0x3f9d4d, 1);
      g.lineBetween(centreX, baseY, centreX, baseY - height);
      g.fillStyle(plot.ready ? 0xffcb45 : 0x52c86d, 1);
      g.fillCircle(centreX - 14, baseY - height * 0.6, 13);
      g.fillCircle(centreX + 14, baseY - height * 0.72, 13);
      g.fillCircle(centreX, baseY - height, plot.ready ? 17 : 12);
      drawBar(g, area.x + 14, area.y + 12, area.size - 28, 8, plot.growth / 100, 0x70e076, 0x3a2f27);
      drawBar(g, area.x + 14, area.y + 25, area.size - 28, 6, plot.water / 100, 0x77d9ff, 0x3a2f27);
    }
  });
}

function drawPet(g, snapshot, sharedState) {
  g.fillStyle(0x2b2731, 1);
  g.fillRect(0, 0, 960, 540);
  g.fillStyle(0xf3c77d, 1);
  g.fillRect(0, 360, 960, 180);
  g.fillStyle(0x95d0c8, 1);
  g.fillRoundedRect(184, 76, 592, 308, 22);
  g.fillStyle(0x7157a8, 0.2);
  g.fillCircle(750, 130, 58);
  g.fillStyle(0xe96d5f, 0.26);
  g.fillCircle(222, 140, 44);

  const pet = snapshot.pet;
  const bob = Math.sin(snapshot.moodPulse) * 9;
  const moodColour = pet.happiness > 70 ? 0xffcf5d : pet.happiness > 40 ? 0x73d2de : 0x9fa8b8;
  g.fillStyle(0x000000, 0.22);
  g.fillEllipse(480, 382, 210, 34);
  g.fillStyle(moodColour, 1);
  g.fillEllipse(480, 270 + bob, 176, 150);
  g.fillStyle(0xfff3d1, 1);
  g.fillCircle(444, 246 + bob, 16);
  g.fillCircle(516, 246 + bob, 16);
  g.fillStyle(0x232634, 1);
  g.fillCircle(448, 248 + bob, 7);
  g.fillCircle(512, 248 + bob, 7);
  g.lineStyle(5, 0x232634, 1);
  const smile = pet.happiness > 45 ? 22 : -12;
  g.beginPath();
  g.arc(480, 284 + bob, 30, 0.18, Math.PI - 0.18, pet.happiness <= 45);
  g.strokePath();

  g.fillStyle(0x7b4e33, 1);
  g.fillRoundedRect(220, 358, 118, 42, 12);
  g.fillStyle(0xe1ee8f, 1);
  g.fillCircle(278, 354, 28);
  g.fillStyle(0x5e72d7, 1);
  g.fillCircle(692, 354, 31);
  g.fillStyle(0xffffff, 0.35);
  g.fillCircle(682, 344, 10);

  drawBar(g, 305, 60, 130, 12, 1 - pet.hunger / 100, 0x72df87, 0x57404a);
  drawBar(g, 415, 60, 130, 12, pet.happiness / 100, 0xffcf5d, 0x57404a);
  drawBar(g, 525, 60, 130, 12, pet.energy / 100, 0x77d9ff, 0x57404a);

  if (sharedState.inventory.treats > 0) {
    g.fillStyle(0xff88a5, 1);
    g.fillCircle(596, 340, 12);
    g.fillCircle(615, 354, 9);
  }
}

function drawBar(g, x, y, width, height, ratio, colour, backColour) {
  g.fillStyle(backColour, 1);
  g.fillRoundedRect(x, y, width, height, height / 2);
  g.fillStyle(colour, 1);
  g.fillRoundedRect(x, y, Math.max(height, width * Math.max(0, Math.min(1, ratio))), height, height / 2);
}

function drawBanner(g, x, y, width, height, fill, stroke) {
  g.fillStyle(fill, 0.86);
  g.fillRoundedRect(x - width / 2, y - height / 2, width, height, 14);
  g.lineStyle(4, stroke, 1);
  g.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 14);
}

function numberToHex(value) {
  return `#${value.toString(16).padStart(6, "0")}`;
}
