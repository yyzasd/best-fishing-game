// game.js — the rules of Tideledger. One day, dawn to dusk: fill the
// harbour ledger's quota before the light goes. The loop is cast (hold
// and release against a moving golden ring), wait (read nibbles from
// the real bite), hook (react inside the window), then reel — a tug of
// war where the fish telegraphs its runs and the line has a breaking
// point. Coins buy tackle; tackle opens deeper, richer water.

import { SPECIES, SPOTS, GEAR, DAY_SECONDS, QUOTA_COINS, ZONE_NAMES } from './species.js';
import { WATER_Y, DOCK_X, splash, sparkleBurst, coinBurst } from './scene.js';
import { sfx } from './audio.js';

export { ZONE_NAMES, QUOTA_COINS };

const FIGHTS = {
  calm:  { calm: [1.6, 2.6], surge: [0.6, 1.0], pull: 1.7, rest: [1.4, 2.2] },
  dart:  { calm: [1.0, 1.8], surge: [0.5, 0.9], pull: 2.3, rest: [0.9, 1.5] },
  heavy: { calm: [1.4, 2.2], surge: [0.9, 1.5], pull: 2.5, rest: [1.0, 1.6] },
  sly:   { calm: [1.8, 3.0], surge: [0.7, 1.1], pull: 2.9, rest: [0.7, 1.2] },
  royal: { calm: [0.9, 1.5], surge: [1.2, 1.9], pull: 2.7, rest: [0.6, 1.0] },
};

export function createGame() {
  const state = {
    phase: 'title',          // title|aim|charge|fly|wait|bite|reel|caught|end
    overlay: null,           // null|shop|log|help
    paused: false,
    spotIdx: 0,
    spot: SPOTS[0],
    dayProgress: 0.04,
    timeLeft: DAY_SECONDS,
    coins: 0,
    earned: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    gear: { rod: 0, reel: 0, bait: 0, boat: 0, cooler: 0 },
    log: {},                 // species id -> { count, best }
    catches: [],
    weather: 'clear',
    weatherTimer: 46,
    school: [],
    particles: [],
    ripples: [],
    toasts: [],
    floaters: [],
    achievements: new Set(),
    stats: { casts: 0, hooked: 0, snapped: 0, escaped: 0, missed: 0, perfectHooks: 0, perfectCasts: 0, biggest: 0 },
    aimAngle: 0.72,
    power: 0,
    powerDir: 1,
    holding: false,
    ringX: 900,
    ringPhase: Math.random() * 9,
    bobber: null,
    castZone: 0,
    perfectCast: false,
    biteTimer: 0,
    nibbleTimer: 0,
    biteWindow: 0,
    biteAge: 0,
    fish: null,
    lastCatch: null,
    message: '',
    messageUntil: 0,
    castSwing: 0,
    rodBend: 0,
    reelTickTimer: 0,
    strainTimer: 0,
    time: 0,
    shotMode: false,
    rng: Math.random,
  };
  seedSchool(state);
  return state;
}

export function startDay(state) {
  const keepBest = state.best;
  Object.assign(state, createGame());
  state.best = keepBest;
  state.phase = 'aim';
  say(state, 'Dawn. The ledger wants ' + QUOTA_COINS + ' coins by dusk. Hold to charge your cast.', 4.5);
}

function say(state, text, seconds = 2.6) {
  state.message = text;
  state.messageUntil = state.time + seconds;
}

function toast(state, title, sub) {
  state.toasts.push({ title, sub, age: 0, life: 3.6 });
  sfx.achieve();
}

function floater(state, x, y, text, color = '#ffd678') {
  state.floaters.push({ x, y, text, color, age: 0, life: 1.7 });
}

function unlock(state, id, title, sub) {
  if (state.achievements.has(id)) return;
  state.achievements.add(id);
  toast(state, '★ ' + title, sub);
}

// ---- derived tackle numbers -------------------------------------------
export const snapLine = (s) => 80 + s.gear.rod * 6;              // tension ceiling
export const reelSpeed = (s) => 13 + s.gear.reel * 3.4;          // distance / second
export const baitFactor = (s) => 1 + s.gear.bait * 0.28;         // bite speed
export const baitRich = (s) => 1 + s.gear.bait * 0.25;           // rarity odds
export const coolerMult = (s) => 1 + s.gear.cooler * 0.12;       // sale price
export const speciesSeen = (s) => Object.keys(s.log).length;

