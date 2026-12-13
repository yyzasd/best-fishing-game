// main.js — boot, the frame loop, input, and drawing the actors (angler,
// rod, line, bobber, hooked fish) between the scene and the UI.
// Keyboard, mouse and touch all drive the same press/release actions,
// so the game plays identically however you hold it.

import { createGame, updateGame, pressAction, releaseAction, chooseSpot, buyGear, startDay, stageShot } from './game.js';
import { drawScene, W, H, WATER_Y, DOCK_X } from './scene.js';
import { drawAngler, drawFish } from './fish-art.js';
import { drawUI } from './ui.js';
import { unlockAudio, setMuted, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const state = createGame();
state.mouse = { x: -100, y: -100 };
state.buttons = [];
state.best = loadBest();
let bestSavedForDay = false;

function loadBest() {
  try {
    const raw = localStorage.getItem('tideledger-best');
    if (raw) return JSON.parse(raw);
  } catch { /* storage unavailable: play without a record */ }
  return { score: 0, earned: 0 };
}

function saveBestIfNeeded() {
  if (state.phase !== 'end' || bestSavedForDay) return;
  bestSavedForDay = true;
  if (state.score > (state.best.score || 0)) {
    state.best = { score: state.score, earned: state.earned };
    try { localStorage.setItem('tideledger-best', JSON.stringify(state.best)); } catch { /* ignore */ }
  }
}

// ?shot=cover|catch|shop|title stages a deterministic pose for the
// entry screenshots; normal play never passes it.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(state, shot);

// ---- canvas sizing: fixed 1280x720 stage, letterboxed ------------------
let view = { scale: 1, ox: 0, oy: 0 };
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  view = {
    scale,
    ox: (canvas.width - W * scale) / 2,
    oy: (canvas.height - H * scale) / 2,
  };
}
window.addEventListener('resize', resize);
resize();

function toStage(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - view.ox) / view.scale, y: (py - view.oy) / view.scale };
}

