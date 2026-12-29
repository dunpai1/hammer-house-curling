import { ICE, RULES, RUBY, AMBER } from './config.js';

export const distanceToButton = s => Math.hypot(s.x - ICE.center, s.y - ICE.tee);
export const inHouse = s => distanceToButton(s) <= ICE.house + ICE.radius;

export function scoreEnd(stones) {
  const ranked = stones.filter(inHouse).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const team = ranked[0]?.team;
  const rival = ranked.find(s => s.team !== team);
  const cutoff = rival ? distanceToButton(rival) : Infinity;
  const scoring = ranked.filter(s => s.team === team && distanceToButton(s) < cutoff - 1e-7);
  return {
    team: scoring.length ? team : null,
    points: scoring.length, ids: scoring.map(s => s.id)
  };
}

export function settleEnd({ end, scores, hammer }, result) {
  const totals = [...scores];
  if (result.points) totals[result.team] += result.points;
  const tied = totals[RUBY] === totals[AMBER];
  const finished = end >= RULES.ends && (!tied || end >= RULES.ends + RULES.extraEnds);
  return {
    scores: totals, nextHammer: result.points ? 1 - result.team : hammer,
    finished, winner: finished && !tied ? Number(totals[AMBER] > totals[RUBY]) : null
  };
}

export const teamToThrow = (hammer, thrown) => thrown % 2 === 0 ? 1 - hammer : hammer;
