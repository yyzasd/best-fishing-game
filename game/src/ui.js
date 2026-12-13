// ui.js — everything the player reads: the ledger bar across the top,
// spot tabs, the cast/tension meters, and the panels (title, catch
// card, tackle shop, species log, help, day's end). Panels are drawn
// on the same canvas as the sea so screenshots show one honest frame.
// Clickable regions are registered into state.buttons each frame.

import { SPOTS, GEAR, SPECIES, RARITY, DAY_SECONDS, QUOTA_COINS, ZONE_NAMES } from './species.js';
import { W, H, WATER_Y } from './scene.js';
import { drawFish } from './fish-art.js';
import { snapLine, speciesSeen } from './game.js';

const INK = '#f3ead2';
const GOLD = '#ffc857';
const PANEL = 'rgba(9, 24, 38, 0.92)';
const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 18);
  ctx.strokeStyle = 'rgba(255,200,87,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function button(state, ctx, id, x, y, w, h, label, opts = {}) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w
    && state.mouse.y >= y && state.mouse.y <= y + h;
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = opts.active ? 'rgba(255,200,87,0.92)'
    : opts.disabled ? 'rgba(70,86,100,0.75)'
    : hover ? 'rgba(38,78,110,0.95)' : 'rgba(16,42,64,0.88)';
  ctx.fill();
  ctx.strokeStyle = opts.active ? '#ffe9a3' : 'rgba(180,214,240,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 16,
    opts.active ? '#243447' : opts.disabled ? '#9db2c0' : INK, 'center');
  if (!opts.disabled) state.buttons.push({ id, x, y, w, h });
  return hover;
}

function dayPhaseName(p) {
  if (p < 0.12) return 'Dawn';
  if (p < 0.38) return 'Morning';
  if (p < 0.58) return 'Noon';
  if (p < 0.8) return 'Afternoon';
  if (p < 0.94) return 'Golden hour';
  return 'Dusk';
}

function clockText(state) {
  const s = Math.max(0, Math.ceil(state.timeLeft));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

export function drawUI(ctx, state, t) {
  state.buttons = [];
  drawTopBar(ctx, state, t);
  if (state.phase !== 'title') drawSpotTabs(ctx, state);
  drawZoneMarkers(ctx, state, t);
  drawMeters(ctx, state, t);
  drawToasts(ctx, state);
  drawFloaters(ctx, state);

  if (state.phase === 'title') drawTitle(ctx, state, t);
  if (state.phase === 'caught' && state.lastCatch) drawCatchCard(ctx, state, t);
  if (state.phase === 'end') drawEnd(ctx, state);
  if (state.overlay === 'shop') drawShop(ctx, state);
  if (state.overlay === 'log') drawLog(ctx, state);
  if (state.overlay === 'help') drawHelp(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(4,12,20,0.55)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'Paused', W / 2, H / 2 - 24, 52, INK, 'center');
    text(ctx, 'P / Esc to resume · R to restart the day · M mute', W / 2, H / 2 + 26, 19, '#bcd3e2', 'center', 400);
  }
}

