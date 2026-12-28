// Scoreboard and call panels either side of the sheet: end, hammer, score,
// stones in hand, weight and turn — readable at a glance, in the sport's
// own spirit (a club board, chalked ends, the hammer marked in gold).
import { STAGE, TEAMS, MATCH, shotNameFor } from './config.js';
import { stonesLeft, turnTeam } from './match.js';
import { roundRect, drawStone } from './render-sheet.js';

const INK = '#f2ead8', DIM = '#b9c2cf', GOLD = '#e9b949';

function panel(g, x, y, w, h) {
  g.save();
  g.fillStyle = 'rgba(10,15,22,0.55)';
  roundRect(g, x + 4, y + 6, w, h, 14); g.fill();
  const bg = g.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, '#232f3e'); bg.addColorStop(1, '#141d29');
  g.fillStyle = bg;
  roundRect(g, x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(233,185,73,0.5)'; g.lineWidth = 1.6; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 1;
  roundRect(g, x + 5, y + 5, w - 10, h - 10, 10); g.stroke();
  g.restore();
}

function label(g, text, x, y, size = 13, colour = DIM, align = 'left', weight = 700) {
  g.fillStyle = colour;
  g.font = `${weight} ${size}px Georgia, serif`;
  g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(text, x, y);
}

function hammerIcon(g, x, y, scale = 1) {
  g.save(); g.translate(x, y); g.rotate(-0.6); g.scale(scale, scale);
  g.fillStyle = '#a4713a'; g.fillRect(-2.4, -2, 4.8, 21);
  g.fillStyle = GOLD; roundRect(g, -11, -11, 22, 10, 3); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(-11, -11, 22, 3);
  g.restore();
}

function stonePips(g, team, left, thrown, x, y) {
  for (let i = 0; i < MATCH.stonesPerEnd; i++) {
    const px = x + i * 34;
    if (i < left) {
      drawStone(g, { id: 900 + team * 20 + i, team, x: px, y, angle: i * 0.7 });
    } else {
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(px, y, 12, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.14)';
      g.beginPath(); g.arc(px, y, 3, 0, Math.PI * 2); g.fill();
    }
  }
  void thrown;
}

export function drawHud(g, state, time) {
  const { match } = state;
  drawLeftPanel(g, state, time);
  drawRightPanel(g, state);
  if (state.banner) drawBanner(g, state.banner);
  if (state.help) drawHelp(g);
  if (state.paused && !state.help) drawBanner(g, { title: 'PAUSED', sub: 'P to resume · R to restart the match' });
  void match;
}

function drawLeftPanel(g, state, time) {
  const { match } = state;
  panel(g, 22, 22, 398, 676);
  label(g, 'BUTTON & BROOM', 221, 58, 31, INK, 'center');
  label(g, 'C U R L I N G   C L U B', 221, 88, 14, GOLD, 'center');
  g.strokeStyle = 'rgba(233,185,73,0.55)'; g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(58, 108); g.lineTo(384, 108); g.stroke();

  // End and hammer, big enough to read across the rink.
  label(g, 'END', 58, 138, 15, DIM);
  label(g, `${Math.min(match.end, MATCH.ends)} / ${MATCH.ends}`, 58, 172, 44, INK);
  label(g, 'HAMMER', 384, 138, 15, DIM, 'right');
  const hammerTeam = TEAMS[match.hammer];
  hammerIcon(g, 352, 168, 1.15);
  label(g, hammerTeam.name, 384, 204, 21, hammerTeam.light, 'right');
  label(g, 'last stone', 384, 226, 13, DIM, 'right', 400);

  // Whose delivery, and the skip's call.
  const turn = state.phase === 'end' || state.phase === 'match' ? -1 : turnTeam(match);
  const turnText = state.phase === 'aim' ? 'YOUR DELIVERY' :
    state.phase === 'slide' ? (state.delivered?.team === 0 ? 'YOUR STONE RUNS' : 'GOLD STONE RUNS') :
    state.phase === 'ai' ? 'GOLD TO DELIVER' :
    state.phase === 'end' ? 'END COMPLETE' :
    state.phase === 'match' ? 'MATCH COMPLETE' : 'ON THE SHEET';
  const turnColour = turn === 0 || state.delivered?.team === 0 ? TEAMS[0].light : TEAMS[1].light;
  g.fillStyle = 'rgba(255,255,255,0.06)';
  roundRect(g, 48, 246, 346, 74, 10); g.fill();
  label(g, turnText, 221, 272, 23, state.phase === 'end' || state.phase === 'match' ? GOLD : turnColour, 'center');
  label(g, state.call || '', 221, 300, 15.5, INK, 'center', 400);

  // Stones in hand.
  label(g, 'CRIMSON — YOU', 58, 348, 14, TEAMS[0].light);
  if (match.hammer === 0) hammerIcon(g, 372, 348, 0.8);
  stonePips(g, 0, stonesLeft(match, 0), match.thrown[0], 72, 382);
  label(g, 'GOLD — CLUB SIDE', 58, 422, 14, TEAMS[1].light);
  if (match.hammer === 1) hammerIcon(g, 372, 422, 0.8);
  stonePips(g, 1, stonesLeft(match, 1), match.thrown[1], 72, 456);

  // Who is counting right now.
  const count = state.counting;
  const countText = count.team < 0 ? 'House is open — nobody counting yet'
    : `${TEAMS[count.team].name} counting ${count.count}`;
  label(g, countText, 221, 496, 16.5, count.team < 0 ? DIM : TEAMS[count.team].light, 'center');

  if (state.phase === 'aim') drawWeightAndTurn(g, state);
  else if (state.phase === 'slide') drawSweepPrompt(g, state, time);
  else drawControlsHint(g);
}

