// scene.js — sky, sea and weather. The whole backdrop is painted each
// frame from the spot's palette, tinted by where the day has got to:
// peach dawn, bright noon, amber dusk, and the cove that never quite
// leaves the night. Sparkles, ripples, rain and splash particles live
// here too, so game.js only thinks about fishing.

import { drawFish } from './fish-art.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;
export const DOCK_X = 218;

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, f) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function rgba(hex, a) {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

// Where the light is: 0 at dawn, 1 at dusk. The cove is pinned near
// night; every other spot warms up at both ends of the day.
export function paletteFor(spot, progress) {
  const edge = Math.min(progress, 1 - progress) * 2;       // 0 ends, 1 noon
  const dusk = spot.id === 'cove' ? 0.92 : Math.max(0, 1 - edge * 2.7);
  const warm = spot.id === 'cove' ? 0.15
    : Math.max(Math.max(0, (0.3 - progress) / 0.3), Math.max(0, (progress - 0.58) / 0.42));
  return {
    skyTop: mix(spot.sky[0], '#1d2a52', dusk * 0.75),
    skyLow: mix(mix(spot.sky[1], '#ffb37a', warm * 0.75), '#4a5a8f', dusk * 0.45),
    seaTop: mix(mix(spot.sea[0], '#e8956d', warm * 0.35), '#16324f', dusk * 0.55),
    seaDeep: mix(spot.sea[1], '#050f1e', dusk * 0.5),
    hill: mix(spot.hill, '#141f33', dusk * 0.7),
    dusk,
    warm,
  };
}

export function drawScene(ctx, state, t) {
  const spot = state.spot;
  const pal = paletteFor(spot, state.dayProgress);
  drawSky(ctx, state, pal, t);
  drawHills(ctx, state, pal, t);
  drawWater(ctx, state, pal, t);
  drawSpotDressing(ctx, state, pal, t);
  drawSchool(ctx, state, pal, t);
  drawRipples(ctx, state);
  if (state.weather === 'rain') drawRain(ctx, t);
  drawParticles(ctx, state);
}

function drawSky(ctx, state, pal, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Stars fade in with dusk.
  if (pal.dusk > 0.25) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173.3) % W;
      const sy = (i * 97.7) % 300;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i * 2.1));
      ctx.globalAlpha = (pal.dusk - 0.25) * tw;
      ctx.fillRect(sx, sy, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // Sun arcs across the day; the moon takes over in the cove / at dusk.
  const p = state.dayProgress;
  const sunX = 180 + p * 920;
  const sunY = WATER_Y - 60 - Math.sin(p * Math.PI) * 250;
  if (state.spot.id !== 'cove') {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
    glow.addColorStop(0, `rgba(255,${pal.warm > 0.4 ? 170 : 226},120,0.75)`);
    glow.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sunX, sunY, 150, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.warm > 0.4 ? '#ffb066' : '#ffe9a8';
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  }
  if (pal.dusk > 0.58) {
    const moonX = state.spot.id === 'cove' ? 1020 : 1130;
    const moonY = 96;
    const glow = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 110);
    glow.addColorStop(0, 'rgba(220,232,255,0.5)');
    glow.addColorStop(1, 'rgba(220,232,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(moonX, moonY, 110, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eef2f8';
    ctx.beginPath(); ctx.arc(moonX, moonY, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(170,185,205,0.5)';
    for (const [dx, dy, r] of [[-8, -4, 5], [7, 8, 4], [10, -10, 3]]) {
      ctx.beginPath(); ctx.arc(moonX + dx, moonY + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Clouds: slow rounded puffs, darker when rain is coming.
  const cloudTone = state.weather === 'rain' ? 'rgba(90,104,128,0.85)'
    : pal.dusk > 0.5 ? 'rgba(70,84,120,0.7)' : 'rgba(255,255,255,0.88)';
  ctx.fillStyle = cloudTone;
  for (let i = 0; i < 6; i++) {
    const speed = state.weather === 'breeze' ? 16 : 6;
    const cx = ((i * 263 + t * speed * (1 + i * 0.13)) % (W + 320)) - 160;
    const cy = 52 + (i % 3) * 46 + Math.sin(t * 0.3 + i) * 4;
    const s = 0.8 + (i % 4) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 22 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 44 * s, cy + 7 * s, 46 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 48 * s, cy + 8 * s, 52 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 4 * s, cy - 15 * s, 44 * s, 19 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gulls over the harbour, drifting on the breeze.
  if (state.spot.id === 'pier' && pal.dusk < 0.7) {
    ctx.strokeStyle = 'rgba(40,55,70,0.75)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const gx = ((i * 311 + t * 26) % (W + 160)) - 80;
      const gy = 110 + (i % 3) * 38 + Math.sin(t * 1.7 + i * 2) * 9;
      const flap = Math.sin(t * 6 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(gx - 13, gy + flap);
      ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
      ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
      ctx.stroke();
    }
  }
}

function drawHills(ctx, state, pal, t) {
  ctx.fillStyle = pal.hill;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, WATER_Y - 46 - Math.sin(x * 0.004 + 1.7) * 34 - Math.sin(x * 0.011) * 12);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, WATER_Y - 14 - Math.sin(x * 0.006 + 4.2) * 22 - Math.sin(x * 0.017 + 1) * 7);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // The harbour lighthouse, sweeping its beam after dark.
  if (state.spot.id === 'pier' || state.spot.id === 'kelp') {
    const lx = 1186, ly = WATER_Y - 118;
    ctx.fillStyle = pal.dusk > 0.5 ? '#2c3850' : '#e8e2d4';
    ctx.beginPath();
    ctx.moveTo(lx - 13, WATER_Y - 8);
    ctx.lineTo(lx - 8, ly);
    ctx.lineTo(lx + 8, ly);
    ctx.lineTo(lx + 13, WATER_Y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c64b3a';
    ctx.fillRect(lx - 10.5, ly + 26, 21, 15);
    ctx.fillRect(lx - 12, ly + 62, 24, 15);
    ctx.fillStyle = '#33414f';
    ctx.fillRect(lx - 10, ly - 12, 20, 12);
    if (pal.dusk > 0.35) {
      const beamA = Math.sin(t * 0.45) * 0.5 + Math.PI;
      const beam = ctx.createRadialGradient(lx, ly - 6, 2, lx, ly - 6, 340);
      beam.addColorStop(0, 'rgba(255,236,170,0.5)');
      beam.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 6);
      ctx.arc(lx, ly - 6, 340, beamA - 0.09, beamA + 0.09);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffeeb0';
      ctx.beginPath(); ctx.arc(lx, ly - 6, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawWater(ctx, state, pal, t) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.seaTop);
  grad.addColorStop(0.25, mix(pal.seaTop, pal.seaDeep, 0.55));
  grad.addColorStop(1, pal.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun/moon glitter path on the surface.
  const p = state.dayProgress;
  const glintX = state.spot.id === 'cove' ? 1020 : 180 + p * 920;
  const glintColor = state.spot.id === 'cove' || pal.dusk > 0.6 ? '220,232,255' : '255,224,150';
  for (let i = 0; i < 110; i++) {
    const row = i % 14;
    const y = WATER_Y + 6 + row * 13 + Math.sin(t * 2 + i) * 2;
    const spread = 26 + row * 17;
    const x = glintX + Math.sin(i * 37.7 + Math.floor(t * 2.4) * 1.7) * spread;
    const len = 7 + ((i * 13) % 20) * (0.5 + row / 14);
    ctx.strokeStyle = `rgba(${glintColor},${0.5 - row * 0.028})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.lineTo(x + len / 2, y);
    ctx.stroke();
  }

  // Rolling surface waves: three sine ribbons with foam crests.
  for (let layer = 0; layer < 3; layer++) {
    const baseY = WATER_Y + layer * 26;
    const amp = 3.2 + layer * 1.6 + (state.weather === 'breeze' ? 2.4 : 0);
    ctx.strokeStyle = `rgba(255,255,255,${0.34 - layer * 0.09})`;
    ctx.lineWidth = 2.2 - layer * 0.4;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = baseY + Math.sin(x * 0.018 + t * (1.6 + layer * 0.5) + layer * 2.2) * amp
              + Math.sin(x * 0.047 - t * 2.3) * amp * 0.4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Light rays slanting into the deep (not at night).
  if (pal.dusk < 0.65) {
    ctx.fillStyle = `rgba(255,246,200,${0.05 * (1 - pal.dusk)})`;
    for (let i = 0; i < 5; i++) {
      const x = 420 + i * 190 + Math.sin(t * 0.4 + i * 2) * 18;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y);
      ctx.lineTo(x + 54, WATER_Y);
      ctx.lineTo(x + 150, H);
      ctx.lineTo(x + 40, H);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// Reeds, pier posts, kelp fronds, cove rocks — the spot's furniture.
function drawSpotDressing(ctx, state, pal, t) {
  const id = state.spot.id;
  if (id === 'reeds') {
    for (let i = 0; i < 26; i++) {
      const x = 380 + i * 36 + Math.sin(i * 7.3) * 12;
      if (x > 1240) break;
      const hgt = 56 + ((i * 29) % 44);
      const sway = Math.sin(t * 1.4 + i * 1.3) * 6;
      ctx.strokeStyle = mix('#4a7a4f', '#16241c', pal.dusk * 0.7);
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - hgt * 0.6, x + sway, WATER_Y - hgt);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = mix('#7a5230', '#2c2016', pal.dusk * 0.6);
        ctx.beginPath();
        ctx.ellipse(x + sway, WATER_Y - hgt - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Lily pads with one brave flower.
    for (let i = 0; i < 7; i++) {
      const x = 470 + i * 108 + Math.sin(i * 5.1) * 22;
      const y = WATER_Y + 34 + (i % 3) * 26 + Math.sin(t * 1.6 + i * 2) * 2.4;
      ctx.fillStyle = mix('#3f8a52', '#14301f', pal.dusk * 0.6);
      ctx.beginPath();
      ctx.ellipse(x, y, 26, 8, 0, 0.35, Math.PI * 2 - 0.35);
      ctx.lineTo(x, y);
      ctx.fill();
      if (i === 3) {
        ctx.fillStyle = '#f2a7c3';
        for (let petal = 0; petal < 5; petal++) {
          const a = (petal / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 6, y - 5 + Math.sin(a) * 3, 6, 4, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffd678';
        ctx.beginPath(); ctx.arc(x, y - 5, 3.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (id === 'pier') {
    // Weathered posts marching into the water, rope between them.
    for (let i = 0; i < 5; i++) {
      const x = 560 + i * 168;
      const top = WATER_Y - 34 - (i % 2) * 12;
      ctx.fillStyle = mix('#6b4a30', '#241a12', pal.dusk * 0.6);
      ctx.fillRect(x - 7, top, 14, WATER_Y + 66 - top);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(x - 7, top, 4, WATER_Y + 66 - top);
      if (i < 4) {
        ctx.strokeStyle = 'rgba(60,45,30,0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, top + 8);
        ctx.quadraticCurveTo(x + 84, top + 40, x + 168, WATER_Y - 34 - ((i + 1) % 2) * 12 + 8);
        ctx.stroke();
      }
    }
    // A moored dinghy bobbing at the far post.
    const bx = 1128, by = WATER_Y + 8 + Math.sin(t * 1.5) * 3;
    ctx.fillStyle = mix('#a04a3a', '#3a1f1a', pal.dusk * 0.55);
    ctx.beginPath();
    ctx.moveTo(bx - 52, by);
    ctx.lineTo(bx + 56, by);
    ctx.quadraticCurveTo(bx + 40, by + 24, bx, by + 27);
    ctx.quadraticCurveTo(bx - 40, by + 24, bx - 52, by);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(bx - 52, by - 3, 108, 4);
  } else if (id === 'kelp') {
    for (let i = 0; i < 16; i++) {
      const x = 430 + i * 54 + Math.sin(i * 3.7) * 14;
      const sway = Math.sin(t * 0.9 + i * 1.1) * 22;
      ctx.strokeStyle = mix('#2e7a4f', '#0c2a1c', pal.dusk * 0.5);
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, H - 6);
      ctx.bezierCurveTo(x + sway, H - 90, x - sway, WATER_Y + 90, x + sway * 0.7, WATER_Y + 16);
      ctx.stroke();
      ctx.fillStyle = mix('#3f9e63', '#123824', pal.dusk * 0.5);
      for (let leaf = 0; leaf < 4; leaf++) {
        const ly = WATER_Y + 60 + leaf * 56;
        const lx = x + Math.sin(t * 0.9 + i + leaf) * 16;
        ctx.beginPath();
        ctx.ellipse(lx + (leaf % 2 ? 16 : -16), ly, 19, 6.5, leaf % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (id === 'cove') {
    // Dark rocks and a scatter of glowing plankton.
    ctx.fillStyle = '#1c2942';
    for (const [x, w, h] of [[470, 120, 52], [760, 90, 38], [1080, 150, 64]]) {
      ctx.beginPath();
      ctx.moveTo(x - w / 2, WATER_Y + 22);
      ctx.quadraticCurveTo(x - w * 0.28, WATER_Y - h, x, WATER_Y - h - 8);
      ctx.quadraticCurveTo(x + w * 0.34, WATER_Y - h * 0.7, x + w / 2, WATER_Y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(190,214,240,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, WATER_Y + 20 + Math.sin(t * 1.8 + x) * 2, w * 0.58, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 70; i++) {
      const x = 360 + ((i * 127.3) % 880);
      const y = WATER_Y + 24 + ((i * 61.7) % 210);
      const pulse = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.8 + i * 1.9));
      ctx.fillStyle = `rgba(140,240,220,${0.5 * pulse})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The dock the angler stands on (until the boat replaces it visually).
  if (state.gear.boat === 0) {
    ctx.fillStyle = mix('#8a6238', '#33241a', pal.dusk * 0.55);
    ctx.fillRect(0, WATER_Y - 4, 356, 15);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let x = 8; x < 356; x += 44) ctx.fillRect(x, WATER_Y - 4, 3, 15);
    ctx.fillStyle = mix('#6b4a30', '#241a12', pal.dusk * 0.55);
    for (const x of [36, 168, 318]) ctx.fillRect(x, WATER_Y + 8, 16, 96);
    // Bucket and crate beside the angler.
    ctx.fillStyle = '#7d8a94';
    ctx.beginPath();
    ctx.moveTo(292, WATER_Y - 34);
    ctx.lineTo(326, WATER_Y - 34);
    ctx.lineTo(321, WATER_Y - 5);
    ctx.lineTo(297, WATER_Y - 5);
    ctx.fill();
    ctx.fillStyle = mix('#a5763f', '#3d2c1a', pal.dusk * 0.5);
    ctx.fillRect(52, WATER_Y - 42, 46, 38);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(52, WATER_Y - 42, 46, 38);
    ctx.beginPath();
    ctx.moveTo(52, WATER_Y - 42); ctx.lineTo(98, WATER_Y - 4);
    ctx.moveTo(98, WATER_Y - 42); ctx.lineTo(52, WATER_Y - 4);
    ctx.stroke();
  }
}

// Ambient fish shadows cruising under the surface — the water is alive
// even between casts. Species are the spot's own, drawn as silhouettes.
function drawSchool(ctx, state, pal, t) {
  for (const f of state.school) {
    const depthFade = 0.42 - Math.min(0.26, (f.y - WATER_Y) / 760);
    drawFish(ctx, f.sp, f.x, f.y + Math.sin(t * 2 + f.phase) * 4,
      f.size, f.dir, t * 6 + f.phase, Math.max(0.13, depthFade));
  }
}

function drawRipples(ctx, state) {
  for (const r of state.ripples) {
    const f = r.age / r.life;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - f)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 6 + f * r.max, (6 + f * r.max) * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawRain(ctx, t) {
  ctx.strokeStyle = 'rgba(190,215,240,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = ((i * 97.3 + t * 260) % (W + 80)) - 40;
    const y = ((i * 151.7 + t * 720) % (H + 40)) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
  // Rain rings dimpling the surface.
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 26; i++) {
    const x = (i * 173.9 + Math.floor(t * 3) * 61) % W;
    const y = WATER_Y + 12 + ((i * 47.3) % 150);
    const r = 3 + ((t * 26 + i * 7) % 11);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const f = 1 - p.age / p.life;
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(225,244,255,${0.9 * f})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * f + 0.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,214,120,${f})`;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.age * 6);
      const s = p.size * f;
      ctx.fillRect(-s, -s * 0.28, s * 2, s * 0.56);
      ctx.fillRect(-s * 0.28, -s, s * 0.56, s * 2);
      ctx.restore();
    } else if (p.kind === 'coin') {
      ctx.fillStyle = `rgba(255,200,87,${f})`;
      ctx.strokeStyle = `rgba(160,110,20,${f})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * Math.abs(Math.cos(p.age * 9)) + 1, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

// Splash of droplets + a ripple ring, used by casts, bites and landings.
export function splash(state, x, y, power = 1) {
  const n = Math.round(16 * power);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
    const v = (90 + Math.random() * 190) * power;
    state.particles.push({
      kind: 'drop', x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      size: 2 + Math.random() * 3.4, age: 0, life: 0.55 + Math.random() * 0.4,
    });
  }
  state.ripples.push({ x, y, age: 0, life: 1.1, max: 64 * power });
}

export function sparkleBurst(state, x, y, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 130;
    state.particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      size: 4 + Math.random() * 5, age: 0, life: 0.7 + Math.random() * 0.5,
    });
  }
}

export function coinBurst(state, x, y, n = 8) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      kind: 'coin', x: x + (Math.random() - 0.5) * 30, y,
      vx: (Math.random() - 0.5) * 90, vy: -140 - Math.random() * 130,
      size: 6 + Math.random() * 4, age: 0, life: 0.95,
    });
  }
}