export function zoneOfX(x) { return x < 730 ? 0 : x < 965 ? 1 : 2; }

// ---- ambient life ------------------------------------------------------
function seedSchool(state) {
  state.school = [];
  const pool = SPECIES.filter((sp) => sp.spots.includes(state.spotIdx));
  for (let i = 0; i < 10; i++) {
    const sp = pool[Math.floor(state.rng() * pool.length)] || SPECIES[0];
    state.school.push({
      sp,
      x: 380 + state.rng() * 860,
      y: WATER_Y + 52 + state.rng() * 185,
      size: 26 + state.rng() * 40 * sp.len,
      dir: state.rng() < 0.5 ? 1 : -1,
      speed: 14 + state.rng() * 30,
      phase: state.rng() * 9,
    });
  }
}

function updateSchool(state, dt) {
  for (const f of state.school) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1300) { f.x = 1300; f.dir = -1; }
    if (f.x < 350) { f.x = 350; f.dir = 1; }
  }
}

// ---- choosing where and what ------------------------------------------
export function chooseSpot(state, idx) {
  const spot = SPOTS[idx];
  if (!spot || idx === state.spotIdx) return;
  if (state.gear.boat < spot.unlockBoat) {
    sfx.denied();
    say(state, spot.name + ' needs ' + (spot.unlockBoat === 1 ? 'a rowboat' : 'the lantern boat') + ' — see the shop (B).', 3);
    return;
  }
  if (!['aim', 'title'].includes(state.phase)) {
    say(state, 'Finish this cast first, then move spots.', 2);
    return;
  }
  state.spotIdx = idx;
  state.spot = spot;
  seedSchool(state);
  sfx.ui();
  say(state, spot.name + ' — ' + spot.note, 3.2);
}

export function buyGear(state, gearId) {
  const item = GEAR.find((g) => g.id === gearId);
  if (!item) return false;
  const level = state.gear[gearId];
  if (level >= item.costs.length) { sfx.denied(); return false; }
  const cost = item.costs[level];
  if (state.coins < cost) {
    sfx.denied();
    say(state, 'Not enough coins for ' + item.levels[level + 1] + ' (' + cost + ').', 2.4);
    return false;
  }
  state.coins -= cost;
  state.gear[gearId] = level + 1;
  sfx.buy();
  coinBurst(state, 640, 300, 10);
  say(state, 'Bought: ' + item.levels[level + 1] + '. ' + item.effect, 3.4);
  if (gearId === 'boat') {
    const opened = SPOTS.find((s) => s.unlockBoat === state.gear.boat);
    if (opened) toast(state, '⛵ New water open', opened.name + ' — press ' + opened.key + ' when ready.');
  }
  return true;
}

// Which fish takes the bait: spot and zone filter the pool, rarity is
// weighted against the spot's richness, bait and a perfect cast.
function pickFish(state) {
  const rich = state.spot.rich * baitRich(state) * (state.perfectCast ? 1.5 : 1)
    * (state.weather === 'rain' ? 1.2 : 1);
  const pool = SPECIES.filter((sp) =>
    sp.spots.includes(state.spotIdx) && sp.zones.includes(state.castZone));
  const fallback = SPECIES.filter((sp) => sp.spots.includes(state.spotIdx));
  const list = pool.length ? pool : fallback;
  let total = 0;
  const weights = list.map((sp) => {
    const w = Math.pow(0.24, sp.rarity) * Math.pow(rich, sp.rarity * 0.5);
    total += w;
    return w;
  });
  let roll = state.rng() * total;
  let chosen = list[0];
  for (let i = 0; i < list.length; i++) {
    roll -= weights[i];
    if (roll <= 0) { chosen = list[i]; break; }
  }
  const kg = chosen.kg[0] + Math.pow(state.rng(), 1.6) * (chosen.kg[1] - chosen.kg[0]);
  return { sp: chosen, kg };
}

// ---- the cast ----------------------------------------------------------
export function pressAction(state) {
  if (state.paused || state.overlay) return;
  state.holding = true;
  if (state.phase === 'title' || state.phase === 'end') { startDay(state); return; }
  if (state.phase === 'aim') {
    state.phase = 'charge';
    state.power = 0;
    state.powerDir = 1;
  } else if (state.phase === 'wait') {
    // Struck too soon: the fish was only nibbling.
    state.stats.missed++;
    state.combo = 0;
    sfx.escape();
    splash(state, state.bobber.x, WATER_Y + 4, 0.8);
    say(state, 'Too soon — that was only a nibble. Wait for the !', 2.6);
    resetToAim(state);
  } else if (state.phase === 'bite') {
    hookFish(state);
  } else if (state.phase === 'caught') {
    dismissCatch(state);
  }
}