function drawWeightAndTurn(g, state) {
  const { power, spin } = state.aim;
  label(g, 'WEIGHT', 58, 532, 13, DIM);
  label(g, shotNameFor(state.aim.speed), 384, 532, 14, GOLD, 'right');
  g.fillStyle = 'rgba(255,255,255,0.10)';
  roundRect(g, 58, 546, 326, 17, 8); g.fill();
  const grad = g.createLinearGradient(58, 0, 384, 0);
  grad.addColorStop(0, '#5b9bd5'); grad.addColorStop(0.45, '#7fc47f');
  grad.addColorStop(0.72, '#e9b949'); grad.addColorStop(1, '#c0273a');
  g.fillStyle = grad;
  roundRect(g, 58, 546, Math.max(17, 326 * power), 17, 8); g.fill();
  for (const [t, name] of [[0.16, 'GUARD'], [0.36, 'DRAW'], [0.56, 'HIT'], [0.8, 'PEEL']]) {
    label(g, name, 58 + 326 * t, 578, 10.5, DIM, 'center');
  }
  label(g, 'TURN', 58, 606, 13, DIM);
  const turnName = spin < 0 ? '◀  IN-TURN · curls left' : spin > 0 ? 'OUT-TURN · curls right  ▶' : 'NO TURN';
  label(g, turnName, 384, 606, 15, INK, 'right');
  label(g, 'Drag back & release · Q/E turn · Space delivers', 221, 642, 13.5, DIM, 'center', 400);
  label(g, 'Aim with the mouse — the dots show the curl', 221, 666, 13.5, DIM, 'center', 400);
}

function drawSweepPrompt(g, state, time) {
  const mine = state.delivered?.team === 0;
  const pulse = 0.75 + Math.sin(time * 9) * 0.25;
  if (mine) {
    g.save(); g.globalAlpha = state.sweeping ? 1 : pulse;
    label(g, state.sweeping ? 'SWEEPING — HOLD IT STRAIGHT!' : 'SWEEP!  HOLD SPACE / MOUSE',
      221, 548, 21, GOLD, 'center');
    g.restore();
    label(g, 'Brushes carry it farther and hold the line', 221, 580, 14.5, INK, 'center', 400);
  } else {
    label(g, state.sweeping ? 'GOLD SWEEPERS AT WORK' : 'GOLD STONE ON ITS WAY', 221, 548, 19, TEAMS[1].light, 'center');
    label(g, 'Watch where it comes to rest…', 221, 580, 14.5, DIM, 'center', 400);
  }
  // Speed readout as a thinning bar.
  const speed = state.delivered ? Math.hypot(state.delivered.vx, state.delivered.vy) : 0;
  g.fillStyle = 'rgba(255,255,255,0.10)';
  roundRect(g, 58, 606, 326, 13, 6); g.fill();
  g.fillStyle = '#9fd0ee';
  roundRect(g, 58, 606, Math.max(0, 326 * Math.min(1, speed / 470)), 13, 6); g.fill();
  label(g, 'STONE SPEED', 58, 640, 11.5, DIM);
  label(g, 'H help · P pause · M mute', 384, 640, 12.5, DIM, 'right', 400);
}

function drawControlsHint(g) {
  label(g, 'Mouse aims · drag sets weight · Q/E turn', 221, 548, 15, INK, 'center', 400);
  label(g, 'Hold Space while it slides to sweep', 221, 576, 15, INK, 'center', 400);
  label(g, 'H help · P pause · M mute · R restart', 221, 620, 13.5, DIM, 'center', 400);
}

