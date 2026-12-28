// The rink itself: wooden boards, pebbled ice, painted lines and house,
// granite stones with handles, frost trails and the sweeping brushes.
import { STAGE, SHEET, HOUSE, STONE_R, TEAMS } from './config.js';
import { makeRng } from './rng.js';

let iceCache = null;
function buildIce() {
  const c = document.createElement('canvas');
  c.width = STAGE.w; c.height = STAGE.h;
  const g = c.getContext('2d');
  const rng = makeRng(20261228);

  // The hall: dark timber floor falling away from the sheet.
  const floor = g.createRadialGradient(640, 350, 240, 640, 360, 860);
  floor.addColorStop(0, '#2c3442'); floor.addColorStop(0.62, '#1a212d'); floor.addColorStop(1, '#0d1219');
  g.fillStyle = floor; g.fillRect(0, 0, STAGE.w, STAGE.h);
  g.strokeStyle = 'rgba(255,255,255,0.028)'; g.lineWidth = 1;
  for (let x = -720; x < STAGE.w; x += 46) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 300, STAGE.h); g.stroke();
  }

  // Boards and rail around the sheet.
  const bx = SHEET.left - 26, by = SHEET.top - 18;
  const bw = SHEET.right - SHEET.left + 52, bh = SHEET.bottom - SHEET.top + 36;
  g.fillStyle = '#4a3220';
  roundRect(g, bx - 8, by - 8, bw + 16, bh + 16, 16); g.fill();
  const wood = g.createLinearGradient(bx, by, bx + bw, by);
  wood.addColorStop(0, '#7a5636'); wood.addColorStop(0.5, '#966f45'); wood.addColorStop(1, '#6d4c2e');
  g.fillStyle = wood;
  roundRect(g, bx, by, bw, bh, 12); g.fill();
  g.strokeStyle = 'rgba(46,28,14,0.55)'; g.lineWidth = 1.4;
  for (let i = 1; i < 9; i++) {
    g.beginPath(); g.moveTo(bx + (bw / 9) * i, by + 3); g.lineTo(bx + (bw / 9) * i, by + bh - 3); g.stroke();
  }
  g.fillStyle = 'rgba(255,226,170,0.85)';
  for (const [sx, sy] of [[bx + 12, by + 12], [bx + bw - 12, by + 12], [bx + 12, by + bh - 12], [bx + bw - 12, by + bh - 12]]) {
    g.beginPath(); g.arc(sx, sy, 3.2, 0, Math.PI * 2); g.fill();
  }

  // Ice: pale blue-white with a lengthwise sheen.
  const ice = g.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
  ice.addColorStop(0, '#c9dde9'); ice.addColorStop(0.28, '#eef6fa');
  ice.addColorStop(0.52, '#f7fbfd'); ice.addColorStop(0.78, '#e8f2f8'); ice.addColorStop(1, '#bfd6e4');
  g.fillStyle = ice;
  g.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  // Pebble: thousands of frozen droplets catching the light.
  for (let i = 0; i < 5200; i++) {
    const x = rng.range(SHEET.left + 2, SHEET.right - 2);
    const y = rng.range(SHEET.top + 2, SHEET.bottom - 2);
    const r = rng.range(0.6, 1.9);
    g.fillStyle = rng.next() < 0.55 ? 'rgba(255,255,255,0.5)' : 'rgba(140,175,200,0.34)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // Skate-polished lanes and old brush sheen.
  for (let i = 0; i < 26; i++) {
    const x = rng.range(SHEET.left + 30, SHEET.right - 30);
    g.strokeStyle = `rgba(255,255,255,${rng.range(0.05, 0.13)})`;
    g.lineWidth = rng.range(3, 9);
    g.beginPath(); g.moveTo(x, SHEET.bottom - 8);
    g.bezierCurveTo(x + rng.range(-46, 46), 480, x + rng.range(-46, 46), 260, x + rng.range(-30, 30), SHEET.top + 10);
    g.stroke();
  }

  paintLines(g);
  paintHouse(g);
  // Vignette over the ice edges.
  const vig = g.createRadialGradient(640, 360, 300, 640, 360, 560);
  vig.addColorStop(0, 'rgba(20,40,60,0)'); vig.addColorStop(1, 'rgba(20,40,60,0.20)');
  g.fillStyle = vig;
  g.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  return c;
}