function drawTopBar(ctx, state, t) {
  ctx.fillStyle = 'rgba(7,20,33,0.82)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = 'rgba(255,200,87,0.8)';
  ctx.fillRect(0, 56, W, 2);

  text(ctx, 'TIDELEDGER', 20, 29, 24, GOLD);
  // Day clock: a little sun travelling its arc, plus time left.
  const arcX = 238, arcY = 34;
  ctx.strokeStyle = 'rgba(188,211,226,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(arcX, arcY, 26, Math.PI, 0);
  ctx.stroke();
  const a = Math.PI + state.dayProgress * Math.PI;
  ctx.fillStyle = state.dayProgress > 0.9 ? '#ff9a5c' : '#ffe9a3';
  ctx.beginPath();
  ctx.arc(arcX + Math.cos(a) * 26, arcY + Math.sin(a) * 26, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, dayPhaseName(state.dayProgress) + '  ' + clockText(state), arcX + 40, 29, 18, INK);

  // Ledger quota progress.
  const qx = 452, qw = 250;
  text(ctx, 'Ledger ' + state.earned + ' / ' + QUOTA_COINS, qx, 17, 15, '#bcd3e2');
  rr(ctx, qx, 28, qw, 14, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const frac = Math.min(1, state.earned / QUOTA_COINS);
  if (frac > 0) {
    rr(ctx, qx, 28, Math.max(14, qw * frac), 14, 7);
    ctx.fillStyle = frac >= 1 ? '#7fd08c' : GOLD;
    ctx.fill();
  }

  text(ctx, '● ' + state.coins + ' coins', 730, 29, 19, GOLD);
  text(ctx, 'Fish ' + state.catches.length, 884, 29, 18, INK);
  if (state.combo >= 2) {
    const pulse = 1 + Math.sin(t * 8) * 0.06;
    ctx.save();
    ctx.translate(1032, 29);
    ctx.scale(pulse, pulse);
    text(ctx, 'Combo ×' + state.combo, 0, 0, 19, '#ff9a5c', 'center');
    ctx.restore();
  }

  button(state, ctx, 'shop', 1150, 10, 38, 36, 'B', { size: 16 });
  button(state, ctx, 'log', 1194, 10, 38, 36, 'L', { size: 16 });
  button(state, ctx, 'help', 1236, 10, 34, 36, '?', { size: 17 });
}

function drawSpotTabs(ctx, state) {
  let x = 16;
  SPOTS.forEach((spot, i) => {
    const locked = state.gear.boat < spot.unlockBoat;
    const label = spot.key + ' ' + spot.name + (locked ? ' 🔒' : '');
    const w = 30 + label.length * 8.4;
    button(state, ctx, 'spot' + i, x, 68, w, 34, label,
      { active: i === state.spotIdx, size: 15 });
    x += w + 8;
  });
  const weatherLabel = state.weather === 'rain' ? '☂ Rain · bites fast'
    : state.weather === 'breeze' ? '≋ Breeze · line wobble' : '☀ Clear';
  rr(ctx, W - 262, 68, 246, 34, 10);
  ctx.fillStyle = 'rgba(16,42,64,0.82)';
  ctx.fill();
  text(ctx, weatherLabel, W - 246, 86, 14, '#bcd3e2', 'left', 400);
  text(ctx, 'Score ' + state.score.toLocaleString('en-US'), W - 28, 86, 16, INK, 'right');
}

function drawZoneMarkers(ctx, state, t) {
  if (!['aim', 'charge'].includes(state.phase)) return;
  const zones = [[560, 'Shallows'], [845, 'Mid-water'], [1090, 'The Deep']];
  for (const [x, label] of zones) {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, WATER_Y + 16, 108, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, label, x, WATER_Y + 46, 15, 'rgba(240,248,255,0.75)', 'center', 400);
  }
  // The golden ring: land the cast inside it for a rarity blessing.
  const pulse = 1 + Math.sin(t * 4) * 0.07;
  ctx.save();
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = 16;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(state.ringX, WATER_Y + 12, 50 * pulse, 14 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  text(ctx, '✦ golden ring ✦', state.ringX, WATER_Y - 24, 14, GOLD, 'center');
}

function drawMeters(ctx, state, t) {
  // Context prompt along the bottom.
  const prompt = state.time < state.messageUntil ? state.message : defaultPrompt(state);
  if (prompt && !state.overlay && state.phase !== 'title' && state.phase !== 'end') {
    ctx.font = `600 19px ${FONT}`;
    const w = ctx.measureText(prompt).width + 44;
    rr(ctx, W / 2 - w / 2, H - 52, w, 38, 19);
    ctx.fillStyle = 'rgba(7,20,33,0.78)';
    ctx.fill();
    text(ctx, prompt, W / 2, H - 32, 19, INK, 'center', 600);
  }

  if (state.phase === 'charge') {
    const x = W / 2 - 270, y = H - 118, w = 540;
    text(ctx, 'CAST POWER — release to throw', W / 2, y - 20, 16, INK, 'center');
    rr(ctx, x, y, w, 24, 12);
    ctx.fillStyle = 'rgba(7,20,33,0.8)';
    ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fd08c');
    grad.addColorStop(0.62, '#ffc857');
    grad.addColorStop(1, '#e85d4a');
    rr(ctx, x + 3, y + 3, Math.max(10, (w - 6) * state.power), 18, 9);
    ctx.fillStyle = grad;
    ctx.fill();
    // Where this power lands, marked on the water.
    const landX = Math.min(1215, 425 + state.power * 745 * (0.82 + state.aimAngle * 0.36));
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(landX, WATER_Y + 10, 26, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, ZONE_NAMES[landX < 730 ? 0 : landX < 965 ? 1 : 2], landX, WATER_Y - 18, 15, '#ffffff', 'center');
  }

  if (state.phase === 'bite' && state.bobber) {
    const bounce = Math.abs(Math.sin(t * 14)) * 12;
    ctx.save();
    ctx.shadowColor = '#e85d4a';
    ctx.shadowBlur = 18;
    text(ctx, '!', state.bobber.x, WATER_Y - 74 - bounce, 74, '#ffdf5c', 'center');
    ctx.restore();
    text(ctx, 'PRESS!', state.bobber.x, WATER_Y - 118 - bounce, 22, '#ffffff', 'center');
  }

  if (state.phase === 'reel' && state.fish) drawTension(ctx, state, t);
}

function defaultPrompt(state) {
  switch (state.phase) {
    case 'aim': return 'Hold SPACE / mouse to charge · ← → aim · 1–4 spots · B shop · L log';
    case 'wait': return 'Wait for the ! — nibbles are liars.';
    case 'bite': return 'NOW!';
    case 'reel': return state.fish && state.fish.mood === 'rest'
      ? 'It is resting — REEL HARD!'
      : 'Hold to reel · release when it runs · never let tension hit the red';
    case 'caught': return 'Press SPACE to cast again';
    default: return '';
  }
}

function drawTension(ctx, state, t) {
  const f = state.fish;
  const x = W / 2 - 320, y = H - 128, w = 640;
  const snap = snapLine(state);
  text(ctx, f.sp.name + '  ·  ' + f.kg.toFixed(1) + ' kg', W / 2, y - 46, 21, INK, 'center');
  const moodText = f.mood === 'telegraph' ? '⚠ IT IS ABOUT TO RUN — EASE OFF!'
    : f.mood === 'surge' ? 'IT RUNS! Let the line breathe!'
    : f.mood === 'rest' ? 'It rests — reel, reel!'
    : 'Steady… read the fish.';
  text(ctx, moodText, W / 2, y - 20, 17,
    f.mood === 'telegraph' || f.mood === 'surge' ? '#ff9a5c' : '#a3f2c0', 'center');

  // Tension bar: slack grey, sweet green, danger amber, snap red.
  rr(ctx, x, y, w, 26, 13);
  ctx.fillStyle = 'rgba(7,20,33,0.85)';
  ctx.fill();
  const zones = [[0, 18, '#5c6b78'], [18, snap, '#4fae62'], [snap, 100, '#c0392b']];
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x + 4 + (w - 8) * from / 100, y + 4, (w - 8) * (to - from) / 100, 18);
    ctx.globalAlpha = 1;
  }
  const fillW = (w - 8) * Math.min(100, f.tension) / 100;
  rr(ctx, x + 4, y + 4, Math.max(8, fillW), 18, 9);
  ctx.fillStyle = f.tension > snap ? '#ff5c47' : f.tension < 18 ? '#9db2c0' : '#bff0c8';
  ctx.fill();
  // Snap threshold tick.
  const snapX = x + 4 + (w - 8) * snap / 100;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(snapX - 1.5, y - 4, 3, 34);
  text(ctx, 'SNAP', snapX, y + 42, 13, '#ff9a8a', 'center');
  text(ctx, 'SLACK', x + 34, y + 42, 13, '#9db2c0', 'center');
  text(ctx, 'LINE TENSION', x + w / 2, y + 42, 13, '#bcd3e2', 'center', 400);
  if (f.slack > 0.4) {
    text(ctx, '⚠ TOO SLACK — it will shake free!', W / 2, y + 66, 17, '#ffdf5c', 'center');
  }

  // Distance-to-dock bar on the right of the fish.
  const dx = W - 236, dy = 150;
  text(ctx, 'To the dock', dx + 90, dy - 16, 14, '#bcd3e2', 'center', 400);
  rr(ctx, dx, dy, 180, 13, 7);
  ctx.fillStyle = 'rgba(7,20,33,0.8)';
  ctx.fill();
  rr(ctx, dx + 2, dy + 2, Math.max(6, 176 * (1 - f.dist / 100)), 9, 5);
  ctx.fillStyle = '#5fb6e8';
  ctx.fill();
}

