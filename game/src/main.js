// LENTERA — Penjaga Langit Malam. Game loop, state machine and wiring.
// One rule: catch the falling stars, dodge the storm orbs.
import { STAGE_W, STAGE_H, KEYS } from './config.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = STAGE_W;
canvas.height = STAGE_H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261202);
const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
const s = world.state;

// Best score lives in memory; localStorage is a bonus, never required.
try {
  const saved = Number(window.localStorage.getItem('lentera-best') || 0);
  if (Number.isFinite(saved) && saved > 0) s.best = saved;
} catch {
  /* hosted top-10 pages block storage; the game plays on regardless */
}

function saveBest() {
  try {
    window.localStorage.setItem('lentera-best', String(s.best));
  } catch {
    /* ignore */
  }
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'catch') audio.catchStar(e.combo);
    else if (e.type === 'gold') audio.catchGold();
    else if (e.type === 'nearMiss') audio.nearMiss();
    else if (e.type === 'dash') audio.dash();
    else if (e.type === 'hit') {
      audio.hit();
      if (e.lives <= 0) audio.gameOver();
    } else if (e.type === 'waveClear') audio.waveClear(e.wave);
    else if (e.type === 'gameOver') saveBest();
  }
}

function startPlaying() {
  audio.unlock();
  audio.startMusic();
  world.startGame();
}

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.1) dt = 0.1; // tab was hidden; never spiral
  acc += dt;

  // Fixed-step simulation so play feels identical on every machine.
  while (acc >= STEP) {
    acc -= STEP;
    if (s.mode === 'title') {
      if (input.wasPressed(KEYS.start) || input.wasClicked()) startPlaying();
      world.update(STEP, input);
    } else if (s.mode === 'play') {
      if (input.wasPressed(KEYS.pause)) {
        s.mode = 'pause';
      } else if (input.wasPressed(KEYS.restart)) {
        startPlaying();
      } else if (input.wasPressed(KEYS.mute)) {
        audio.toggleMute();
      } else {
        handleEvents(world.update(STEP, input));
      }
    } else if (s.mode === 'pause') {
      if (input.wasPressed(KEYS.pause)) s.mode = 'play';
      else if (input.wasPressed(KEYS.restart)) startPlaying();
      world.update(STEP, input);
    } else if (s.mode === 'over') {
      if (input.wasPressed(KEYS.restart) || input.wasClicked()) startPlaying();
      world.update(STEP, input);
    }
    input.endFrame();
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}

// Shot mode (?shot=...) is driven by shots.js; normal play starts here.
if (!params.has('shot')) {
  world.showBanner('LENTERA', 'Penjaga Langit Malam', 2.4);
  requestAnimationFrame(frame);
}

window.__world = world;
window.addEventListener('error', (e) => {
  window.__pageError = String(e.message || e.error || 'page error');
});
