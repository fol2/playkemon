export function createInputState(scene) {
  const keys = scene.input.keyboard.addKeys({
    up: "UP",
    down: "DOWN",
    left: "LEFT",
    right: "RIGHT",
    w: "W",
    a: "A",
    s: "S",
    d: "D",
    space: "SPACE",
    shift: "SHIFT"
  });

  return {
    keys,
    pointerWasDown: false
  };
}

export function readInput(scene, inputState) {
  const pointer = scene.input.activePointer;
  const pointerIsDown = pointer?.isDown || false;
  const pointerData = {
    x: pointer?.worldX ?? 0,
    y: pointer?.worldY ?? 0,
    isDown: pointerIsDown,
    justDown: pointerIsDown && !inputState.pointerWasDown
  };

  inputState.pointerWasDown = pointerIsDown;

  return {
    up: isDown(inputState.keys.up) || isDown(inputState.keys.w),
    down: isDown(inputState.keys.down) || isDown(inputState.keys.s),
    left: isDown(inputState.keys.left) || isDown(inputState.keys.a),
    right: isDown(inputState.keys.right) || isDown(inputState.keys.d),
    fire: isDown(inputState.keys.space),
    boost: isDown(inputState.keys.shift),
    pointer: pointerData
  };
}

function isDown(key) {
  return Boolean(key?.isDown);
}