// ---- drawing the actors --------------------------------------------------
function drawActors(t) {
  const inBoat = state.gear.boat > 0;
  const anglerX = inBoat ? DOCK_X + 6 : DOCK_X;
  const anglerY = inBoat ? WATER_Y + 4 : WATER_Y - 4;
  const swing = state.phase === 'charge' ? state.castSwing
    : state.phase === 'fly' ? state.castSwing
    : Math.sin(t * 1.2) * 0.04;
  const tip = drawAngler(ctx, anglerX, anglerY, t, state.rodBend, swing, inBoat);

  // Where the line ends: bobber, hooked fish, or dangling at rest.
  let end = null;
  if (state.phase === 'reel' && state.fish) {
    const f = state.fish;
    const size = 74 * f.sp.len * (0.75 + Math.min(0.9, f.kg / 9));
    drawFish(ctx, f.sp, f.x, f.y, size, 1, t * (f.mood === 'surge' ? 13 : 8) + f.thrash, 1);
    end = { x: f.x + size * 0.48, y: f.y - 4 };
  } else if (state.bobber && ['fly', 'wait', 'bite'].includes(state.phase)) {
    const b = state.bobber;
    const dip = state.phase === 'bite' ? 9 : Math.sin(t * 3.2) * 2.4;
    end = { x: b.x, y: b.y + dip };
    if (state.phase !== 'fly') drawBobber(end.x, end.y, t);
    else drawBobber(b.x, b.y, t);
  } else if (['aim', 'charge', 'title'].includes(state.phase)) {
    end = { x: tip.x + 14, y: tip.y + 64 + Math.sin(t * 2) * 4 };
    drawBobber(end.x, end.y, t);
  }

  if (end) {
    const tension = state.phase === 'reel' && state.fish ? state.fish.tension : 20;
    ctx.strokeStyle = tension > 82 ? 'rgba(255,120,100,0.95)' : 'rgba(240,248,255,0.85)';
    ctx.lineWidth = tension > 60 ? 2.2 : 1.5;
    const sag = Math.max(0, 46 - tension * 0.55);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
    ctx.stroke();
  }

  // Dotted cast preview while charging.
  if (state.phase === 'charge') {
    const landX = Math.min(1215, 425 + state.power * 745 * (0.82 + state.aimAngle * 0.36));
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 1; i < 16; i++) {
      const f = i / 16;
      const x = tip.x + (landX - tip.x) * f;
      const y = tip.y + (WATER_Y + 6 - tip.y) * f - Math.sin(f * Math.PI) * (120 + state.aimAngle * 130);
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBobber(x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 3.2) * 0.18);
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.arc(0, 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.arc(0, 0, 8, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#33414f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, -17);
  ctx.stroke();
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(0, -19, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- frame loop ------------------------------------------------------------
let last = performance.now();
let lastStatus = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateGame(state, dt);
  saveBestIfNeeded();
  if (state.phase === 'aim') bestSavedForDay = false;

  const t = state.shotMode ? 40 : state.time;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0a1622';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  drawScene(ctx, state, t);
  drawActors(t);
  drawUI(ctx, state, t);
  ctx.restore();

  const status = state.phase + ' ' + state.catches.length + ' fish ' + state.coins + ' coins';
  if (status !== lastStatus) {
    lastStatus = status;
    statusEl.textContent = 'Tideledger: ' + status;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- input -----------------------------------------------------------------
function toggleOverlay(name) {
  if (['reel', 'bite', 'fly', 'title', 'end'].includes(state.phase)) return;
  state.overlay = state.overlay === name ? null : name;
  sfx.ui();
}

function dispatchButton(id) {
  unlockAudio();
  if (id.startsWith('spot')) chooseSpot(state, Number(id.slice(4)));
  else if (id.startsWith('buy:')) buyGear(state, id.slice(4));
  else if (id === 'shop') toggleOverlay('shop');
  else if (id === 'log') toggleOverlay('log');
  else if (id === 'help') toggleOverlay('help');
  else if (id === 'close') { state.overlay = null; sfx.ui(); }
  else if (id === 'start') { startDay(state); bestSavedForDay = false; }
  else if (id === 'continue') pressAction(state);
}

canvas.addEventListener('pointermove', (event) => {
  state.mouse = toStage(event);
  // Mouse height steers the cast arc while aiming.
  if (state.phase === 'aim' || state.phase === 'charge') {
    state.aimAngle = Math.max(0.25, Math.min(1, 1.15 - state.mouse.y / H));
  }
});

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  unlockAudio();
  state.mouse = toStage(event);
  const hit = [...state.buttons].reverse().find((b) =>
    state.mouse.x >= b.x && state.mouse.x <= b.x + b.w
    && state.mouse.y >= b.y && state.mouse.y <= b.y + b.h);
  if (hit) { dispatchButton(hit.id); return; }
  if (state.overlay) return;
  pressAction(state);
});

window.addEventListener('pointerup', () => releaseAction(state));
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  unlockAudio();
  if (key === ' ' || key === 'enter') {
    if (state.overlay) { state.overlay = null; return; }
    pressAction(state);
  } else if (key === 'arrowleft') state.aimAngle = Math.max(0.25, state.aimAngle - 0.09);
  else if (key === 'arrowright') state.aimAngle = Math.min(1, state.aimAngle + 0.09);
  else if (['1', '2', '3', '4'].includes(key)) chooseSpot(state, Number(key) - 1);
  else if (key === 'b') toggleOverlay('shop');
  else if (key === 'l') toggleOverlay('log');
  else if (key === 'h' || key === '?') toggleOverlay('help');
  else if (key === 'm') { setMuted(!isMuted()); }
  else if (key === 'p') state.paused = !state.paused;
  else if (key === 'escape') {
    if (state.overlay) state.overlay = null;
    else state.paused = !state.paused;
  } else if (key === 'r' && state.phase !== 'title') {
    startDay(state);
    bestSavedForDay = false;
  }
});

window.addEventListener('keyup', (event) => {
  if (event.key === ' ') releaseAction(state);
});
