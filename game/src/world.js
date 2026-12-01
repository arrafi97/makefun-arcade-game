// The world: the keeper, falling stars, storm orbs, waves and particles.
// Pure simulation — no drawing here. main.js owns score/lives; this file
// owns movement, spawning patterns, collisions and the wave director.
import {
  STAGE_W,
  STAGE_H,
  GROUND_Y,
  FLOOR_Y,
  PLAYER,
  LIVES_START,
  WAVE_QUOTA_BASE,
  WAVE_QUOTA_STEP,
  COMBO_MAX,
  SCORE,
  SPAWN,
} from './config.js';
import { clamp, lerp, makeRng, range } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const state = {
    mode: 'title', // title | play | pause | over
    score: 0,
    best: 0,
    lives: LIVES_START,
    wave: 1,
    combo: 0,
    caughtTotal: 0,
    caughtWave: 0,
    missedTotal: 0,
    nearTotal: 0,
    quota: WAVE_QUOTA_BASE,
    time: 0,
    shake: 0,
    banner: null, // { text, sub, t, dur }
    invuln: 0,
    dashTime: 0,
    dashCd: 0,
    player: { x: 640, y: 520, vx: 0, vy: 0, tilt: 0, bob: 0, radius: PLAYER.radius },
    stars: [],
    orbs: [],
    parts: [],
    floats: [],
    spawnT: 0.6,
    calmT: 0,
    overStats: null,
    starfield: [],
    fireflies: [],
  };

  // Fixed background dressing, seeded once so every run looks the same.
  for (let i = 0; i < 110; i++) {
    state.starfield.push({
      x: rng() * STAGE_W,
      y: rng() * 560,
      r: range(rng, 0.7, 2.2),
      tw: range(rng, 0, Math.PI * 2),
      sp: range(rng, 0.4, 1.6),
    });
  }
  for (let i = 0; i < 26; i++) {
    state.fireflies.push({
      x: rng() * STAGE_W,
      y: range(rng, GROUND_Y + 8, STAGE_H - 8),
      ph: range(rng, 0, Math.PI * 2),
      sp: range(rng, 0.5, 1.4),
      amp: range(rng, 6, 18),
    });
  }

  function quotaFor(wave) {
    return WAVE_QUOTA_BASE + (wave - 1) * WAVE_QUOTA_STEP;
  }

  function fallSpeed(wave) {
    return SPAWN.fallStart + (wave - 1) * SPAWN.fallStep;
  }

  function spawnInterval(wave) {
    return Math.max(SPAWN.intervalMin, SPAWN.intervalStart - (wave - 1) * SPAWN.intervalStep);
  }

  function orbChance(wave) {
    return Math.min(SPAWN.orbChanceMax, SPAWN.orbChanceStart + (wave - 1) * SPAWN.orbChanceStep);
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const s = range(rng, speed * 0.3, speed);
      state.parts.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 40,
        life: range(rng, 0.4, 0.9),
        max: 0.9,
        size: range(rng, 2, 5),
        color,
      });
    }
  }

  function floater(x, y, text, color) {
    state.floats.push({ x, y, text, color, life: 1.1, max: 1.1 });
  }

  function showBanner(text, sub, dur = 1.8) {
    state.banner = { text, sub, t: 0, dur };
  }

  function spawnStar(kind, x, vx = 0) {
    const gold = kind === 'gold';
    const speed = fallSpeed(state.wave) * (gold ? 1.35 : range(rng, 0.85, 1.15));
    state.stars.push({
      kind,
      x: x ?? range(rng, 40, STAGE_W - 40),
      y: -30,
      vx,
      vy: speed,
      r: gold ? 20 : 15,
      rot: rng() * Math.PI,
      spin: range(rng, -1.6, 1.6),
      sway: range(rng, 0, 26),
      swayF: range(rng, 0.8, 2.0),
      ph: rng() * Math.PI * 2,
      nearMissed: false,
    });
  }

  function spawnOrb(x) {
    state.orbs.push({
      x: x ?? range(rng, 50, STAGE_W - 50),
      y: -40,
      vx: range(rng, -40, 40),
      vy: fallSpeed(state.wave) * range(rng, 0.7, 0.95),
      r: range(rng, 24, 30),
      wob: range(rng, 0, Math.PI * 2),
      blink: range(rng, 0, 3),
    });
  }

  // One spawn beat: a readable pattern, not a random sprinkle.
  function spawnPattern() {
    const wave = state.wave;
    const roll = rng();
    if (roll < 0.22 && wave >= 2) {
      // Stream: five stars in a row, drifting sideways.
      const cx = range(rng, 200, STAGE_W - 200);
      const dir = rng() < 0.5 ? -1 : 1;
      for (let i = 0; i < 5; i++) {
        const s = spawnStar('star', cx + i * 46 * dir, dir * 22);
        void s;
      }
    } else if (roll < 0.38 && wave >= 3) {
      // Arc: stars fanning out from one point.
      const cx = range(rng, 300, STAGE_W - 300);
      for (let i = -2; i <= 2; i++) spawnStar('star', cx + i * 60, i * 34);
    } else if (roll < 0.5 && wave >= 2) {
      // Gold rush: a golden star guarded by two orbs.
      const gx = range(rng, 240, STAGE_W - 240);
      spawnStar('gold', gx);
      spawnOrb(gx - 90);
      spawnOrb(gx + 90);
      return;
    } else {
      spawnStar(rng() < SPAWN.goldChance ? 'gold' : 'star');
    }
    if (rng() < orbChance(wave)) spawnOrb();
  }

  function startGame() {
    state.mode = 'play';
    state.score = 0;
    state.lives = LIVES_START;
    state.wave = 1;
    state.combo = 0;
    state.caughtTotal = 0;
    state.caughtWave = 0;
    state.missedTotal = 0;
    state.nearTotal = 0;
    state.quota = quotaFor(1);
    state.stars = [];
    state.orbs = [];
    state.parts = [];
    state.floats = [];
    state.spawnT = 0.8;
    state.calmT = 0;
    state.invuln = 0;
    state.overStats = null;
    state.player.x = 640;
    state.player.y = 520;
    state.player.vx = 0;
    state.player.vy = 0;
    showBanner('GELOMBANG 1', 'Tangkap bintang jatuh — hindari awan gelap');
  }

  function endGame() {
    state.mode = 'over';
    state.overStats = {
      score: state.score,
      wave: state.wave,
      caught: state.caughtTotal,
      near: state.nearTotal,
    };
    if (state.score > state.best) state.best = state.score;
  }

  function updatePlayer(dt, input) {
    const p = state.player;
    const ax = input.axis();
    if (input.hasKeys()) {
      p.vx += ax.x * PLAYER.accel * dt;
      p.vy += ax.y * PLAYER.accel * dt;
    } else if (input.mouse.inside) {
      // Mouse: glide toward the pointer, faster the farther it is.
      const dx = input.mouse.x - p.x;
      const dy = input.mouse.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        const sp = Math.min(PLAYER.maxSpeed, 120 + d * 1.6);
        p.vx = lerp(p.vx, (dx / d) * sp, Math.min(1, dt * 14));
        p.vy = lerp(p.vy, (dy / d) * sp, Math.min(1, dt * 14));
      } else {
        p.vx *= 0.8;
        p.vy *= 0.8;
      }
    }
    if (state.dashTime > 0) {
      state.dashTime -= dt;
      p.vx = clamp(p.vx, -PLAYER.dashSpeed, PLAYER.dashSpeed);
      p.vy = clamp(p.vy, -PLAYER.dashSpeed, PLAYER.dashSpeed);
    } else {
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > PLAYER.maxSpeed) {
        p.vx = (p.vx / sp) * PLAYER.maxSpeed;
        p.vy = (p.vy / sp) * PLAYER.maxSpeed;
      }
      p.vx *= Math.pow(PLAYER.drag, dt * 60);
      p.vy *= Math.pow(PLAYER.drag, dt * 60);
    }
    p.x = clamp(p.x + p.vx * dt, 24, STAGE_W - 24);
    p.y = clamp(p.y + p.vy * dt, 90, FLOOR_Y);
    p.tilt = clamp(p.vx / PLAYER.maxSpeed, -1, 1) * 0.35;
    p.bob += dt * 3;
    if (state.dashCd > 0) state.dashCd -= dt;
    if (state.invuln > 0) state.invuln -= dt;
  }

  function doDash() {
    if (state.dashCd > 0 || state.dashTime > 0) return false;
    const p = state.player;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp < 40) {
      p.vy = -PLAYER.dashSpeed * 0.7;
    } else {
      p.vx = (p.vx / sp) * PLAYER.dashSpeed;
      p.vy = (p.vy / sp) * PLAYER.dashSpeed;
    }
    state.dashTime = PLAYER.dashTime;
    state.dashCd = PLAYER.dashCooldown;
    burst(p.x, p.y + 18, '#ffe9a8', 8, 120);
    return true;
  }

  // Returns the events this frame produced (for sound + score popups).
  function update(dt, input) {
    const events = [];
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);
    if (state.banner) {
      state.banner.t += dt;
      if (state.banner.t >= state.banner.dur) state.banner = null;
    }
    for (const f of state.starfield) f.tw += dt * f.sp;
    for (const f of state.fireflies) f.ph += dt * f.sp;

    // Particles and floaters always animate, even on menus.
    for (let i = state.parts.length - 1; i >= 0; i--) {
      const pt = state.parts[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
      if (pt.life <= 0) state.parts.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i--) {
      const fl = state.floats[i];
      fl.life -= dt;
      fl.y -= 42 * dt;
      if (fl.life <= 0) state.floats.splice(i, 1);
    }

    if (state.mode !== 'play') return events;

    // Dash on Space or click.
    if (input.wasPressed(['Space']) || input.wasClicked()) {
      if (doDash()) events.push({ type: 'dash' });
    }

    updatePlayer(dt, input);

    if (state.calmT > 0) {
      state.calmT -= dt;
    } else {
      state.spawnT -= dt;
      if (state.spawnT <= 0) {
        spawnPattern();
        state.spawnT = spawnInterval(state.wave) * range(rng, 0.85, 1.2);
      }
    }

    const p = state.player;
    // Stars: fall, sway, catch, near-miss, or hit the ground.
    for (let i = state.stars.length - 1; i >= 0; i--) {
      const s = state.stars[i];
      s.y += s.vy * dt;
      s.x += (s.vx + Math.sin(state.time * s.swayF + s.ph) * s.sway) * dt;
      s.rot += s.spin * dt;
      s.x = clamp(s.x, 16, STAGE_W - 16);
      const dx = s.x - p.x;
      const dy = s.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < p.radius + s.r + 8) {
        const mult = Math.min(state.combo + 1, COMBO_MAX);
        const pts = (s.kind === 'gold' ? SCORE.goldStar : SCORE.star) * mult;
        state.score += pts;
        state.combo = Math.min(state.combo + 1, COMBO_MAX);
        state.caughtTotal++;
        state.caughtWave++;
        burst(s.x, s.y, s.kind === 'gold' ? '#ffc93c' : '#fff7d6', s.kind === 'gold' ? 22 : 12, 220);
        floater(s.x, s.y - 18, `+${pts}`, s.kind === 'gold' ? '#ffc93c' : '#fff6d8');
        events.push({ type: s.kind === 'gold' ? 'gold' : 'catch', combo: state.combo });
        state.stars.splice(i, 1);
        if (state.caughtWave >= state.quota) {
          const bonus = SCORE.waveBonus * state.wave;
          state.score += bonus;
          events.push({ type: 'waveClear', wave: state.wave, bonus });
          state.wave++;
          state.quota = quotaFor(state.wave);
          state.caughtWave = 0;
          state.calmT = 1.4;
          showBanner(`GELOMBANG ${state.wave}`, `Bonus +${bonus} — makin cepat, makin ramai`);
        }
        continue;
      }
      // Near miss: a star slips past just beside the keeper.
      if (!s.nearMissed && s.y > p.y - 10 && s.y < p.y + 70 && Math.abs(dx) < 78 && Math.abs(dx) > p.radius + s.r) {
        s.nearMissed = true;
        state.score += SCORE.nearMiss;
        state.nearTotal++;
        floater(p.x, p.y - 44, 'NYARIS! +5', '#7ee2a8');
        events.push({ type: 'nearMiss' });
      }
      if (s.y > GROUND_Y + 10) {
        // A star that lands is lost: the combo breaks, no life lost.
        if (state.combo > 0) floater(s.x, GROUND_Y - 24, 'KOMBO PUTUS', '#ff8fa3');
        state.combo = 0;
        state.missedTotal++;
        burst(s.x, GROUND_Y, '#8d7bb8', 6, 90);
        state.stars.splice(i, 1);
      }
    }

    // Storm orbs: one touch costs a lantern. The reason for death is always visible.
    for (let i = state.orbs.length - 1; i >= 0; i--) {
      const o = state.orbs[i];
      o.y += o.vy * dt;
      o.x += (o.vx + Math.sin(state.time * 1.4 + o.wob) * 30) * dt;
      o.x = clamp(o.x, 30, STAGE_W - 30);
      o.blink -= dt;
      const dx = o.x - p.x;
      const dy = o.y - p.y;
      if (state.invuln <= 0 && Math.hypot(dx, dy) < p.radius + o.r - 6) {
        state.lives--;
        state.combo = 0;
        state.invuln = 1.6;
        state.shake = 1;
        burst(p.x, p.y, '#e5484d', 26, 300);
        floater(p.x, p.y - 48, 'KENA AWAN GELAP!', '#ff5d73');
        events.push({ type: 'hit', lives: state.lives });
        state.orbs.splice(i, 1);
        if (state.lives <= 0) {
          endGame();
          events.push({ type: 'gameOver', score: state.score });
        }
        continue;
      }
      if (o.y > GROUND_Y + 40) state.orbs.splice(i, 1);
    }
    return events;
  }

  return {
    state,
    rng,
    startGame,
    update,
    showBanner,
    spawnStar,
    spawnOrb,
    burst,
    floater,
    quotaFor,
  };
}
