export const WORLD = Object.freeze({
  width: 960,
  height: 540
});

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function normaliseVector(x, y) {
  const length = Math.hypot(x, y);
  if (!length) {
    return { x: 0, y: -1 };
  }

  return { x: x / length, y: y / length };
}

export function makeEventQueue() {
  const events = [];
  return {
    push(event) {
      events.push({ at: Date.now(), ...event });
    },
    drain() {
      return events.splice(0, events.length);
    }
  };
}

export function createFloatingTexts() {
  const texts = [];
  return {
    add(text, x, y, colour = 0xfff4a8) {
      texts.push({ text, x, y, age: 0, colour });
    },
    update(delta) {
      for (const item of texts) {
        item.age += delta;
        item.y -= delta * 0.035;
      }
      for (let index = texts.length - 1; index >= 0; index -= 1) {
        if (texts[index].age > 1200) {
          texts.splice(index, 1);
        }
      }
    },
    list() {
      return texts;
    }
  };
}
