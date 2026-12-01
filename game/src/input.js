// MOTHKEEPER — keyboard and mouse input. The keeper answers in the same frame:
// arrow keys / WASD steer, the mouse steers by position, click or Enter starts,
// R restarts instantly, M mutes. Nothing here waits for the next frame.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 640,
    mouseY: 480,
    mouseActive: false,
    mouseDown: false,
    // Edge-triggered actions, consumed once per frame by the main loop.
    pressedStart: false,
    pressedRestart: false,
    pressedMute: false,
  };

  function isStartKey(code) {
    return code === 'Enter' || code === 'Space';
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    input.keys.add(event.code);
    if (isStartKey(event.code)) input.pressedStart = true;
    if (event.code === 'KeyR') input.pressedRestart = true;
    if (event.code === 'KeyM') input.pressedMute = true;
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPoint(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseActive = true;
    input.mouseDown = true;
    input.pressedStart = true;
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return input;
}

// Steering vector for this frame: keys win while held, otherwise the mouse
// pulls the keeper toward the pointer. Returns {x, y} in -1..1.
export function steerVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) x -= 1;
  if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) x += 1;
  if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) y -= 1;
  if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) y += 1;
  if (x !== 0 || y !== 0) {
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len, byKeys: true };
  }
  return { x: 0, y: 0, byKeys: false };
}

export function consumeEdges(input) {
  const edges = {
    start: input.pressedStart,
    restart: input.pressedRestart,
    mute: input.pressedMute,
  };
  input.pressedStart = false;
  input.pressedRestart = false;
  input.pressedMute = false;
  return edges;
}
