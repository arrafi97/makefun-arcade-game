// Keyboard + mouse input, read once per frame by the game loop.
// Mouse moves the keeper toward the pointer; keys steer directly.
// The canvas also reports clicks (dash / start / restart).
import { KEYS } from './config.js';

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set(); // consumed once per frame
  const mouse = { x: 640, y: 360, inside: false, clicked: false };
  let clicked = false;

  function codeOf(e) {
    return e.code;
  }

  function onKeyDown(e) {
    if (e.repeat) return;
    down.add(codeOf(e));
    pressed.add(codeOf(e));
    if (KEYS.dash.includes(codeOf(e)) || KEYS.start.includes(codeOf(e))) e.preventDefault();
  }

  function onKeyUp(e) {
    down.delete(codeOf(e));
  }

  function toStage(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    };
  }

  function onMouseMove(e) {
    const p = toStage(e);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  }

  function onMouseDown(e) {
    const p = toStage(e);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
    clicked = true;
    mouse.clicked = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });

  function held(list) {
    return list.some((c) => down.has(c));
  }

  return {
    mouse,
    axis() {
      // -1..1 steering from keys; 0 when no key is held.
      let x = 0;
      let y = 0;
      if (held(KEYS.left)) x -= 1;
      if (held(KEYS.right)) x += 1;
      if (held(KEYS.up)) y -= 1;
      if (held(KEYS.down)) y += 1;
      return { x, y };
    },
    hasKeys() {
      return (
        held(KEYS.left) || held(KEYS.right) || held(KEYS.up) || held(KEYS.down)
      );
    },
    // True once for the frame the key went down; cleared by endFrame().
    wasPressed(list) {
      return list.some((c) => pressed.has(c));
    },
    wasClicked() {
      return clicked;
    },
    endFrame() {
      pressed.clear();
      clicked = false;
      mouse.clicked = false;
    },
  };
}