function drawRightPanel(g, state) {
  const { match } = state;
  panel(g, 860, 22, 398, 676);
  label(g, 'SCOREBOARD', 1059, 58, 27, INK, 'center');
  label(g, `${MATCH.ends} ends · ${MATCH.stonesPerEnd} stones each`, 1059, 86, 13.5, DIM, 'center', 400);

  // Ends grid, club-board style.
  const gx = 886, gy = 116, colW = 54, rowH = 46;
  const cols = ['END', '1', '2', '3', '4', 'TOTAL'];
  cols.forEach((c, i) => {
    const x = gx + i * colW + (i === 5 ? 26 : 0);
    label(g, c, x + colW / 2, gy, i === 5 ? 14 : 15, i === 5 ? GOLD : DIM, 'center');
  });
  TEAMS.forEach((team, t) => {
    const y = gy + 24 + t * rowH;
    g.fillStyle = t === 0 ? 'rgba(179,32,46,0.20)' : 'rgba(217,154,22,0.18)';
    roundRect(g, gx - 6, y, colW * 5 + 78, rowH - 6, 8); g.fill();
    drawStone(g, { id: 950 + t, team: t, x: gx + 17, y: y + rowH / 2 - 3, angle: 0.4 });
    label(g, t === 0 ? 'YOU' : 'GOLD', gx + 37, y + rowH / 2 - 3, 12, team.light);
    for (let e = 0; e < MATCH.ends; e++) {
      const x = gx + (e + 1) * colW + colW / 2;
      const played = match.scores[e];
      const current = e === match.end - 1 && !match.finished && state.phase !== 'end' && state.phase !== 'match';
      if (played) label(g, String(played[t]), x, y + rowH / 2 - 3, 24, INK, 'center');
      else label(g, current ? '·' : '–', x, y + rowH / 2 - 3, 22, current ? GOLD : DIM, 'center');
      if (current) {
        g.strokeStyle = 'rgba(233,185,73,0.65)'; g.lineWidth = 1.6;
        roundRect(g, x - 21, y + 4, 42, rowH - 14, 7); g.stroke();
      }
    }
    label(g, String(match.totals[t]), gx + 5 * colW + 26 + colW / 2, y + rowH / 2 - 3, 30, GOLD, 'center');
  });

  // The big running score.
  label(g, 'SCORE', 1059, 272, 15, DIM, 'center');
  label(g, `${match.totals[0]} — ${match.totals[1]}`, 1059, 316, 58, INK, 'center');
  label(g, 'CRIMSON', 968, 352, 14, TEAMS[0].light, 'center');
  label(g, 'GOLD', 1150, 352, 14, TEAMS[1].light, 'center');
  hammerIcon(g, match.hammer === 0 ? 968 : 1150, 380, 0.95);
  label(g, `HAMMER: ${TEAMS[match.hammer].name}`, 1059, 408, 16, GOLD, 'center');

  // Skip's notebook: last events.
  g.strokeStyle = 'rgba(233,185,73,0.4)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(892, 436); g.lineTo(1226, 436); g.stroke();
  label(g, "SKIP'S NOTEBOOK", 892, 458, 13, DIM);
  state.notes.slice(-5).forEach((note, i) => {
    label(g, `• ${note}`, 892, 486 + i * 27, 14.5, i === state.notes.length - 1 ? INK : DIM, 'left', 400);
  });
  label(g, state.audio.muted ? 'Sound off (M)' : 'Granite, brushes & ice — sound on (M)',
    1059, 666, 12.5, DIM, 'center', 400);
}

function drawBanner(g, banner) {
  g.save();
  g.fillStyle = 'rgba(8,12,18,0.55)';
  g.fillRect(0, 0, STAGE.w, STAGE.h);
  panel(g, 340, 262, 600, 196);
  label(g, banner.title, 640, 322, 40, GOLD, 'center');
  label(g, banner.sub, 640, 368, 19, INK, 'center', 400);
  if (banner.foot) label(g, banner.foot, 640, 408, 15, DIM, 'center', 400);
  g.restore();
}

function drawHelp(g) {
  g.save();
  g.fillStyle = 'rgba(8,12,18,0.66)';
  g.fillRect(0, 0, STAGE.w, STAGE.h);
  panel(g, 290, 96, 700, 528);
  label(g, 'HOW TO CURL', 640, 142, 34, GOLD, 'center');
  const rows = [
    ['Aim', 'Mouse over the sheet — dotted line previews the curl'],
    ['Weight', 'Hold, drag back from the stone, release to deliver'],
    ['Turn', 'Q / E (or A / D) — in-turn curls left, out-turn right'],
    ['Keyboard', '← → aim · ↑ ↓ weight · Space delivers'],
    ['Sweep', 'Hold Space / mouse (or wiggle) while your stone runs'],
    ['', 'Sweeping carries it farther and holds it straighter'],
    ['Scoring', 'Closest stone scores; one per stone inside their best'],
    ['Hammer', 'Last stone of the end — passes to who did not score'],
    ['Hog line', 'Stop short of the far hog untouched and it comes off'],
    ['Keys', 'H help · P pause · M mute · R restart match'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 196 + i * 40;
    if (k) label(g, k.toUpperCase(), 352, y, 15, GOLD);
    label(g, v, 496, y, 16.5, INK, 'left', 400);
  });
  label(g, 'Press H or Esc to return to the sheet', 640, 596, 14, DIM, 'center', 400);
  g.restore();
}