export function releaseAction(state) {
  state.holding = false;
  if (state.phase === 'charge') throwCast(state);
}

function throwCast(state) {
  const reach = 0.82 + state.aimAngle * 0.36;
  const targetX = 425 + state.power * 745 * reach;
  state.phase = 'fly';
  state.stats.casts++;
  state.castSwing = -1;
  state.bobber = {
    x: DOCK_X + 150, y: WATER_Y - 190,
    fromX: DOCK_X + 150, fromY: WATER_Y - 190,
    toX: Math.min(1215, targetX), toY: WATER_Y + 6,
    age: 0, dur: 0.62 + state.power * 0.35,
  };
  state.perfectCast = Math.abs(state.bobber.toX - state.ringX) < 48;
  sfx.cast();
}

function landCast(state) {
  state.bobber.x = state.bobber.toX;
  state.bobber.y = WATER_Y + 6;
  state.castZone = zoneOfX(state.bobber.x);
  state.phase = 'wait';
  const weatherBite = state.weather === 'rain' ? 1.35 : state.weather === 'breeze' ? 1.12 : 1;
  const base = 2.4 + state.rng() * 3.6;
  state.biteTimer = base / (state.spot.bite * baitFactor(state) * weatherBite)
    * (state.castZone === 2 ? 1.25 : 1);
  state.nibbleTimer = 0.9 + state.rng() * 1.4;
  splash(state, state.bobber.x, WATER_Y + 4, 0.7);
  sfx.plop();
  if (state.perfectCast) {
    state.stats.perfectCasts++;
    sparkleBurst(state, state.bobber.x, WATER_Y - 8, 16);
    floater(state, state.bobber.x, WATER_Y - 56, 'PERFECT CAST!', '#ffe9a3');
    say(state, 'Right in the golden ring — something rare is curious…', 2.6);
  } else {
    say(state, 'Cast into ' + ZONE_NAMES[state.castZone].toLowerCase() + '. Watch the bobber…', 2.2);
  }
}

function resetToAim(state) {
  state.phase = 'aim';
  state.bobber = null;
  state.fish = null;
  state.power = 0;
  state.ringPhase = state.rng() * 9;
}

function hookFish(state) {
  const { sp, kg } = pickFish(state);
  const perfect = state.biteAge < 0.3;
  state.stats.hooked++;
  if (perfect) {
    state.stats.perfectHooks++;
    floater(state, state.bobber.x, WATER_Y - 90, 'PERFECT HOOK!', '#a3f2c0');
    if (state.stats.perfectHooks >= 3) unlock(state, 'hooks', 'Quick Hands', 'Three perfect hooks in one day.');
  }
  state.fish = {
    sp, kg,
    dist: 100,
    tension: 34,
    slack: 0,
    mood: 'calm',
    moodTimer: 1 + state.rng(),
    perfectHook: perfect,
    x: state.bobber.x,
    y: WATER_Y + 16,
    thrash: state.rng() * 9,
  };
  state.phase = 'reel';
  sfx.hook();
  sfx.splash(sp.rarity >= 2);
  splash(state, state.bobber.x, WATER_Y + 4, 1.1 + sp.rarity * 0.25);
  say(state, 'Hooked! Hold to reel — but ease off when it runs.', 2.8);
}

