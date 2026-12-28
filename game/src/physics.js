// Stone physics: slide friction, the curl that bends a turning stone, elastic
// stone-on-stone collisions, and what sweeping does to both.
import { SHEET, STONE_R, ICE } from './config.js';

let nextStoneId = 1;
export function makeStone(team, x, y) {
  return {
    id: nextStoneId++, team, x, y, vx: 0, vy: 0, spin: 0,
    angle: 0, moving: false, touched: false, out: false,
    trail: [], bornAt: 0,
  };
}

export const speedOf = (s) => Math.hypot(s.vx, s.vy);
export const anyMoving = (stones) => stones.some((s) => s.moving && !s.out);

// One fixed step. `sweeping` polishes the ice ahead of the delivered stone:
// less friction, straighter line. Returns collision events for sound/shake.
export function stepStones(stones, dt, sweeping, deliveredId) {
  const clacks = [];
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const speed = speedOf(s);
    if (speed < ICE.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
    const swept = sweeping && s.id === deliveredId;
    const ux = s.vx / speed, uy = s.vy / speed;
    // Curl: a turning stone bends sideways, harder as it slows and grips.
    const grip = 0.35 + 0.65 * Math.max(0, 1 - speed / 340);
    const curl = s.spin * ICE.curlAccel * grip * (swept ? ICE.sweepCurl : 1);
    s.vx += -uy * curl * dt;
    s.vy += ux * curl * dt;
    // Friction along the line of travel.
    const decel = ICE.friction * (swept ? ICE.sweepFriction : 1);
    const newSpeed = Math.max(0, speed - decel * dt);
    const scale = speed > 0 ? newSpeed / speed : 0;
    s.vx *= scale; s.vy *= scale;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6;
    if (s.trail.length === 0 ||
        Math.hypot(s.x - s.trail[s.trail.length - 1].x, s.y - s.trail[s.trail.length - 1].y) > 7) {
      s.trail.push({ x: s.x, y: s.y, swept });
      if (s.trail.length > 140) s.trail.shift();
    }
    if (s.x < SHEET.left - STONE_R || s.x > SHEET.right + STONE_R ||
        s.y < SHEET.backY - STONE_R || s.y > SHEET.bottom + 30) {
      s.out = true; s.moving = false; s.vx = 0; s.vy = 0;
    }
  }
  // Collisions: equal granite, momentum exchanged along the line of centres.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), min = STONE_R * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d;
      const overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) {
        const impulse = -(1 + ICE.restitution) * rel / 2;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.spin *= 0.55; b.spin = b.spin * 0.4 + a.spin * 0.35;
        a.touched = true; b.touched = true;
        a.moving = speedOf(a) >= ICE.stopSpeed;
        b.moving = speedOf(b) >= ICE.stopSpeed;
        clacks.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force: Math.min(1, -rel / 260) });
      }
    }
  }
  return clacks;
}

// Simulate a delivery on a ghost copy: the aiming preview and the AI's eye
// share this, so the dotted line is honest about curl and weight.
export function simulatePath(x, y, angle, speed, spin, stones, maxSteps = 420) {
  const ghost = makeStone(-1, x, y);
  ghost.vx = Math.cos(angle) * speed;
  ghost.vy = Math.sin(angle) * speed;
  ghost.spin = spin; ghost.moving = true;
  const others = stones.filter((s) => !s.out)
    .map((s) => ({ ...s, vx: 0, vy: 0, moving: false, trail: [] }));
  const points = [{ x, y }];
  let hit = null;
  for (let i = 0; i < maxSteps && ghost.moving && !ghost.out; i++) {
    const before = others.map((s) => s.touched);
    stepStones([ghost, ...others], 1 / 60, false, ghost.id);
    if (i % 4 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (!hit) {
      const idx = others.findIndex((s, k) => s.touched && !before[k]);
      if (idx >= 0) hit = { x: ghost.x, y: ghost.y, stone: others[idx] };
    }
  }
  points.push({ x: ghost.x, y: ghost.y });
  return { points, rest: { x: ghost.x, y: ghost.y }, hit, out: ghost.out };
}

// Speed that carries a stone `distance` px on this ice, before curl.
export const speedForDistance = (distance) =>
  Math.sqrt(Math.max(0, 2 * ICE.friction * Math.max(0, distance)));
