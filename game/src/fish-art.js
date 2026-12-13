// fish-art.js — procedural fish. Each species is drawn from its body plan
// (length, depth, colours, pattern) with a swimming wiggle, so a perch
// reads as a perch and the Leviathan reads as a problem. Also the angler,
// the dock and the little boat, all vector shapes on the same canvas.

// Draw one fish centred at (x, y), facing `dir` (+1 right, -1 left).
// `size` is the body length in pixels; `wiggle` is a phase in radians;
// `alpha` lets underwater silhouettes fade into the sea.
export function drawFish(ctx, sp, x, y, size, dir = 1, wiggle = 0, alpha = 1) {
  const L = size;
  const D = size * sp.depth;
  const bend = Math.sin(wiggle) * L * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;

  // Tail fin, wagging against the body bend.
  const tailX = -L * 0.5;
  const tailWag = Math.sin(wiggle - 0.9) * L * 0.12;
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(tailX + L * 0.06, 0);
  ctx.quadraticCurveTo(tailX - L * 0.16, -D * 0.75 + tailWag, tailX - L * 0.3, -D * 0.85 + tailWag);
  ctx.quadraticCurveTo(tailX - L * 0.18, tailWag * 0.6, tailX - L * 0.3, D * 0.85 + tailWag);
  ctx.quadraticCurveTo(tailX - L * 0.16, D * 0.75 + tailWag, tailX + L * 0.06, 0);
  ctx.closePath();
  ctx.fill();

  // Body: a tapered lens shape, nose at +L/2.
  const bodyPath = new Path2D();
  bodyPath.moveTo(L * 0.52, bend * 0.3);
  bodyPath.bezierCurveTo(L * 0.3, -D * 0.62, -L * 0.25, -D * 0.55 + bend, tailX, bend);
  bodyPath.bezierCurveTo(-L * 0.25, D * 0.55 + bend, L * 0.3, D * 0.62, L * 0.52, bend * 0.3);
  bodyPath.closePath();
  const grad = ctx.createLinearGradient(0, -D * 0.6, 0, D * 0.6);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.55, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.fill(bodyPath);

  // Pattern, clipped inside the body.
  ctx.save();
  ctx.clip(bodyPath);
  drawPattern(ctx, sp, L, D, bend);
  // Gill curve and a soft top highlight.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = Math.max(1, L * 0.012);
  ctx.beginPath();
  ctx.arc(L * 0.3, bend * 0.3, D * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.ellipse(L * 0.05, -D * 0.34 + bend * 0.5, L * 0.34, D * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dorsal and pectoral fins.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -D * 0.42 + bend);
  ctx.quadraticCurveTo(L * 0.02, -D * 0.95, L * 0.22, -D * 0.4);
  ctx.quadraticCurveTo(L * 0.02, -D * 0.3, -L * 0.18, -D * 0.42 + bend);
  ctx.fill();
  ctx.save();
  ctx.translate(L * 0.16, D * 0.22);
  ctx.rotate(0.7 + Math.sin(wiggle * 1.4) * 0.25);
  ctx.beginPath();
  ctx.ellipse(-L * 0.07, 0, L * 0.11, D * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Eye and mouth.
  ctx.fillStyle = '#10181f';
  ctx.beginPath();
  ctx.arc(L * 0.38, -D * 0.14 + bend * 0.3, Math.max(1.6, L * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(L * 0.395, -D * 0.19 + bend * 0.3, Math.max(0.7, L * 0.013), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = Math.max(1, L * 0.01);
  ctx.beginPath();
  ctx.arc(L * 0.5, bend * 0.3 + D * 0.05, L * 0.045, 0.4, 2.2);
  ctx.stroke();

  ctx.restore();
}

function drawPattern(ctx, sp, L, D, bend) {
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(20,40,20,0.35)';
    for (let i = 0; i < 5; i++) {
      const x = L * (0.28 - i * 0.17);
      ctx.save();
      ctx.translate(x, bend * (0.5 - i * 0.1));
      ctx.rotate(0.25);
      ctx.fillRect(-L * 0.035, -D * 0.65, L * 0.07, D * 1.3);
      ctx.restore();
    }
  } else if (sp.pattern === 'bands') {
    ctx.fillStyle = 'rgba(10,30,50,0.4)';
    for (let i = 0; i < 6; i++) {
      const x = L * (0.34 - i * 0.15);
      ctx.beginPath();
      ctx.ellipse(x, -D * 0.3 + bend * 0.4, L * 0.05, D * 0.34, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = sp.id === 'koi' ? 'rgba(217,111,61,0.75)' : 'rgba(30,30,30,0.32)';
    const spots = [[0.3, -0.2], [0.12, 0.12], [-0.05, -0.28], [-0.22, 0.05], [0.02, 0.3], [-0.34, -0.18], [0.22, 0.28]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.ellipse(L * fx, D * fy + bend * 0.5, L * 0.07, D * 0.2, fx * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    // A row of lantern dots along the flank, plus a lure bulb for the
    // abyss fish. Drawn with shadowBlur so it genuinely glows at dusk.
    ctx.save();
    ctx.shadowColor = '#ffe9a3';
    ctx.shadowBlur = L * 0.12;
    ctx.fillStyle = '#ffeeb0';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(L * (0.32 - i * 0.14), D * 0.18 + bend * 0.5, Math.max(1.5, L * 0.028), 0, Math.PI * 2);
      ctx.fill();
    }
    if (sp.id === 'lantern') {
      ctx.strokeStyle = 'rgba(255,238,176,0.7)';
      ctx.lineWidth = Math.max(1, L * 0.012);
      ctx.beginPath();
      ctx.moveTo(L * 0.42, -D * 0.4);
      ctx.quadraticCurveTo(L * 0.62, -D * 0.85, L * 0.72, -D * 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(L * 0.72, -D * 0.52, Math.max(2.5, L * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// The angler on the dock (or in the boat once bought). `rodBend` 0..1
// curves the rod toward the water; `castSwing` -1..1 swings the arms.
// Returns the rod tip position so the line can be drawn from it.
export function drawAngler(ctx, x, y, t, rodBend, castSwing, inBoat) {
  const bob = inBoat ? Math.sin(t * 1.4) * 3 : 0;
  ctx.save();
  ctx.translate(x, y + bob);

  if (inBoat) {
    // Little rowboat hull with a lantern on the bow.
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath();
    ctx.moveTo(-86, 6);
    ctx.lineTo(96, 6);
    ctx.quadraticCurveTo(78, 40, 30, 46);
    ctx.lineTo(-44, 46);
    ctx.quadraticCurveTo(-76, 38, -86, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#96603a';
    ctx.fillRect(-86, 0, 182, 9);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-78 + i * 6, 16 + i * 10);
      ctx.lineTo(84 - i * 10, 16 + i * 10);
      ctx.stroke();
    }
    // Lantern glow.
    const flicker = 0.85 + Math.sin(t * 7) * 0.08 + Math.sin(t * 13.7) * 0.05;
    const glow = ctx.createRadialGradient(88, -26, 2, 88, -26, 70 * flicker);
    glow.addColorStop(0, 'rgba(255,214,120,0.55)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(88, -26, 70 * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(88, 2);
    ctx.lineTo(88, -34);
    ctx.stroke();
    ctx.fillStyle = '#ffd678';
    ctx.beginPath();
    ctx.arc(88, -26, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs, coat, head, hat — a harbour regular in a yellow sou'wester.
  const hipY = inBoat ? -6 : -52;
  ctx.strokeStyle = '#33414f';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  if (!inBoat) {
    ctx.beginPath(); ctx.moveTo(-4, hipY); ctx.lineTo(-10, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, hipY); ctx.lineTo(14, -2); ctx.stroke();
    ctx.fillStyle = '#22282e';
    ctx.fillRect(-20, -6, 18, 7);
    ctx.fillRect(6, -6, 18, 7);
  }
  const lean = castSwing * 0.12 + rodBend * 0.1;
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(lean);
  // Coat.
  ctx.fillStyle = '#e0a52e';
  ctx.beginPath();
  ctx.moveTo(-17, 4);
  ctx.quadraticCurveTo(-20, -38, -10, -52);
  ctx.lineTo(12, -52);
  ctx.quadraticCurveTo(20, -34, 17, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(-2, -52, 4, 56);
  // Head and hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(2, -66, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98f1f';
  ctx.beginPath();
  ctx.ellipse(0, -76, 24, 6, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -78, 13, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#26313c';
  ctx.beginPath();
  ctx.arc(9, -66, 2, 0, Math.PI * 2);
  ctx.fill();

  // Arms and rod. The rod is a quadratic curve whose control point
  // drops as tension rises — the bend IS the tension readout.
  const shoulder = { x: 10, y: -44 };
  const swingAngle = -0.5 + castSwing * 0.9 - rodBend * 0.25;
  const hand = {
    x: shoulder.x + Math.cos(swingAngle) * 34,
    y: shoulder.y + Math.sin(swingAngle) * 34,
  };
  ctx.strokeStyle = '#c98f1f';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(hand.x, hand.y, 6, 0, Math.PI * 2);
  ctx.fill();

  const rodLen = 215;
  const rodAngle = swingAngle - 0.55 + rodBend * 0.5;
  const tip = {
    x: hand.x + Math.cos(rodAngle) * rodLen,
    y: hand.y + Math.sin(rodAngle) * rodLen + rodBend * 46,
  };
  const ctrl = {
    x: hand.x + Math.cos(rodAngle) * rodLen * 0.55,
    y: hand.y + Math.sin(rodAngle) * rodLen * 0.55 + rodBend * 10,
  };
  ctx.strokeStyle = '#5a4030';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(hand.x - Math.cos(rodAngle) * 16, hand.y - Math.sin(rodAngle) * 16);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
  ctx.stroke();
  // Reel drum under the hand.
  ctx.fillStyle = '#8a94a0';
  ctx.beginPath();
  ctx.arc(hand.x + 4, hand.y + 10, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5c666f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(hand.x + 4, hand.y + 10, 5, t * 2, t * 2 + 4);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Tip in world coordinates, with the torso lean applied so the line
  // starts exactly where the rod ends.
  const cos = Math.cos(lean), sin = Math.sin(lean);
  return {
    x: x + tip.x * cos - tip.y * sin,
    y: y + bob + hipY + tip.x * sin + tip.y * cos,
  };
}
