// The gold skip: reads the house, calls a shot — draw, guard, freeze or
// takeout — then delivers it with a human hand's worth of error. It uses the
// same ghost simulation as the player's aiming preview to pick its line.
import { SHEET, HOUSE, STONE_R, ICE } from './config.js';
import { simulatePath, speedForDistance } from './physics.js';
import { counting, isLastStone } from './match.js';
import { clamp, dist } from './rng.js';

// Find angle/spin/speed whose simulated rest point lands nearest the target.
function solveFor(target, stones, speedBias = 0) {
  const from = { x: SHEET.centreX, y: SHEET.hackY };
  let best = null;
  for (const spin of [-1, 1]) {
    for (let aimOff = -90; aimOff <= 90; aimOff += 9) {
      const aimX = target.x + aimOff - spin * 26;
      const angle = Math.atan2(target.y - from.y, aimX - from.x);
      const travel = dist(from.x, from.y, target.x, target.y) + speedBias;
      const speed = clamp(speedForDistance(travel), ICE.minSpeed, ICE.maxSpeed);
      const sim = simulatePath(from.x, from.y, angle, speed, spin, stones, 300);
      const err = dist(sim.rest.x, sim.rest.y, target.x, target.y) + (sim.out ? 400 : 0);
      if (!best || err < best.err) best = { angle, speed, spin, err, rest: sim.rest };
    }
  }
  return best;
}

export function planAiShot(match, stones, rng) {
  const live = stones.filter((s) => !s.out);
  const count = counting(stones);
  const rivalShot = count.team === 0 ? count.stones[0] : null;
  const myBest = live.filter((s) => s.team === 1)
    .sort((a, b) => dist(a.x, a.y, HOUSE.x, HOUSE.y) - dist(b.x, b.y, HOUSE.x, HOUSE.y))[0];
  const last = isLastStone(match);
  let call, target, bias = 0;

  if (rivalShot && dist(rivalShot.x, rivalShot.y, HOUSE.x, HOUSE.y) < 74 &&
      (count.count >= 2 || last || rng.next() < 0.3)) {
    call = 'TAKEOUT — clear the shot stone';
    target = { x: rivalShot.x, y: rivalShot.y };
    bias = 150;                       // hit weight: drive through it
  } else if (count.team === 1 && myBest && !last && rng.next() < 0.55) {
    call = 'GUARD — bury the shot stone';
    target = { x: myBest.x + rng.range(-8, 8), y: myBest.y + 118 };
  } else if (rivalShot && rng.next() < 0.4) {
    call = 'FREEZE — sit on their stone';
    target = { x: rivalShot.x + rng.range(-6, 6), y: rivalShot.y + STONE_R * 2 + 3 };
  } else {
    call = last ? 'DRAW — for the end' : 'DRAW — to the button';
    const side = rng.next() < 0.5 ? -1 : 1;
    target = { x: HOUSE.x + side * rng.range(0, 30), y: HOUSE.y + rng.range(-16, 26) };
    bias = 6;
  }

  const solved = solveFor(target, live, bias);
  // A skip's hand: small line and weight errors, worse under last-stone pressure.
  const nerves = last ? 1.35 : 1;
  return {
    call,
    angle: solved.angle + rng.gauss() * 0.0062 * nerves,
    speed: clamp(solved.speed * (1 + rng.gauss() * 0.021 * nerves), ICE.minSpeed, ICE.maxSpeed),
    spin: solved.spin,
    // The sweepers work when the stone looks light or wide.
    sweepPlan: rng.next() < 0.75,
  };
}
