// Deterministic screenshot driver: ?shot=start|play|wave|end&seed=N
// builds one fixed, busy frame per mode, steps the simulation a fixed
// number of frames, then raises window.__shotReady for the camera.
// No audio, no input, no wall-clock dependence: the same seed always
// renders the same pixels.
import { STAGE_W, GROUND_Y } from './config.js';
import { createWorld } from './world.js';
import { render } from './render.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot') || 'play';
const seed = Number(params.get('seed') || 7);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280;
canvas.height = 720;

const world = createWorld(seed);
const s = world.state;
// A stub input: the keeper never moves in shots; the world is scripted.
const stubInput = {
  mouse: { x: 640, y: 520, inside: false, clicked: false },
  axis: () => ({ x: 0, y: 0 }),
  hasKeys: () => false,
  wasPressed: () => false,
  wasClicked: () => false,
  endFrame: () => {},
};

function placeKeeper(x, y) {
  s.player.x = x;
  s.player.y = y;
  s.player.vx = 0;
  s.player.vy = 0;
}

function scatterStars(n, goldAt) {
  for (let i = 0; i < n; i++) {
    const kind = goldAt !== undefined && i === goldAt ? 'gold' : 'star';
    const x = 90 + ((i * 173 + seed * 31) % (STAGE_W - 180));
    const y = 60 + ((i * 97 + seed * 17) % 380);
    s.stars.push({
      kind,
      x, y,
      vx: (i % 3 - 1) * 14,
      vy: 120 + i * 12,
      r: kind === 'gold' ? 26 : 19, // v2: bigger, so the rain reads at thumbnail size
      rot: i * 0.7,
      spin: 0.8,
      sway: 14,
      swayF: 1.2,
      ph: i,
      nearMissed: false,
    });
  }
}

function scatterOrbs(n) {
  for (let i = 0; i < n; i++) {
    const x = 200 + ((i * 331 + seed * 53) % (STAGE_W - 400));
    const y = 90 + ((i * 131 + seed * 29) % 300);
    s.orbs.push({ x, y, vx: 0, vy: 110, r: 34, wob: i, blink: i === 1 ? 0.4 : 2 }); // v2: was 27
  }
}

function step(n) {
  for (let i = 0; i < n; i++) world.update(1 / 60, stubInput);
}

if (shot === 'start') {
  // Title screen over a calm sky with a few stars drifting, and the keeper
  // flying beside the panel: v1 hid him behind it entirely.
  s.mode = 'title';
  scatterStars(11, 2);
  step(90);
  s.stars = s.stars.slice(0, 9);
  s.mode = 'title';
  placeKeeper(1090, 540);
  s.showKeeperInTitle = true;
} else if (shot === 'play') {
  // Cover: wave 3 in full swing — score, lives, combo, gold star, orbs.
  world.startGame();
  s.wave = 3;
  s.score = 1240;
  s.combo = 4;
  s.caughtWave = 7;
  s.quota = 18;
  placeKeeper(620, 480);
  scatterStars(13, 2);
  scatterOrbs(2);
  step(150);
  s.banner = null;
  // Re-assert the scripted HUD: the live simulation may have caught or
  // dropped a star while stepping, and stale popups must not linger.
  s.score = 1240;
  s.combo = 4;
  s.lives = 3;
  s.caughtWave = 7;
  s.floats = [];
  // Popups go on last so they are still alive in the rendered frame.
  world.floater(700, 300, '+40', '#ffc93c');
  world.burst(700, 330, '#fff7d6', 10, 160);
} else if (shot === 'wave') {
  // Wave 5 chaos: dense arc, gold star guarded by orbs, high combo.
  world.startGame();
  s.wave = 5;
  s.score = 4860;
  s.combo = 6;
  s.caughtWave = 11;
  s.quota = 26;
  s.lives = 2;
  placeKeeper(560, 500);
  scatterStars(17, 6);
  scatterOrbs(3);
  step(170);
  s.banner = { text: 'GELOMBANG 5', sub: 'Bonus +400 — makin cepat, makin ramai', t: 0.9, dur: 1.8 };
  s.score = 4860;
  s.combo = 6;
  s.lives = 2;
  s.caughtWave = 11;
  s.floats = [];
  world.floater(560, 440, 'NYARIS! +5', '#7ee2a8');
  world.burst(560, 470, '#e5484d', 8, 140);
} else {
  // Game over: the final score, big and unmistakable.
  world.startGame();
  s.wave = 5;
  s.score = 4860;
  s.best = 4860;
  s.caughtTotal = 87;
  s.nearTotal = 9;
  s.quota = 26;
  s.lives = 0;
  s.banner = null; // startGame's wave-1 banner must not bleed through the panel
  s.mode = 'over';
  s.overStats = { score: 4860, wave: 5, caught: 87, near: 9 };
  placeKeeper(120, 600); // keep the keeper out from behind the panel
  scatterStars(7, 1);
  step(60);
  s.mode = 'over';
}

render(ctx, world);
window.__world = world;
window.__shotReady = true;
window.addEventListener('error', (e) => {
  window.__pageError = String(e.message || e.error || 'page error');
});