function landFish(state) {
  const f = state.fish;
  const sp = f.sp;
  const sizeFactor = 0.65 + 0.7 * ((f.kg - sp.kg[0]) / Math.max(0.01, sp.kg[1] - sp.kg[0]));
  state.combo++;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  const comboMult = 1 + Math.min(10, state.combo - 1) * (0.05 + state.gear.cooler * 0.015);
  // Harbour market price: the catalogue value scaled to a day's wage.
  let value = sp.value * 1.2 * sizeFactor * coolerMult(state) * comboMult;
  if (f.perfectHook) value *= 1.25;
  if (state.perfectCast) value *= 1.2;
  value = Math.max(1, Math.round(value));

  const entry = state.log[sp.id];
  const isNew = !entry;
  if (entry) { entry.count++; entry.best = Math.max(entry.best, f.kg); }
  else state.log[sp.id] = { count: 1, best: f.kg };

  state.coins += value;
  state.earned += value;
  state.score += value * 10 + sp.rarity * 150 + state.combo * 25;
  state.stats.biggest = Math.max(state.stats.biggest, f.kg);
  state.catches.push({ sp, kg: f.kg, value });
  state.lastCatch = { sp, kg: f.kg, value, isNew, combo: state.combo, perfectHook: f.perfectHook };
  state.phase = 'caught';
  state.rodBend = 0.15;

  sfx.catchJingle(sp.rarity);
  sfx.coin();
  splash(state, 430, WATER_Y + 4, 1.4);
  coinBurst(state, 430, WATER_Y - 70, 6 + sp.rarity * 3);
  if (sp.rarity >= 2) sparkleBurst(state, 640, 330, 22);

  unlock(state, 'first', 'First Catch', 'The ledger has its first line.');
  if (state.combo >= 5) unlock(state, 'combo5', 'On a Roll', 'Five catches without losing one.');
  if (sp.rarity >= 3) unlock(state, 'epic', 'A Story for the Harbour', 'Landed an epic fish.');
  if (sp.rarity >= 4) unlock(state, 'legend', 'Written in Gold', 'A legendary catch.');
  if (speciesSeen(state) >= 8) unlock(state, 'naturalist', 'Harbour Naturalist', 'Eight species in the log.');
  if (state.earned >= QUOTA_COINS) unlock(state, 'quota', 'Quota Met', 'The ledger is satisfied. Keep going?');
  if (f.kg >= 10) unlock(state, 'heavy', 'Both Hands', 'A fish over ten kilos.');
}

function loseFish(state, kind) {
  const f = state.fish;
  state.combo = 0;
  if (kind === 'snap') {
    state.stats.snapped++;
    sfx.snap();
    say(state, 'The line snapped! ' + (f ? f.sp.name : 'It') + ' keeps the hook as a souvenir.', 3);
  } else {
    state.stats.escaped++;
    sfx.escape();
    say(state, 'Too much slack — it shook the hook and is gone.', 3);
  }
  if (f) splash(state, f.x, WATER_Y + 4, 1.2);
  resetToAim(state);
}

export function dismissCatch(state) {
  if (state.phase !== 'caught') return;
  state.lastCatch = null;
  resetToAim(state);
  if (state.timeLeft <= 0) endDay(state);
}

// ---- the fight ---------------------------------------------------------
function updateReel(state, dt) {
  const f = state.fish;
  const fight = FIGHTS[f.sp.fight];
  f.moodTimer -= dt;
  if (f.moodTimer <= 0) {
    if (f.mood === 'calm') { f.mood = 'telegraph'; f.moodTimer = 0.55; }
    else if (f.mood === 'telegraph') {
      f.mood = 'surge';
      f.moodTimer = fight.surge[0] + state.rng() * (fight.surge[1] - fight.surge[0]);
      splash(state, f.x, WATER_Y + 4, 0.9);
      sfx.splash(false);
    } else if (f.mood === 'surge') {
      f.mood = 'rest';
      f.moodTimer = fight.rest[0] + state.rng() * (fight.rest[1] - fight.rest[0]);
    } else {
      f.mood = 'calm';
      f.moodTimer = fight.calm[0] + state.rng() * (fight.calm[1] - fight.calm[0]);
    }
  }

  const pullBase = 15 * f.sp.strength;
  const pull = f.mood === 'surge' ? pullBase * fight.pull
    : f.mood === 'rest' ? pullBase * 0.3
    : f.mood === 'telegraph' ? pullBase * 0.7
    : pullBase;
  const wobble = state.weather === 'breeze' ? Math.sin(state.time * 7) * 4 : 0;

  if (state.holding) {
    f.tension += (30 + pull) * dt + wobble * dt;
    const inSweet = f.tension > 30 && f.tension < snapLine(state);
    const tired = 1 + (100 - f.dist) / 220;   // fish weakens near the dock
    f.dist -= reelSpeed(state) * (inSweet ? 1 : 0.5) * tired * dt
      * (f.mood === 'surge' ? 0.35 : 1);
    f.slack = Math.max(0, f.slack - dt * 2);
    state.reelTickTimer -= dt;
    if (state.reelTickTimer <= 0) { sfx.reelTick(); state.reelTickTimer = 0.09; }
  } else {
    f.tension -= 58 * dt;
    if (f.mood === 'surge') f.dist += 7 * f.sp.strength * dt;
    if (f.tension < 14) {
      f.slack += dt;
      if (f.slack > 2.1) { loseFish(state, 'escape'); return; }
    } else {
      f.slack = Math.max(0, f.slack - dt);
    }
  }
  f.tension = Math.max(0, Math.min(104, f.tension));
  f.dist = Math.min(112, f.dist);

  if (f.tension > snapLine(state)) {
    state.strainTimer -= dt;
    if (state.strainTimer <= 0) { sfx.strain(); state.strainTimer = 0.3; }
  }
  if (f.tension >= 100) { loseFish(state, 'snap'); return; }
  if (f.dist <= 0) { landFish(state); return; }

  // Where the fish is on screen: slides toward the dock as dist falls,
  // thrashing at the surface when close or surging.
  const startX = state.bobber ? state.bobber.x : 900;
  f.x = 452 + (startX - 452) * (f.dist / 100);
  const surface = f.mood === 'surge' || f.dist < 34;
  f.y = WATER_Y + (surface ? 12 + Math.sin(state.time * 11 + f.thrash) * 7 : 44 + Math.sin(state.time * 3 + f.thrash) * 10);
  if (surface && state.rng() < dt * 7) splash(state, f.x, WATER_Y + 4, 0.55);
  state.rodBend = 0.25 + (f.tension / 100) * 0.75;
}

