// Button & Broom — Curling Club: game flow, input and the render loop.
// Aim with the mouse, drag for weight, Q/E for turn, sweep while it runs.
import { SHEET, TEAMS, ICE, shotNameFor } from './config.js';
import { makeRng, clamp } from './rng.js';
import { makeStone, stepStones, simulatePath, anyMoving, speedOf } from './physics.js';
import { newMatch, turnTeam, endComplete, counting, settleEnd, matchWinner, isLastStone } from './match.js';
import { planAiShot } from './ai.js';
import { RinkAudio } from './audio.js';
import { drawSheet, drawStone } from './render-sheet.js';
import { drawHud } from './render-hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('rink');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed')) || 7);

const state = {
  match: newMatch(),
  stones: [],
  phase: 'aim',               // aim | ai | slide | end | match
  delivered: null,
  sweeping: false,
  aim: { angle: -Math.PI / 2, power: 0.37, spin: 1, speed: 268 },
  aimStone: null,
  aimPreview: null,
  call: 'DRAW — open the end, find the button',
  notes: ['Welcome to the club', 'Gold holds the hammer', 'You throw first'],
  particles: [],
  banner: null,
  help: false,
  paused: false,
  counting: { team: -1, count: 0, stones: [] },
  countingStones: [],
  audio: new RinkAudio(),
  shotMode: null,
};
let aiTimer = 0, phaseTimer = 0, aiPlan = null, lastSummary = null;
let mouse = { x: SHEET.centreX, y: 160, down: false, dragStart: null, wiggle: 0, lastX: 0 };
let keys = new Set();
let sweepSwishAt = 0;

function resetAim() {
  state.aim = { angle: -Math.PI / 2, power: 0.37, spin: 1, speed: 0 };
  syncAimSpeed();
  state.aimStone = makeStone(0, SHEET.centreX, SHEET.hackY);
}
function syncAimSpeed() {
  state.aim.speed = ICE.minSpeed + state.aim.power * (ICE.maxSpeed - ICE.minSpeed);
}
function note(text) {
  state.notes.push(text);
  if (state.notes.length > 7) state.notes.shift();
}

function deliver(team, angle, speed, spin, call) {
  const stone = makeStone(team, SHEET.centreX, SHEET.hackY);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.moving = true;
  stone.trail = [{ x: stone.x, y: stone.y, swept: false }];
  state.stones.push(stone);
  state.delivered = stone;
  state.match.thrown[team] += 1;
  state.call = call;
  state.phase = 'slide';
  state.sweeping = false;
  state.aimPreview = null;
}

function playerDeliver() {
  if (state.phase !== 'aim') return;
  state.audio.ensure();
  const verb = shotNameFor(state.aim.speed).split(' ')[0];
  deliver(0, state.aim.angle, state.aim.speed, state.aim.spin,
    `${verb} — crimson away, ${state.aim.spin < 0 ? 'in-turn' : 'out-turn'}`);
}

function beginTurn() {
  state.delivered = null;
  state.sweeping = false;
  if (turnTeam(state.match) === 0) {
    state.phase = 'aim';
    resetAim();
    state.call = isLastStone(state.match)
      ? 'HAMMER STONE — the end is yours to take'
      : 'Your delivery — call the shot';
  } else {
    state.phase = 'ai';
    aiTimer = 1.15;
    aiPlan = planAiShot(state.match, state.stones, rng);
    state.call = `Gold skip calls: ${aiPlan.call}`;
  }
}

