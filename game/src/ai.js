import { ICE, MOTION, RULES, clamp } from './config.js';
import { launchStone, moving, slide } from './physics.js';
import { distanceToButton, inHouse, scoreEnd } from './scoring.js';

export const automaticSweep = time => time >= 0.35 && time < 1.25 ? 0.72 : 0;

function pathIsOpen(stones, target) {
  const dx = target.x - ICE.center, dy = target.y - ICE.hack;
  return !stones.some(s => {
    if (s === target) return false;
    const px = s.x - ICE.center, py = s.y - ICE.hack;
    const t = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1);
    return Math.hypot(px - t * dx, py - t * dy) < ICE.radius * 2.15;
  });
}

export function chooseIntent({ stones, turn, remaining }) {
  const leader = scoreEnd(stones).team;
  if (leader === 1 - turn) {
    const exposed = stones.filter(s => s.team === leader && inHouse(s) && pathIsOpen(stones, s))
      .sort((a, b) => distanceToButton(a) - distanceToButton(b))[0];
    if (exposed) return { intent: 'takeout', target: exposed };
  }
  if (leader === turn && remaining[turn] > 1 && remaining[turn] < RULES.stones &&
      !stones.some(s => s.team === turn && !inHouse(s))) {
    const own = stones.find(s => s.id === scoreEnd(stones).ids[0]);
    const guard = { x: ICE.center + (own.x - ICE.center) * 0.56, y: ICE.hog - ICE.radius - 11 };
    if (pathIsOpen(stones, guard)) return { intent: 'guard', target: guard };
  }
  const spots = [0, 54, -54, 98, -98, 146, -146].map(dx => ({
    x: ICE.center + dx, y: ICE.tee + Math.abs(dx) * 0.2
  }));
  return { intent: 'draw', target: spots.find(p => pathIsOpen(stones, p)) || spots[0] };
}

// Rotate a simulated straight delivery onto the target. For a hit, steer by
// the path at contact, keeping enough speed to send the other stone out.
function simulateRange(power, spin, limit) {
  let s = launchStone(0, 0, { power, spin, aim: 0 });
  let range = 0;
  for (let i = 0; moving(s) && range < limit; i++) {
    s = slide(s, automaticSweep(i * MOTION.step));
    range = Math.hypot(s.x - ICE.center, ICE.hack - s.y);
  }
  return { range, angle: Math.atan2(s.x - ICE.center, ICE.hack - s.y) };
}

export function solveShot(target, intent, spin) {
  const dx = target.x - ICE.center, dy = ICE.hack - target.y;
  const distance = Math.hypot(dx, dy);
  const hit = intent === 'takeout';
  let power = 0.88;
  if (!hit) {
    let low = 0, high = 1;
    for (let i = 0; i < 12; i++) {
      power = (low + high) / 2;
      if (simulateRange(power, spin, Infinity).range < distance) low = power;
      else high = power;
    }
  }
  const path = simulateRange(power, spin, hit ? distance : Infinity);
  return { aim: Math.atan2(dx, dy) - path.angle, power, spin };
}

export function planAI(state, random = Math.random) {
  const { intent, target } = chooseIntent(state);
  const spin = (random() < 0.5 ? -1 : 1) * (intent === 'takeout' ? 0.5 : 1);
  const shot = solveShot(target, intent, spin);
  const error = [0.105, 0.048, 0.012][state.level];
  const jitter = () => (random() * 2 - 1) * error;
  return {
    intent, target: { x: target.x, y: target.y }, spin,
    aim: clamp(shot.aim + jitter(), -MOTION.maxAim, MOTION.maxAim),
    power: clamp(shot.power + jitter() * 0.44, 0, 1)
  };
}