function paintLines(g) {
  const { left, right, centreX } = SHEET;
  g.lineCap = 'butt';
  // Side lines.
  g.strokeStyle = 'rgba(38,84,140,0.75)'; g.lineWidth = 3;
  g.strokeRect(left + 2, SHEET.top + 2, right - left - 4, SHEET.bottom - SHEET.top - 4);
  // Centre line, dashed through the house.
  g.strokeStyle = 'rgba(38,84,140,0.4)'; g.lineWidth = 2.4;
  g.setLineDash([13, 10]);
  g.beginPath(); g.moveTo(centreX, SHEET.top + 4); g.lineTo(centreX, SHEET.bottom - 4); g.stroke();
  g.setLineDash([]);
  const line = (y, colour, width) => {
    g.strokeStyle = colour; g.lineWidth = width;
    g.beginPath(); g.moveTo(left + 3, y); g.lineTo(right - 3, y); g.stroke();
  };
  line(SHEET.backY, 'rgba(179,32,46,0.8)', 3.4);          // back line
  line(SHEET.teeY, 'rgba(38,84,140,0.55)', 2.4);          // tee line
  line(SHEET.farHogY, 'rgba(179,32,46,0.85)', 5);         // far hog line
  line(SHEET.nearHogY, 'rgba(179,32,46,0.85)', 5);        // near hog line
  // Hog-line labels, small and painted on.
  g.fillStyle = 'rgba(146,26,38,0.8)';
  g.font = '700 11px Georgia, serif'; g.textAlign = 'left';
  g.fillText('HOG LINE', left + 10, SHEET.farHogY - 8);
  g.fillText('HOG LINE', left + 10, SHEET.nearHogY + 17);
  g.fillText('BACK LINE', left + 10, SHEET.backY - 7);
  // The hack: rubber footholds at the delivery end.
  g.fillStyle = '#23303e';
  roundRect(g, centreX - 34, SHEET.hackY + 16, 28, 12, 4); g.fill();
  roundRect(g, centreX + 6, SHEET.hackY + 16, 28, 12, 4); g.fill();
  g.fillStyle = 'rgba(35,48,62,0.75)';
  g.font = '700 11px Georgia, serif'; g.textAlign = 'center';
  g.fillText('HACK', centreX, SHEET.hackY + 44);
}