function finishDelivery() {
  const s = state.delivered;
  state.audio.setRumble(0);
  if (s && !s.out && !s.touched && s.y > SHEET.farHogY) {
    s.out = true;
    note(`${TEAMS[s.team].name} stone short of the hog — removed`);
    state.call = 'Hog-line violation — stone comes off';
  } else if (s && s.out) {
    note(`${TEAMS[s.team].name} stone through the house — out`);
  }
  const count = counting(state.stones);
  if (count.team >= 0) note(`${TEAMS[count.team].name} counting ${count.count}`);
  else note('House open — nobody counting');

  if (endComplete(state.match)) {
    lastSummary = settleEnd(state.match, state.stones);
    state.phase = state.match.finished ? 'match' : 'end';
    phaseTimer = 5.2;
    const scored = lastSummary.team;
    state.call = scored < 0
      ? `Blank end — hammer stays with ${TEAMS[state.match.hammer].name}`
      : `${TEAMS[scored].name} scores ${lastSummary.points[scored]}`;
    note(state.call);
    if (state.match.finished) {
      const winner = matchWinner(state.match);
      state.banner = {
        title: winner < 0 ? 'MATCH TIED' : `${TEAMS[winner].name} TAKES THE MATCH`,
        sub: `Final score ${state.match.totals[0]} — ${state.match.totals[1]}`,
        foot: 'Press R or click for a fresh match',
      };
      state.audio.chime(winner === 0);
    } else {
      state.banner = {
        title: scored < 0 ? 'BLANK END' : `${TEAMS[scored].name} SCORES ${lastSummary.points[scored]}`,
        sub: `After end ${lastSummary.end}:  Crimson ${state.match.totals[0]} — ${state.match.totals[1]} Gold`,
        foot: `Hammer to ${TEAMS[state.match.hammer].name} · click or Space for end ${state.match.end}`,
      };
      state.audio.chime(scored === 0);
    }
    return;
  }
  beginTurn();
}

function nextEnd() {
  state.stones = [];
  state.banner = null;
  note(`End ${state.match.end} — hammer with ${TEAMS[state.match.hammer].name}`);
  beginTurn();
}

function restart() {
  state.match = newMatch();
  state.stones = [];
  state.banner = null;
  state.notes = ['Fresh match — four ends', 'Gold holds the hammer', 'You throw first'];
  beginTurn();
}

// ------------------------------------------------------------- input
function toStage(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}
canvas.addEventListener('mousemove', (event) => {
  const p = toStage(event);
  mouse.wiggle = Math.min(1, mouse.wiggle + Math.abs(p.x - mouse.lastX) / 90);
  mouse.lastX = p.x; mouse.x = p.x; mouse.y = p.y;
  if (state.phase === 'aim' && !mouse.dragStart) {
    const aimY = Math.min(p.y, SHEET.hackY - 60);
    state.aim.angle = clamp(Math.atan2(aimY - SHEET.hackY, p.x - SHEET.centreX),
      -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42);
  }
  if (state.phase === 'aim' && mouse.dragStart) {
    const pull = Math.hypot(p.x - SHEET.centreX, p.y - SHEET.hackY);
    state.aim.power = clamp(pull / 330, 0.04, 1);
    syncAimSpeed();
  }
});
canvas.addEventListener('mousedown', (event) => {
  state.audio.ensure();
  const p = toStage(event);
  mouse.down = true;
  if (state.phase === 'aim') mouse.dragStart = p;
  else if (state.phase === 'end') nextEnd();
  else if (state.phase === 'match') restart();
});
window.addEventListener('mouseup', () => {
  if (state.phase === 'aim' && mouse.dragStart && state.aim.power > 0.09) playerDeliver();
  mouse.down = false;
  mouse.dragStart = null;
});
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  keys.add(key);
  state.audio.ensure();
  if (key === 'h') state.help = !state.help;
  else if (key === 'escape') { state.help = false; state.paused = false; }
  else if (key === 'p') state.paused = !state.paused;
  else if (key === 'm') { state.audio.muted = !state.audio.muted; if (state.audio.muted) state.audio.setRumble(0); }
  else if (key === 'r') restart();
  else if (key === 'q' || key === 'a') state.aim.spin = -1;
  else if (key === 'e' || key === 'd') state.aim.spin = 1;
  else if (key === 'arrowleft') state.aim.angle = clamp(state.aim.angle - 0.012, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42);
  else if (key === 'arrowright') state.aim.angle = clamp(state.aim.angle + 0.012, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42);
  else if (key === 'arrowup') { state.aim.power = clamp(state.aim.power + 0.025, 0.04, 1); syncAimSpeed(); }
  else if (key === 'arrowdown') { state.aim.power = clamp(state.aim.power - 0.025, 0.04, 1); syncAimSpeed(); }
  else if (key === ' ') {
    if (state.phase === 'aim') playerDeliver();
    else if (state.phase === 'end') nextEnd();
    else if (state.phase === 'match') restart();
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

// ------------------------------------------------------------- update
function spawnFrost(x, y, n, spread = 26) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: x + rng.range(-spread, spread), y: y + rng.range(-10, 10),
      vx: rng.range(-24, 24), vy: rng.range(-34, 6),
      r: rng.range(1.2, 3.2), life: rng.range(0.35, 0.8),
    });
  }
  if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
}

