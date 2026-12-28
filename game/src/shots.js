// Staged, deterministic scenes for screenshots (?shot=start|aim|play|end).
// Every scene is a real mid-match moment: sheet and house from above, stones
// of both teams, a swept brush trail, and end / hammer / score on the board.
import { SHEET } from './config.js';
import { makeStone } from './physics.js';

// A believable frost trail: from the hack, bending with the turn into rest.
function trailTo(stone, bend, sweptFrom = 0.45) {
  const x0 = SHEET.centreX, y0 = SHEET.hackY;
  const cx = (x0 + stone.x) / 2 + bend, cy = (y0 + stone.y) / 2;
  stone.trail = [];
  for (let i = 0; i <= 42; i++) {
    const t = i / 42, u = 1 - t;
    stone.trail.push({
      x: u * u * x0 + 2 * u * t * cx + t * t * stone.x,
      y: u * u * y0 + 2 * u * t * cy + t * t * stone.y,
      swept: t >= sweptFrom,
    });
  }
  return stone;
}

function placed(team, x, y, angle, bend = 0, sweptFrom = 0.5) {
  const s = makeStone(team, x, y);
  s.angle = angle;
  if (bend !== 0) trailTo(s, bend, sweptFrom);
  return s;
}

function houseStones() {
  return [
    placed(0, 626, 138, 0.5, -34, 0.55),    // crimson sitting shot
    placed(1, 664, 160, 2.2, 30, 0.6),      // gold second shot
    placed(0, 604, 182, 1.4),
    placed(1, 692, 116, -0.8),
    placed(1, 598, 264, 0.9, 22, 0.7),      // gold guard
    placed(0, 718, 320, 2.8),               // crimson guard
  ];
}

export function applyShot(state, name) {
  const { match } = state;
  state.shotMode = name;
  state.banner = null;
  state.help = false;
  state.particles = [];

  if (name === 'aim') {
    match.end = 2; match.hammer = 0;
    match.scores = [[0, 2]]; match.totals = [0, 2];
    match.thrown = [3, 3];
    state.stones = houseStones();
    state.phase = 'aim';
    state.aim = { angle: Math.atan2(150 - SHEET.hackY, 716 - SHEET.centreX), power: 0.325, spin: -1, speed: 254 };
    state.call = 'DRAW — curl it around the guard';
    state.notes = ['Gold took two in the first', 'Your hammer this end', 'Guard is high — draw around it'];
    return;
  }

  if (name === 'play') {
    match.end = 4; match.hammer = 1;
    match.scores = [[2, 0], [0, 1], [1, 0]]; match.totals = [3, 1];
    match.thrown = [5, 4];
    state.stones = houseStones();
    const runner = placed(0, 632, 372, 0.4, -26, 0.3);
    runner.vx = 14; runner.vy = -196; runner.spin = 1; runner.moving = true;
    state.stones.push(runner);
    state.delivered = runner;
    state.phase = 'slide';
    state.sweeping = true;
    state.call = 'TAKEOUT — sweep it onto the shot stone!';
    state.notes = ['Final end, hammer with Gold', 'Crimson counting one', 'Hit weight called'];
    for (let i = 0; i < 26; i++) {
      state.particles.push({
        x: 602 + ((i * 37) % 70), y: 312 + ((i * 23) % 40),
        r: 1.4 + (i % 4) * 0.7, life: 0.45 + (i % 5) * 0.11, vx: 0, vy: 0,
      });
    }
    return;
  }

  if (name === 'end') {
    match.end = 2; match.hammer = 1;
    match.scores = [[0, 2], [3, 0]]; match.totals = [3, 2];
    match.thrown = [6, 6];
    state.stones = [
      placed(0, 634, 142, 0.4, -30, 0.4),
      placed(0, 662, 166, 1.9, 26, 0.5),
      placed(0, 608, 170, 2.6),
      placed(1, 690, 196, -0.6, 34, 0.6),
      placed(1, 588, 108, 1.1),
      placed(1, 618, 274, 0.8),
      placed(0, 676, 300, 2.9),
    ];
    state.phase = 'end';
    state.call = 'CRIMSON SCORES 3 — hammer passes to GOLD';
    state.notes = ['Three crimson inside the gold best', 'End 2 to Crimson', 'Gold holds hammer in end 3'];
    return;
  }

  // start (the cover): a draw running, brushes down, house already busy.
  match.end = 3; match.hammer = 1;
  match.scores = [[2, 0], [0, 2]]; match.totals = [2, 2];
  match.thrown = [4, 3];
  state.stones = houseStones();
  const runner = placed(0, 636, 442, 0.3, -20, 0.25);
  runner.vx = 10; runner.vy = -172; runner.spin = 1; runner.moving = true;
  state.stones.push(runner);
  state.delivered = runner;
  state.phase = 'slide';
  state.sweeping = true;
  state.call = 'DRAW — sweep it home, hold the line!';
  state.notes = ['Ends split — 2–2 on the board', 'Gold guard out front', 'Crimson counting one'];
  for (let i = 0; i < 22; i++) {
    state.particles.push({
      x: 604 + ((i * 41) % 66), y: 382 + ((i * 19) % 40),
      r: 1.3 + (i % 4) * 0.7, life: 0.5 + (i % 5) * 0.1, vx: 0, vy: 0,
    });
  }
}
