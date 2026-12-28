// Match bookkeeping: ends, hammer, who is counting, and the score.
// Only the team with the shot stone scores — one per stone inside the
// opponent's best. A blank end leaves the hammer where it lies.
import { HOUSE, MATCH } from './config.js';
import { dist } from './rng.js';

export function newMatch() {
  return {
    end: 1,                       // 1..MATCH.ends
    hammer: 1,                    // gold holds last stone in the first end
    thrown: [0, 0],               // stones delivered this end, per team
    scores: [],                   // per finished end: [crimson, gold]
    totals: [0, 0],
    finished: false,
  };
}

export const stonesLeft = (match, team) => MATCH.stonesPerEnd - match.thrown[team];
export const endComplete = (match) =>
  match.thrown[0] >= MATCH.stonesPerEnd && match.thrown[1] >= MATCH.stonesPerEnd;
// The team without the hammer throws first; then they alternate.
export const turnTeam = (match) => {
  const first = 1 - match.hammer;
  const delivered = match.thrown[0] + match.thrown[1];
  return delivered % 2 === 0 ? first : match.hammer;
};
export const isLastStone = (match) =>
  match.thrown[0] + match.thrown[1] === MATCH.stonesPerEnd * 2 - 1;

// Live count: which team is sitting shot, and by how many stones.
export function counting(stones) {
  const live = stones.filter((s) => !s.out)
    .map((s) => ({ stone: s, d: dist(s.x, s.y, HOUSE.x, HOUSE.y) }))
    .filter((e) => e.d <= HOUSE.rings[0] + 16)
    .sort((a, b) => a.d - b.d);
  if (live.length === 0) return { team: -1, count: 0, stones: [] };
  const team = live[0].stone.team;
  const rivalBest = live.find((e) => e.stone.team !== team);
  const mine = live.filter((e) => e.stone.team === team &&
    (!rivalBest || e.d < rivalBest.d));
  return { team, count: mine.length, stones: mine.map((e) => e.stone) };
}

// Close an end: bank the points, pass the hammer to the team that blanked
// on the scoreboard (the one that did not score), or keep it on a blank.
export function settleEnd(match, stones) {
  const result = counting(stones);
  const points = [0, 0];
  if (result.team >= 0) points[result.team] = result.count;
  match.scores.push(points);
  match.totals[0] += points[0];
  match.totals[1] += points[1];
  if (result.team >= 0) match.hammer = 1 - result.team;
  const summary = { ...result, points, end: match.end };
  if (match.end >= MATCH.ends) match.finished = true;
  else { match.end += 1; match.thrown = [0, 0]; }
  return summary;
}

export const matchWinner = (match) =>
  match.totals[0] === match.totals[1] ? -1 : (match.totals[0] > match.totals[1] ? 0 : 1);