function update(dt, time) {
  mouse.wiggle = Math.max(0, mouse.wiggle - dt * 2.4);
  if (state.phase === 'ai') {
    aiTimer -= dt;
    if (aiTimer <= 0 && aiPlan) {
      deliver(1, aiPlan.angle, aiPlan.speed, aiPlan.spin, `Gold: ${aiPlan.call}`);
    }
  }
  if (state.phase === 'end') {
    phaseTimer -= dt;
    if (phaseTimer <= 0) nextEnd();
  }
  if (state.phase === 'aim') {
    if (!state.aimStone) resetAim();
    state.aimPreview = simulatePath(SHEET.centreX, SHEET.hackY,
      state.aim.angle, state.aim.speed, state.aim.spin, state.stones);
  }
  if (state.phase === 'slide' && state.delivered) {
    const mine = state.delivered.team === 0;
    state.sweeping = mine
      ? (keys.has(' ') || mouse.down || mouse.wiggle > 0.45)
      : Boolean(aiPlan?.sweepPlan && speedOf(state.delivered) < 270 && speedOf(state.delivered) > 60);
    if (state.sweeping && time - sweepSwishAt > 0.34) {
      sweepSwishAt = time;
      state.audio.swish();
      spawnFrost(state.delivered.x, state.delivered.y - 34, 7);
    }
    const clacks = stepStones(state.stones, dt, state.sweeping, state.delivered.id);
    for (const c of clacks) {
      state.audio.clack(0.25 + c.force * 0.75);
      spawnFrost(c.x, c.y, 6, 14);
      note('Granite on granite!');
    }
    state.audio.setRumble(clamp(speedOf(state.delivered) / 420, 0, 1));
    if (!anyMoving(state.stones)) finishDelivery();
  }
  for (const p of state.particles) {
    p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
    p.life -= dt * 0.9;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  state.counting = counting(state.stones);
  state.countingStones = state.counting.stones;
}

// ------------------------------------------------------------- boot + loop
const shot = params.get('shot');
if (shot) {
  applyShot(state, shot);
  state.counting = counting(state.stones);
  state.countingStones = state.counting.stones;
  if (state.phase === 'aim') {
    state.aimStone = makeStone(0, SHEET.centreX, SHEET.hackY);
    state.aimPreview = simulatePath(SHEET.centreX, SHEET.hackY,
      state.aim.angle, state.aim.speed, state.aim.spin, state.stones);
  }
} else {
  beginTurn();
}

let last = performance.now(), accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const time = state.shotMode ? 2.35 : now / 1000;
  if (!state.shotMode && !state.paused && !state.help) {
    accumulator += Math.min(0.05, (now - last) / 1000);
    while (accumulator >= 1 / 120) {
      update(1 / 240, time);           // half-steps keep collisions honest
      update(1 / 240, time);
      accumulator -= 1 / 120;
    }
  }
  last = now;
  drawSheet(g, state, time);
  if (state.phase === 'aim' && state.aimStone) {
    drawStone(g, state.aimStone, { glow: true });   // the stone in hand, at the hack
  }
  drawHud(g, state, time);
}
requestAnimationFrame(frame);
