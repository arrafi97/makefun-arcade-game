// All drawing: night sky, village, keeper, falling things, HUD and menus.
// The HUD is drawn on the canvas so it is inside every screenshot:
// score at the top, lantern lives in a corner, wave number, game over
// with the final score.
import { STAGE_W, STAGE_H, GROUND_Y, PALETTE, PLAYER } from './config.js';
import { clamp, easeOut } from './random.js';

const FONT = "'Trebuchet MS', Verdana, sans-serif";

function starPath(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawSky(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(0.85, PALETTE.skyLow);
  g.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Moon with craters, upper right but clear of the combo badge.
  const mx = 980;
  const my = 100;
  const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 130);
  glow.addColorStop(0, PALETTE.moonGlow);
  glow.addColorStop(1, 'rgba(255, 233, 168, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 130, my - 130, 260, 260);
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(mx, my, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 164, 92, 0.35)';
  ctx.beginPath();
  ctx.arc(mx - 20, my + 4, 7, 0, Math.PI * 2);
  ctx.arc(mx + 6, my + 16, 10, 0, Math.PI * 2);
  ctx.arc(mx + 18, my - 18, 6, 0, Math.PI * 2);
  ctx.fill();

  // Twinkling background stars.
  for (const st of s.starfield) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(st.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = PALETTE.starWhite;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Slow drifting clouds.
  ctx.fillStyle = 'rgba(42, 18, 80, 0.55)';
  for (let i = 0; i < 3; i++) {
    const cx = ((s.time * (8 + i * 4) + i * 480) % (STAGE_W + 320)) - 160;
    const cy = 120 + i * 68;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 150, 26, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 90, cy + 10, 110, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVillage(ctx, s) {
  // Rooftops: joglo gables, a mosque dome and minaret, warm windows.
  ctx.fillStyle = '#0d0524';
  ctx.fillRect(0, GROUND_Y, STAGE_W, STAGE_H - GROUND_Y);
  ctx.fillStyle = '#160a33';
  // Back row of roofs.
  for (let x = -40; x < STAGE_W + 40; x += 150) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x + 75, GROUND_Y - 46);
    ctx.lineTo(x + 150, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }
  // Mosque dome + minaret, left third.
  ctx.beginPath();
  ctx.arc(300, GROUND_Y - 18, 46, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(288, GROUND_Y - 66, 24, 10);
  ctx.fillRect(360, GROUND_Y - 120, 16, 120);
  ctx.beginPath();
  ctx.moveTo(360, GROUND_Y - 120);
  ctx.lineTo(368, GROUND_Y - 142);
  ctx.lineTo(376, GROUND_Y - 120);
  ctx.closePath();
  ctx.fill();
  // Front row: houses with lit windows.
  ctx.fillStyle = '#0a0318';
  for (let x = 0; x < STAGE_W; x += 190) {
    ctx.fillRect(x + 20, GROUND_Y - 34, 130, 34);
    ctx.beginPath();
    ctx.moveTo(x + 10, GROUND_Y - 34);
    ctx.lineTo(x + 85, GROUND_Y - 66);
    ctx.lineTo(x + 160, GROUND_Y - 34);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 201, 60, 0.85)';
  const windows = [70, 90, 150, 260, 340, 430, 560, 620, 700, 760, 830, 900, 990, 1060, 1130, 1180, 1210];
  for (let i = 0; i < windows.length; i++) {
    const wx = windows[i];
    if (Math.abs(wx - 300) < 60) continue; // keep the dome clear
    ctx.fillRect(wx, GROUND_Y - 24, 12, 14);
  }
  // Fireflies over the fields.
  for (const f of s.fireflies) {
    const a = 0.25 + 0.75 * Math.abs(Math.sin(f.ph));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe89a';
    ctx.beginPath();
    ctx.arc(f.x + Math.sin(f.ph * 0.7) * f.amp, f.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawKeeper(ctx, s) {
  const p = s.player;
  const bob = Math.sin(p.bob) * 3;
  const blink = s.invuln > 0 && Math.floor(s.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.rotate(p.tilt);
  // v2: the keeper is drawn 1.7x bigger — in v1 it was a tiny glow lost in
  // the sky at thumbnail size. Collision radius grew with it (config).
  ctx.scale(1.7, 1.7);
  if (blink) ctx.globalAlpha = 0.35;
  // Warm glow.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 64);
  glow.addColorStop(0, PALETTE.keeperGlow);
  glow.addColorStop(1, 'rgba(255, 201, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-64, -64, 128, 128);
  // Little wisp body.
  ctx.fillStyle = PALETTE.keeperBody;
  ctx.beginPath();
  ctx.arc(0, -6, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1033';
  ctx.beginPath();
  ctx.arc(-5, -8, 2.2, 0, Math.PI * 2);
  ctx.arc(5, -8, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1d1033';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -3, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Paper lantern it carries.
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.roundRect(-13, 8, 26, 30, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.lanternHot;
  ctx.beginPath();
  ctx.roundRect(-13, 8, 26, 12, 8);
  ctx.fill();
  ctx.strokeStyle = '#b97e1e';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-13, 18);
  ctx.lineTo(13, 18);
  ctx.moveTo(-13, 28);
  ctx.lineTo(13, 28);
  ctx.stroke();
  ctx.fillStyle = '#b97e1e';
  ctx.fillRect(-2, 38, 4, 10);
  ctx.restore();
}

function drawStar(ctx, st) {
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.rotate(st.rot);
  const gold = st.kind === 'gold';
  ctx.shadowColor = gold ? PALETTE.gold : '#fff7d6';
  ctx.shadowBlur = 18;
  ctx.fillStyle = gold ? PALETTE.gold : '#fffbe8';
  starPath(ctx, 0, 0, st.r, 0);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = gold ? '#fff3c4' : '#ffffff';
  starPath(ctx, 0, 0, st.r * 0.55, 0.4);
  ctx.fill();
  if (gold) {
    ctx.strokeStyle = 'rgba(255, 201, 60, 0.9)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (st.r + 6), Math.sin(a) * (st.r + 6));
      ctx.lineTo(Math.cos(a) * (st.r + 16), Math.sin(a) * (st.r + 16));
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawOrb(ctx, o, time) {
  ctx.save();
  ctx.translate(o.x, o.y);
  // Scale with the orb's radius: shot orbs are bigger than live ones.
  const k = (o.r || 27) / 27;
  ctx.scale(k, k);
  // Dark cloud body with a red rim: the threat reads at a glance.
  ctx.shadowColor = PALETTE.orbRim;
  ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.orb;
  ctx.beginPath();
  ctx.arc(-14, 4, 16, 0, Math.PI * 2);
  ctx.arc(0, -6, 20, 0, Math.PI * 2);
  ctx.arc(15, 4, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(229, 72, 77, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -2, 26, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  // Angry eye, blinking.
  const open = o.blink > 0 ? 0.15 : 1;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, 2, 9, 6 * open + 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (open > 0.5) {
    ctx.fillStyle = PALETTE.orbEye;
    ctx.beginPath();
    ctx.arc(0, 2, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lightning flicker under the cloud.
  if (Math.sin(time * 7 + o.wob) > 0.86) {
    ctx.strokeStyle = '#ffe95e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-4, 18);
    ctx.lineTo(2, 30);
    ctx.lineTo(-3, 38);
    ctx.lineTo(5, 52);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, s) {
  for (const pt of s.parts) {
    ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, s) {
  ctx.textAlign = 'center';
  ctx.font = `bold 22px ${FONT}`;
  for (const fl of s.floats) {
    ctx.globalAlpha = clamp(fl.life / fl.max, 0, 1);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
}

function lanternIcon(ctx, x, y, lit) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 10;
  }
  ctx.fillStyle = lit ? PALETTE.lantern : 'rgba(120, 100, 160, 0.5)';
  ctx.beginPath();
  ctx.roundRect(-9, -12, 18, 24, 6);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = lit ? '#b97e1e' : 'rgba(120, 100, 160, 0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-9, -4);
  ctx.lineTo(9, -4);
  ctx.moveTo(-9, 4);
  ctx.lineTo(9, 4);
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, s) {
  // Score, big and centred at the top.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('S K O R', STAGE_W / 2, 26);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText(String(s.score).padStart(6, '0'), STAGE_W / 2, 68);

  // Wave, top left, with the quota progress bar.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('GELOMBANG', 28, 26);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(String(s.wave), 28, 60);
  ctx.fillStyle = 'rgba(255, 246, 216, 0.25)';
  ctx.fillRect(28, 72, 150, 8);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(28, 72, 150 * clamp(s.caughtWave / s.quota, 0, 1), 8);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText(`${s.caughtWave}/${s.quota} bintang`, 28, 98);

  // Lives (lanterns) top right, combo badge under them.
  for (let i = 0; i < 3; i++) {
    lanternIcon(ctx, STAGE_W - 44 - i * 36, 34, i < s.lives);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText('LENTERA', STAGE_W - 28, 66);
  if (s.combo >= 2) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`KOMBO x${Math.min(s.combo, 8)}`, STAGE_W - 28, 100);
  }
  // Dash cooldown pip, bottom right.
  if (s.dashCd > 0) {
    ctx.fillStyle = 'rgba(255, 246, 216, 0.4)';
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText('DASH...', STAGE_W - 28, STAGE_H - 18);
  } else {
    ctx.fillStyle = PALETTE.ok;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText('SPASI = DASH', STAGE_W - 28, STAGE_H - 18);
  }
}

function drawBanner(ctx, s) {
  if (!s.banner) return;
  const t = clamp(s.banner.t / s.banner.dur, 0, 1);
  const a = t < 0.15 ? easeOut(t / 0.15) : t > 0.75 ? 1 - (t - 0.75) / 0.25 : 1;
  const y = 240 + (1 - easeOut(Math.min(t * 3, 1))) * -30;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  // Dark backing so falling stars never show through the letters (v1).
  ctx.font = `bold 54px ${FONT}`;
  const w1 = ctx.measureText(s.banner.text).width;
  ctx.font = `bold 20px ${FONT}`;
  const w2 = ctx.measureText(s.banner.sub).width;
  const bw = Math.max(w1, w2) + 56;
  ctx.fillStyle = 'rgba(10, 3, 24, 0.6)';
  ctx.beginPath();
  ctx.roundRect(STAGE_W / 2 - bw / 2, y - 62, bw, 116, 16);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 54px ${FONT}`;
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 24;
  ctx.fillText(s.banner.text, STAGE_W / 2, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(s.banner.sub, STAGE_W / 2, y + 36);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawTitle(ctx, s) {
  ctx.fillStyle = 'rgba(10, 3, 24, 0.45)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  panel(ctx, 330, 120, 620, 440);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 84px ${FONT}`;
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 30;
  ctx.fillText('LENTERA', 640, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('Penjaga Langit Malam', 640, 262);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Tangkap bintang jatuh. Hindari awan gelap.', 640, 306);
  ctx.fillText('Bintang emas = 50 poin. Kombo menaikkan skor.', 640, 336);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('GERAK  mouse / ← → ↑ ↓      DASH  Spasi / klik', 640, 392);
  ctx.fillText('JEDA  P      SUARA  M      ULANG  R', 640, 424);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 24px ${FONT}`;
  const pulse = 0.7 + 0.3 * Math.sin(s.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('Klik atau tekan Spasi untuk mulai', 640, 486);
  ctx.globalAlpha = 1;
  if (s.best > 0) {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`Skor terbaik: ${s.best}`, 640, 524);
  }
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10, 3, 24, 0.55)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  panel(ctx, 440, 260, 400, 170);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText('JEDA', 640, 330);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Tekan P untuk lanjut — R untuk ulang', 640, 380);
}

function drawGameOver(ctx, s) {
  ctx.fillStyle = 'rgba(10, 3, 24, 0.6)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const st = s.overStats || { score: s.score, wave: s.wave, caught: s.caughtTotal, near: s.nearTotal };
  panel(ctx, 350, 110, 580, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('GAME OVER', 640, 190);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('SKOR AKHIR', 640, 244);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 72px ${FONT}`;
  ctx.fillText(String(st.score), 640, 322);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `21px ${FONT}`;
  ctx.fillText(`Gelombang ${st.wave}   •   ${st.caught} bintang ditangkap   •   ${st.near} nyaris`, 640, 368);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(`Skor terbaik: ${s.best}`, 640, 408);
  ctx.fillStyle = PALETTE.text;
  const pulse = 0.7 + 0.3 * Math.sin(s.time * 4);
  ctx.globalAlpha = pulse;
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('Tekan R — main lagi', 640, 500);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = `16px ${FONT}`;
  ctx.fillText('Langit masih menunggu penjaganya.', 640, 540);
}

export function render(ctx, world) {
  const s = world.state;
  // The shake transform applies only to the world: v1 shook the HUD too,
  // which clipped "SPASI = DASH" off the right edge in the wave shot.
  ctx.save();
  if (s.shake > 0) {
    const m = s.shake * 9;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawSky(ctx, s);
  drawVillage(ctx, s);
  for (const st of s.stars) drawStar(ctx, st);
  for (const o of s.orbs) drawOrb(ctx, o, s.time);
  if (s.mode !== 'title' || s.showKeeperInTitle) drawKeeper(ctx, s);
  drawParticles(ctx, s);
  drawFloaters(ctx, s);
  ctx.restore();
  // HUD and overlays are never shaken.
  if (s.mode !== 'title') drawHud(ctx, s);
  drawBanner(ctx, s);
  if (s.mode === 'title') drawTitle(ctx, s);
  if (s.mode === 'pause') drawPause(ctx);
  if (s.mode === 'over') drawGameOver(ctx, s);
  // Controls hint, only while playing.
  if (s.mode === 'play') {
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(217, 200, 245, 0.75)';
    ctx.font = `15px ${FONT}`;
    ctx.fillText('Mouse / ← → ↑ ↓ bergerak  •  Spasi dash  •  P jeda  •  M suara', 28, STAGE_H - 18);
  }
}