// ---- per-frame update ----------------------------------------------------
export function updateGame(state, dt) {
  if (state.paused) return;
  state.time += dt;

  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'coin' ? 520 : 620) * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const r of state.ripples) r.age += dt;
  state.ripples = state.ripples.filter((r) => r.age < r.life);
  for (const t of state.toasts) t.age += dt;
  state.toasts = state.toasts.filter((t) => t.age < t.life);
  for (const f of state.floaters) { f.age += dt; f.y -= 34 * dt; }
  state.floaters = state.floaters.filter((f) => f.age < f.life);
  updateSchool(state, dt);

  if (state.shotMode) return;   // staged screenshots hold their pose

  // The day runs while you fish (not on the title / end screens).
  if (!['title', 'end'].includes(state.phase) && !state.overlay) {
    state.timeLeft -= dt;
    state.dayProgress = Math.min(1, 1 - state.timeLeft / DAY_SECONDS);
    if (state.timeLeft <= 0 && ['aim', 'charge'].includes(state.phase)) endDay(state);
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      state.weatherTimer = 38 + state.rng() * 26;
      const roll = state.rng();
      const next = roll < 0.55 ? 'clear' : roll < 0.8 ? 'breeze' : 'rain';
      if (next !== state.weather) {
        state.weather = next;
        say(state, next === 'rain' ? 'Rain dimples the water — fish rise to feed.'
          : next === 'breeze' ? 'A breeze picks up; mind the line wobble.'
          : 'The weather clears. Glassy water.', 2.8);
      }
    }
  }

  state.castSwing += (0 - state.castSwing) * Math.min(1, dt * 5);
  if (state.phase !== 'reel') state.rodBend += (0.08 - state.rodBend) * Math.min(1, dt * 4);

  // The golden ring drifts across the deep water.
  state.ringPhase += dt * 0.35;
  state.ringX = 880 + Math.sin(state.ringPhase) * 240;

  switch (state.phase) {
    case 'charge': {
      state.power += state.powerDir * dt * 1.15;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      state.castSwing = -0.4 - state.power * 0.5;
      break;
    }
    case 'fly': {
      const b = state.bobber;
      b.age += dt;
      const f = Math.min(1, b.age / b.dur);
      b.x = b.fromX + (b.toX - b.fromX) * f;
      b.y = b.fromY + (b.toY - b.fromY) * f - Math.sin(f * Math.PI) * (120 + state.aimAngle * 130);
      state.castSwing = -1 + f * 1.8;
      if (f >= 1) landCast(state);
      break;
    }
    case 'wait': {
      state.biteTimer -= dt;
      state.nibbleTimer -= dt;
      if (state.nibbleTimer <= 0 && state.biteTimer > 0.5) {
        state.nibbleTimer = 0.8 + state.rng() * 1.6;
        state.ripples.push({ x: state.bobber.x, y: WATER_Y + 8, age: 0, life: 0.9, max: 34 });
        sfx.nibble();
      }
      if (state.biteTimer <= 0) {
        state.phase = 'bite';
        state.biteAge = 0;
        state.biteWindow = 0.85 + state.gear.bait * 0.12;
        splash(state, state.bobber.x, WATER_Y + 4, 1);
        sfx.bite();
      }
      break;
    }
    case 'bite': {
      state.biteAge += dt;
      if (state.biteAge > state.biteWindow) {
        state.stats.missed++;
        state.combo = 0;
        sfx.escape();
        say(state, 'It spat the hook. Press the moment the ! appears.', 2.6);
        resetToAim(state);
      }
      break;
    }
    case 'reel':
      updateReel(state, dt);
      break;
    default:
      break;
  }
}