function paintHouse(g) {
  const ringColours = ['#2e6db4', '#f4f9fc', '#c0273a', '#f6f9fb'];
  HOUSE.rings.forEach((r, i) => {
    g.beginPath(); g.arc(HOUSE.x, HOUSE.y, r, 0, Math.PI * 2);
    g.fillStyle = ringColours[i]; g.fill();
    g.strokeStyle = 'rgba(30,60,95,0.35)'; g.lineWidth = 1.6; g.stroke();
  });
  // Button and its cross.
  g.beginPath(); g.arc(HOUSE.x, HOUSE.y, 5.5, 0, Math.PI * 2);
  g.fillStyle = '#22303e'; g.fill();
  g.strokeStyle = 'rgba(34,48,62,0.65)'; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(HOUSE.x - 22, HOUSE.y); g.lineTo(HOUSE.x + 22, HOUSE.y);
  g.moveTo(HOUSE.x, HOUSE.y - 22); g.lineTo(HOUSE.x, HOUSE.y + 22);
  g.stroke();
  g.fillStyle = 'rgba(30,60,95,0.72)';
  g.font = '700 12px Georgia, serif'; g.textAlign = 'left';
  g.fillText('THE HOUSE', SHEET.left + 10, HOUSE.y + HOUSE.rings[0] + 22);
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// A granite stone from above: speckled body, coloured handle band, highlight.
export function drawStone(g, stone, opts = {}) {
  const team = TEAMS[stone.team];
  const { x, y } = stone;
  g.save();
  g.translate(x, y);
  if (opts.glow) {
    const glow = g.createRadialGradient(0, 0, STONE_R * 0.6, 0, 0, STONE_R * 2.1);
    glow.addColorStop(0, 'rgba(255,214,90,0.55)'); glow.addColorStop(1, 'rgba(255,214,90,0)');
    g.fillStyle = glow;
    g.beginPath(); g.arc(0, 0, STONE_R * 2.1, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = 'rgba(24,44,64,0.34)';
  g.beginPath(); g.ellipse(3.5, 5, STONE_R * 1.02, STONE_R * 0.94, 0, 0, Math.PI * 2); g.fill();
  const granite = g.createRadialGradient(-5, -6, 2, 0, 0, STONE_R + 2);
  granite.addColorStop(0, '#aeb9c2'); granite.addColorStop(0.55, '#7e8b96'); granite.addColorStop(1, '#57636e');
  g.fillStyle = granite;
  g.beginPath(); g.arc(0, 0, STONE_R, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(30,40,50,0.55)'; g.lineWidth = 1.4; g.stroke();
  // Speckle, fixed to the stone so it turns with it.
  g.save(); g.rotate(stone.angle);
  const rng = makeRng(stone.id * 7919 + 13);
  for (let i = 0; i < 26; i++) {
    const a = rng.next() * Math.PI * 2, r = rng.range(3, STONE_R - 2.5);
    g.fillStyle = rng.next() < 0.5 ? 'rgba(240,246,250,0.5)' : 'rgba(38,48,58,0.45)';
    g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, rng.range(0.6, 1.5), 0, Math.PI * 2); g.fill();
  }
  // Handle: coloured grip bar on a steel post, pointing with the turn.
  g.fillStyle = '#39434d';
  g.beginPath(); g.arc(0, 0, 6.4, 0, Math.PI * 2); g.fill();
  const grip = g.createLinearGradient(-11, 0, 11, 0);
  grip.addColorStop(0, team.dark); grip.addColorStop(0.5, team.light); grip.addColorStop(1, team.dark);
  g.fillStyle = grip;
  roundRect(g, -11.5, -3.6, 23, 7.2, 3.6); g.fill();
  g.strokeStyle = 'rgba(20,26,32,0.5)'; g.lineWidth = 1; g.stroke();
  g.restore();
  g.fillStyle = 'rgba(255,255,255,0.5)';
  g.beginPath(); g.ellipse(-5.5, -7.5, 5.4, 3.2, -0.7, 0, Math.PI * 2); g.fill();
  if (opts.ring) {
    g.strokeStyle = opts.ring; g.lineWidth = 3;
    g.setLineDash([6, 5]);
    g.beginPath(); g.arc(0, 0, STONE_R + 6, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
  }
  g.restore();
}

// The frost trail a travelling stone leaves; swept stretches shine brighter
// and carry twin brush marks either side of the line.
function drawTrail(g, stone) {
  const pts = stone.trail;
  if (pts.length < 2) return;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < pts.length; i++) {
      const t = i / pts.length;
      const swept = pts[i].swept;
      if (pass === 0) {
        g.strokeStyle = `rgba(255,255,255,${0.10 + t * 0.30})`;
        g.lineWidth = 15 * t + 3;
      } else {
        g.strokeStyle = swept ? `rgba(190,228,250,${0.25 + t * 0.55})` : `rgba(160,196,220,${0.12 + t * 0.3})`;
        g.lineWidth = swept ? 9 : 5;
      }
      g.beginPath(); g.moveTo(pts[i - 1].x, pts[i - 1].y); g.lineTo(pts[i].x, pts[i].y); g.stroke();
    }
  }
  // Brush marks: short cross-strokes where the sweepers worked.
  g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 1.7;
  for (let i = 2; i < pts.length; i += 3) {
    if (!pts[i].swept) continue;
    const dx = pts[i].x - pts[i - 1].x, dy = pts[i].y - pts[i - 1].y;
    const len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    const w = 13 + (i % 3) * 2.5;
    g.beginPath();
    g.moveTo(pts[i].x - nx * w, pts[i].y - ny * w);
    g.lineTo(pts[i].x + nx * w, pts[i].y + ny * w);
    g.stroke();
  }
  g.restore();
}

// Two sweepers working ahead of the stone, brushes scrubbing side to side.
export function drawBrushTeam(g, stone, time, vigorous) {
  const speed = Math.hypot(stone.vx, stone.vy);
  const ux = speed > 1 ? stone.vx / speed : 0;
  const uy = speed > 1 ? stone.vy / speed : -1;
  const nx = -uy, ny = ux;
  const team = TEAMS[stone.team];
  for (const side of [-1, 1]) {
    const scrub = Math.sin(time * (vigorous ? 17 : 7) + side * 1.7) * (vigorous ? 13 : 6);
    const bx = stone.x + ux * 34 + nx * (side * 17 + scrub * 0.55);
    const by = stone.y + uy * 34 + ny * (side * 17 + scrub * 0.55);
    const px = stone.x + ux * 60 + nx * side * 36;   // the sweeper's shoulders
    const py = stone.y + uy * 60 + ny * side * 36;
    g.save();
    g.strokeStyle = 'rgba(24,44,64,0.30)'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(px + 3, py + 5); g.lineTo(bx + 3, by + 5); g.stroke();
    // Brush handle then head.
    g.strokeStyle = '#8a6238'; g.lineWidth = 3.4;
    g.beginPath(); g.moveTo(px, py); g.lineTo(bx, by); g.stroke();
    g.save(); g.translate(bx, by); g.rotate(Math.atan2(uy, ux) + scrub * 0.012);
    g.fillStyle = team.colour;
    roundRect(g, -5, -19, 10, 38, 3.5); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = -16; i <= 16; i += 4) g.fillRect(-5, i, 10, 1.7);
    g.restore();
    // Sweeper from above: team jacket, head, mittens on the handle.
    g.fillStyle = 'rgba(24,44,64,0.32)';
    g.beginPath(); g.ellipse(px + 3, py + 5, 13, 11, 0, 0, Math.PI * 2); g.fill();
    const jacket = g.createRadialGradient(px - 4, py - 5, 2, px, py, 15);
    jacket.addColorStop(0, team.light); jacket.addColorStop(1, team.dark);
    g.fillStyle = jacket;
    g.beginPath(); g.ellipse(px, py, 16, 13.5, Math.atan2(uy, ux), 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(px - ny * 9, py + nx * 9); g.lineTo(px + ny * 9, py - nx * 9); g.stroke();
    g.fillStyle = '#e8b98d';
    g.beginPath(); g.arc(px, py, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = team.dark;
    g.beginPath(); g.arc(px, py, 7, Math.PI * 0.95, Math.PI * 2.05); g.fill();
    g.restore();
  }
}

export function drawSheet(g, state, time) {
  if (!iceCache) iceCache = buildIce();
  g.drawImage(iceCache, 0, 0);
  for (const s of state.stones) if (!s.out) drawTrail(g, s);
  if (state.aimPreview) drawAimPreview(g, state);
  const countingIds = new Set((state.countingStones || []).map((s) => s.id));
  for (const s of state.stones) {
    if (s.out) continue;
    drawStone(g, s, {
      glow: countingIds.has(s.id),
      ring: state.phase === 'end' && countingIds.has(s.id) ? '#ffd65a' : null,
    });
  }
  if (state.delivered && state.delivered.moving && !state.delivered.out) {
    drawBrushTeam(g, state.delivered, time, state.sweeping);
  }
  for (const p of state.particles) {
    g.fillStyle = `rgba(255,255,255,${Math.max(0, p.life) * 0.85})`;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
  }
}

// Dotted curl preview with a ghost stone where the weight would rest.
function drawAimPreview(g, state) {
  const { points, rest, hit } = state.aimPreview;
  g.save();
  points.forEach((p, i) => {
    if (i % 2 !== 0) return;
    const t = i / points.length;
    g.fillStyle = `rgba(179,32,46,${0.85 - t * 0.45})`;
    g.beginPath(); g.arc(p.x, p.y, 4.4 - t * 2.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath(); g.arc(p.x, p.y, 1.7 - t * 0.8, 0, Math.PI * 2); g.fill();
  });
  if (hit) {
    g.strokeStyle = 'rgba(179,32,46,0.9)'; g.lineWidth = 2.6;
    g.beginPath(); g.arc(hit.x, hit.y, STONE_R + 3, 0, Math.PI * 2); g.stroke();
  }
  g.globalAlpha = 0.5;
  drawStone(g, { ...state.aimStone, x: rest.x, y: rest.y });
  g.globalAlpha = 1;
  g.strokeStyle = 'rgba(38,84,140,0.8)'; g.lineWidth = 2;
  g.setLineDash([5, 5]);
  g.beginPath(); g.arc(rest.x, rest.y, STONE_R + 5, 0, Math.PI * 2); g.stroke();
  g.restore();
}
