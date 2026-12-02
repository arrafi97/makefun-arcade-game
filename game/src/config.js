// LENTERA — Penjaga Langit Malam: all tuning in one place.
// Canvas is a fixed 1280x720 stage; CSS scales it to the window.
export const STAGE_W = 1280;
export const STAGE_H = 720;
export const GROUND_Y = 648; // top of the village silhouette
export const FLOOR_Y = 660; // lowest the keeper may fly

export const PLAYER = {
  radius: 34, // v2: matches the bigger keeper sprite (was 26)
  accel: 2600,
  maxSpeed: 460,
  drag: 0.86,
  dashSpeed: 900,
  dashTime: 0.16,
  dashCooldown: 1.2,
};

export const LIVES_START = 3;
export const WAVE_QUOTA_BASE = 10; // stars to catch to clear wave 1
export const WAVE_QUOTA_STEP = 4; // +4 stars per wave
export const COMBO_MAX = 8;

export const SCORE = {
  star: 10,
  goldStar: 50,
  nearMiss: 5,
  waveBonus: 100, // x wave number on clear
};

export const SPAWN = {
  intervalStart: 1.05, // seconds between spawns, wave 1
  intervalMin: 0.34,
  intervalStep: 0.07, // faster each wave
  fallStart: 130, // px/s, wave 1
  fallStep: 16, // +px/s per wave
  goldChance: 0.09,
  orbChanceStart: 0.16,
  orbChanceStep: 0.02,
  orbChanceMax: 0.38,
};

export const PALETTE = {
  skyTop: '#12082e',
  skyMid: '#2a1250',
  skyLow: '#57205e',
  horizon: '#b5506e',
  moon: '#ffe9a8',
  moonGlow: 'rgba(255, 233, 168, 0.35)',
  starWhite: '#fff7d6',
  gold: '#ffc93c',
  goldDeep: '#f39c12',
  orb: '#241533',
  orbRim: '#e5484d',
  orbEye: '#ff5d73',
  keeperBody: '#ffe9a8',
  keeperGlow: 'rgba(255, 201, 60, 0.45)',
  lantern: '#ffdf8e',
  lanternHot: '#fff3c4',
  text: '#fff6d8',
  textDim: '#d9c8f5',
  danger: '#ff5d73',
  ok: '#7ee2a8',
  panel: 'rgba(18, 8, 46, 0.82)',
  panelEdge: '#ffc93c',
};

export const KEYS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  dash: ['Space'],
  pause: ['KeyP', 'Escape'],
  restart: ['KeyR'],
  mute: ['KeyM'],
  start: ['Enter', 'Space'],
};