function endDay(state) {
  state.phase = 'end';
  state.overlay = null;
  const won = state.earned >= QUOTA_COINS;
  sfx.dayEnd(won);
}

// ---- screenshot staging --------------------------------------------------
// ?shot=cover|catch|shop|title builds a deterministic, honest pose of
// the real game (same renderer, same HUD) for the entry screenshots.
export function stageShot(state, name) {
  let seed = 1234567;
  state.rng = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  state.shotMode = true;
  state.time = 40;
  state.coins = 386;
  state.earned = 1186;
  state.score = 9840;
  state.combo = 4;
  state.bestCombo = 6;
  state.gear = { rod: 1, reel: 1, bait: 1, boat: 1, cooler: 1 };
  state.log = {
    minnow: { count: 3, best: 0.24 }, perch: { count: 4, best: 0.92 },
    dace: { count: 2, best: 1.18 }, trout: { count: 2, best: 2.1 },
    bream: { count: 1, best: 2.7 }, mackerel: { count: 3, best: 1.9 },
    snapper: { count: 1, best: 5.4 }, cod: { count: 1, best: 4.8 },
  };
  state.catches = Object.entries(state.log).flatMap(([id, e]) =>
    Array.from({ length: e.count }, () => ({ sp: SPECIES.find((s) => s.id === id), kg: e.best, value: 40 })));

  if (name === 'title') {
    // A fresh morning: empty ledger, bamboo pole, dock underfoot.
    state.phase = 'title';
    state.coins = 0;
    state.earned = 0;
    state.score = 0;
    state.combo = 0;
    state.catches = [];
    state.log = {};
    state.gear = { rod: 0, reel: 0, bait: 0, boat: 0, cooler: 0 };
    state.dayProgress = 0.1;
    state.timeLeft = DAY_SECONDS;
    seedSchool(state);
    return;
  }
  if (name === 'shop') {
    state.phase = 'aim';
    state.overlay = 'shop';
    state.spotIdx = 2;
    state.spot = SPOTS[2];
    state.dayProgress = 0.52;
    state.timeLeft = DAY_SECONDS * 0.48;
    seedSchool(state);
    return;
  }
  if (name === 'catch') {
    state.phase = 'caught';
    state.spotIdx = 3;
    state.spot = SPOTS[3];
    state.gear.boat = 2;
    state.dayProgress = 0.86;
    state.timeLeft = DAY_SECONDS * 0.14;
    const sp = SPECIES.find((s) => s.id === 'moonfin');
    state.lastCatch = { sp, kg: 4.62, value: 238, isNew: true, combo: 5, perfectHook: true };
    state.log.moonfin = { count: 1, best: 4.62 };
    seedSchool(state);
    return;
  }
  // cover: mid-fight at golden hour on the pier, an Ember Snapper
  // thrashing at the surface, tension in the green, ledger filling.
  state.phase = 'reel';
  state.spotIdx = 1;
  state.spot = SPOTS[1];
  state.dayProgress = 0.84;
  state.timeLeft = DAY_SECONDS * 0.16;
  state.weather = 'clear';
  state.bobber = { x: 1020, y: WATER_Y + 6, toX: 1020 };
  state.castZone = 2;
  const sp = SPECIES.find((s) => s.id === 'snapper');
  state.fish = {
    sp, kg: 6.1, dist: 38, tension: 63, slack: 0,
    mood: 'telegraph', moodTimer: 0.5, perfectHook: false,
    x: 668, y: WATER_Y + 8, thrash: 2,
  };
  state.rodBend = 0.72;
  state.holding = true;
  seedSchool(state);
  splash(state, 668, WATER_Y + 4, 1.5);
  splash(state, 700, WATER_Y + 4, 0.9);
  state.message = 'It is about to RUN — ease off the reel!';
  state.messageUntil = state.time + 99;
}
