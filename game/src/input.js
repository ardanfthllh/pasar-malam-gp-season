// input.js — keyboard + touch controls for Pasar Malam GP.
// Drive: arrows / WASD. Sambal Boost: Space or Shift. Use item: E or Ctrl.
// Pause: P / Esc. Mute: M. Confirm: Enter. Menus: arrows + Enter, mouse click, tap.
// Touch: drag to steer toward your finger (auto-throttle), on-screen BOOST / ITEM buttons.

export function makeInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered, consumed by menus
  const input = {
    keys, pressed,
    pointer: null,        // {x, y} in canvas coords while dragging
    buttons: { boost: false, item: false },
    clicked: null,        // {x, y} one-shot menu click
    consume(code) { const had = pressed.has(code); pressed.delete(code); return had; },
    down(...codes) { return codes.some(c => keys.has(c)); },
    endFrame() { pressed.clear(); input.clicked = null; },
  };
  addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  const toCanvas = e => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  };
  canvas.addEventListener('pointerdown', e => {
    const p = toCanvas(e);
    input.pointer = p;
    input.clicked = p;
    if (p.x > canvas.width - 140 && p.y > canvas.height - 380 && p.y < canvas.height - 240) input.buttons.boost = true;
    if (p.x < 140 && p.y > canvas.height - 380 && p.y < canvas.height - 240) input.buttons.item = true;
  });
  canvas.addEventListener('pointermove', e => { if (input.pointer) input.pointer = toCanvas(e); });
  const release = () => { input.pointer = null; input.buttons.boost = false; input.buttons.item = false; };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  return input;
}

// Player driving control from the current input state. `kartScreen` is where the player
// kart is drawn, so touch-drag steers relative to the kart, not the screen centre.
export function playerControl(input, kart, kartScreen) {
  let throttle = 0, steer = 0;
  if (input.down('ArrowUp', 'KeyW')) throttle += 1;
  if (input.down('ArrowDown', 'KeyS')) throttle -= 1;
  if (input.down('ArrowLeft', 'KeyA')) steer -= 1;
  if (input.down('ArrowRight', 'KeyD')) steer += 1;
  if (input.pointer && kartScreen) {
    const dx = input.pointer.x - kartScreen.x, dy = input.pointer.y - kartScreen.y;
    if (Math.hypot(dx, dy) > 26) {
      let diff = Math.atan2(dy, dx) - kart.a;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      steer = Math.max(-1, Math.min(1, diff * 2.2));
      throttle = Math.abs(diff) > 2.4 ? -0.6 : 1;
    }
  }
  const boost = input.down('Space', 'ShiftLeft', 'ShiftRight') || input.buttons.boost;
  return { throttle, steer, boost };
}