function drawToasts(ctx, state) {
  state.toasts.forEach((toast, i) => {
    const slide = Math.min(1, toast.age * 4);
    const fade = toast.age > toast.life - 0.6 ? (toast.life - toast.age) / 0.6 : 1;
    const y = 118 + i * 64 - (1 - slide) * 30;
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    panel(ctx, W / 2 - 230, y, 460, 56);
    text(ctx, toast.title, W / 2, y + 19, 19, GOLD, 'center');
    text(ctx, toast.sub, W / 2, y + 40, 15, '#bcd3e2', 'center', 400);
    ctx.restore();
  });
}

function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 6;
    text(ctx, f.text, f.x, f.y, 24, f.color, 'center');
    ctx.restore();
  }
}

function drawTitle(ctx, state, t) {
  const x = 330, y = 96, w = 620, h = 470;
  panel(ctx, x, y, w, h);
  text(ctx, 'TIDELEDGER', W / 2, y + 62, 64, GOLD, 'center');
  text(ctx, 'One day on the water. One ledger to fill.', W / 2, y + 108, 21, INK, 'center', 400);
  text(ctx, 'Earn ' + QUOTA_COINS + ' coins before dusk — cast into the golden ring,', W / 2, y + 146, 18, '#bcd3e2', 'center', 400);
  text(ctx, 'strike on the !, and out-read every fish that runs.', W / 2, y + 172, 18, '#bcd3e2', 'center', 400);

  const rows = [
    ['HOLD + RELEASE', 'charge and throw the cast'],
    ['PRESS on !', 'hook the bite (fast = perfect)'],
    ['HOLD / RELEASE', 'reel in the green, ease off on runs'],
    ['1–4 · B · L', 'spots · tackle shop · species log'],
    ['P pause · M mute', 'R restart the day'],
  ];
  rows.forEach(([key, what], i) => {
    const ry = y + 216 + i * 34;
    text(ctx, key, x + 250, ry, 17, GOLD, 'right');
    text(ctx, what, x + 272, ry, 17, INK, 'left', 400);
  });

  const bob = Math.sin(t * 3) * 3;
  button(state, ctx, 'start', W / 2 - 150, y + h - 78 + bob * 0.3, 300, 54,
    '▶  Start fishing', { active: true, size: 22 });
  if (state.best && state.best.score > 0) {
    text(ctx, 'Best day: ' + state.best.score.toLocaleString('en-US') + ' pts · ' + state.best.earned + ' coins',
      W / 2, y + h - 100, 15, '#8fa9bc', 'center', 400);
  }
}

function drawCatchCard(ctx, state, t) {
  const c = state.lastCatch;
  const sp = c.sp;
  const rar = RARITY[sp.rarity];
  const x = W / 2 - 300, y = 118, w = 600, h = 440;
  ctx.fillStyle = 'rgba(4,12,20,0.35)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h);
  text(ctx, c.isNew ? '✦ NEW SPECIES ✦' : 'CAUGHT!', W / 2, y + 38, 20, GOLD, 'center');

  // The fish, big and proud, over a little water disc.
  const disc = ctx.createRadialGradient(W / 2, y + 168, 10, W / 2, y + 168, 210);
  disc.addColorStop(0, 'rgba(95,182,232,0.35)');
  disc.addColorStop(1, 'rgba(95,182,232,0)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.ellipse(W / 2, y + 176, 250, 104, 0, 0, Math.PI * 2);
  ctx.fill();
  drawFish(ctx, sp, W / 2, y + 158 + Math.sin(t * 2.4) * 5,
    238 * Math.min(1, sp.len), 1, t * 5, 1);

  text(ctx, sp.name, W / 2, y + 258, 40, INK, 'center');
  text(ctx, '★'.repeat(rar.stars) + '☆'.repeat(5 - rar.stars) + '  ' + rar.name,
    W / 2, y + 292, 19, rar.color, 'center');
  text(ctx, c.kg.toFixed(2) + ' kg', W / 2 - 130, y + 328, 22, INK, 'center');
  text(ctx, '+ ' + c.value + ' coins', W / 2 + 130, y + 328, 24, GOLD, 'center');
  const notes = [];
  if (c.perfectHook) notes.push('perfect hook +25%');
  if (c.combo >= 2) notes.push('combo ×' + c.combo);
  text(ctx, notes.join('  ·  ') || sp.blurb, W / 2, y + 358, 16, '#bcd3e2', 'center', 400);
  if (notes.length) text(ctx, sp.blurb, W / 2, y + 382, 15, '#8fa9bc', 'center', 400);
  button(state, ctx, 'continue', W / 2 - 150, y + h - 52, 300, 40,
    'Cast again (Space)', { active: true, size: 17 });
}

function drawShop(ctx, state) {
  const x = W / 2 - 430, y = 92, w = 860, h = 536;
  ctx.fillStyle = 'rgba(4,12,20,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h);
  text(ctx, '⚓ Harbour Tackle Shop', x + 36, y + 42, 32, GOLD);
  text(ctx, '● ' + state.coins + ' coins', x + w - 36, y + 42, 24, GOLD, 'right');
  text(ctx, 'Gear changes the cast: stronger line, faster reel, richer water.', x + 36, y + 74, 16, '#bcd3e2', 'left', 400);

  GEAR.forEach((item, i) => {
    const ry = y + 104 + i * 80;
    const level = state.gear[item.id];
    const maxed = level >= item.costs.length;
    rr(ctx, x + 28, ry, w - 56, 68, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill();
    text(ctx, item.icon, x + 66, ry + 34, 30, GOLD, 'center');
    text(ctx, item.name + ' — ' + item.levels[level], x + 104, ry + 22, 20, INK);
    text(ctx, item.effect, x + 104, ry + 47, 15, '#9db8ca', 'left', 400);
    // Level pips.
    for (let p = 0; p < item.costs.length; p++) {
      ctx.fillStyle = p < level ? GOLD : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(x + w - 268 + p * 22, ry + 34, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (maxed) {
      button(state, ctx, 'buy:' + item.id, x + w - 190, ry + 13, 138, 42, 'MAX', { disabled: true, size: 17 });
    } else {
      const cost = item.costs[level];
      button(state, ctx, 'buy:' + item.id, x + w - 190, ry + 13, 138, 42,
        item.levels[level + 1].split(' ')[0] + ' · ' + cost,
        { disabled: state.coins < cost, active: state.coins >= cost, size: 16 });
    }
  });
  button(state, ctx, 'close', W / 2 - 110, y + h - 58, 220, 42, 'Back to the water (B)', { size: 16 });
}

function drawLog(ctx, state) {
  const x = W / 2 - 470, y = 78, w = 940, h = 564;
  ctx.fillStyle = 'rgba(4,12,20,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h);
  text(ctx, '📖 The Tideledger — species log', x + 36, y + 40, 30, GOLD);
  text(ctx, speciesSeen(state) + ' / ' + SPECIES.length + ' species · ' + state.catches.length
    + ' fish · ' + state.earned + ' coins earned · biggest ' + state.stats.biggest.toFixed(1) + ' kg',
    x + 36, y + 72, 16, '#bcd3e2', 'left', 400);

  const cols = 4, cellW = (w - 72) / cols, cellH = 104;
  SPECIES.forEach((sp, i) => {
    const cx = x + 36 + (i % cols) * cellW;
    const cy = y + 92 + Math.floor(i / cols) * cellH;
    const entry = state.log[sp.id];
    rr(ctx, cx + 4, cy + 4, cellW - 8, cellH - 8, 12);
    ctx.fillStyle = entry ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)';
    ctx.fill();
    if (entry) {
      drawFish(ctx, sp, cx + cellW / 2, cy + 36, 96 * Math.min(1.1, sp.len), 1, 1.2, 1);
      text(ctx, sp.name, cx + cellW / 2, cy + 68, 15, INK, 'center');
      text(ctx, '★'.repeat(RARITY[sp.rarity].stars) + '  ×' + entry.count
        + '  best ' + entry.best.toFixed(1) + ' kg',
        cx + cellW / 2, cy + 88, 13, RARITY[sp.rarity].color, 'center', 400);
    } else {
      ctx.save();
      ctx.globalAlpha = 0.16;
      drawFish(ctx, sp, cx + cellW / 2, cy + 36, 96 * Math.min(1.1, sp.len), 1, 0, 1);
      ctx.restore();
      text(ctx, '? ? ?', cx + cellW / 2, cy + 68, 15, '#7d94a8', 'center');
      text(ctx, 'not yet caught', cx + cellW / 2, cy + 88, 13, '#5c7285', 'center', 400);
    }
  });
  button(state, ctx, 'close', W / 2 - 110, y + h - 52, 220, 40, 'Close (L)', { size: 16 });
}

function drawHelp(ctx, state) {
  const x = W / 2 - 400, y = 96, w = 800, h = 520;
  ctx.fillStyle = 'rgba(4,12,20,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h);
  text(ctx, 'How to fish the Tideledger', x + 40, y + 44, 30, GOLD);
  const lines = [
    ['1 · Cast', 'Hold SPACE / mouse / touch to charge, release to throw.'],
    ['', 'Land in the drifting golden ring: rarer fish, +20% value.'],
    ['2 · Bite', 'Nibbles ripple the bobber — liars. Strike only on the !'],
    ['', 'A strike inside 0.3 s is a perfect hook (+25%).'],
    ['3 · Reel', 'Hold to reel. Tension in the green lands fish fastest.'],
    ['', 'Fish telegraph runs (⚠) — release, let it run, then reel'],
    ['', 'while it rests. Red tension snaps; slack shakes the hook.'],
    ['Spots', '1 Reed Shallows · 2 Harbour Pier · 3 Kelp Deep (boat)'],
    ['', '4 Moonlit Cove (lantern boat). Deeper water, richer fish.'],
    ['Shop (B)', 'Rod, reel, bait, boat, cooler — gear changes every cast.'],
    ['Goal', 'Earn ' + QUOTA_COINS + ' coins before dusk. Combos pay extra.'],
  ];
  lines.forEach(([key, what], i) => {
    const ry = y + 96 + i * 34;
    if (key) text(ctx, key, x + 190, ry, 17, GOLD, 'right');
    text(ctx, what, x + 212, ry, 17, INK, 'left', 400);
  });
  button(state, ctx, 'close', W / 2 - 110, y + h - 58, 220, 42, 'Close (?)', { size: 16 });
}

function drawEnd(ctx, state) {
  const won = state.earned >= QUOTA_COINS;
  const x = W / 2 - 360, y = 104, w = 720, h = 500;
  ctx.fillStyle = 'rgba(4,12,20,0.4)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h);
  text(ctx, won ? '🌅 The ledger is full!' : '🌆 Dusk, and the ledger waits…',
    W / 2, y + 56, 38, won ? GOLD : INK, 'center');
  text(ctx, won
    ? 'Quota met with ' + (state.earned - QUOTA_COINS) + ' coins to spare. The harbour approves.'
    : 'You earned ' + state.earned + ' of ' + QUOTA_COINS + ' coins. The fish keep their secrets — this time.',
    W / 2, y + 98, 18, '#bcd3e2', 'center', 400);

  const stats = [
    ['Coins earned', state.earned],
    ['Fish landed', state.catches.length],
    ['Species logged', speciesSeen(state) + ' / ' + SPECIES.length],
    ['Best combo', '×' + state.bestCombo],
    ['Biggest fish', state.stats.biggest.toFixed(1) + ' kg'],
    ['Perfect hooks', state.stats.perfectHooks],
    ['Lines snapped', state.stats.snapped],
    ['Score', state.score.toLocaleString('en-US')],
  ];
  stats.forEach(([label, value], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const sx = x + 90 + col * 330, sy = y + 152 + row * 52;
    text(ctx, label, sx, sy, 17, '#9db8ca', 'left', 400);
    text(ctx, String(value), sx + 240, sy, 21, INK, 'right');
  });
  if (state.best && state.best.score > 0) {
    text(ctx, 'Best day so far: ' + state.best.score.toLocaleString('en-US') + ' pts',
      W / 2, y + h - 104, 16, '#8fa9bc', 'center', 400);
  }
  button(state, ctx, 'start', W / 2 - 160, y + h - 76, 320, 54,
    '↻  Fish another day', { active: true, size: 21 });
}
