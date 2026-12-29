import { ICE, MOTION, clamp } from './config.js';

export function stone(id, team, x, y) {
  return { id, team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, hit: false };
}

export function launchStone(id, team, { aim, power, spin }) {
  const speed = MOTION.minSpeed + clamp(power, 0, 1) * (MOTION.maxSpeed - MOTION.minSpeed);
  const direction = clamp(aim, -MOTION.maxAim, MOTION.maxAim);
  return {
    ...stone(id, team, ICE.center, ICE.hack),
    vx: speed * Math.sin(direction), vy: -speed * Math.cos(direction),
    spin: clamp(spin, -MOTION.maxSpin, MOTION.maxSpin)
  };
}

export const moving = s => s.vx !== 0 || s.vy !== 0;
export const outOfPlay = s => s.x + ICE.radius < ICE.left || s.x - ICE.radius > ICE.right ||
  s.y + ICE.radius < ICE.back || s.y - ICE.radius > ICE.bottom;
export const shortOfHog = s => !s.hit && s.y + ICE.radius > ICE.hog;

export function slide(s, sweep = 0, dt = MOTION.step) {
  const speed = Math.hypot(s.vx, s.vy);
  if (!speed) return s;
  const brush = clamp(sweep, 0, 1);
  const decel = MOTION.friction * (1 - brush * MOTION.sweepFriction);
  const t = Math.min(dt, speed / decel);
  const endSpeed = Math.max(0, speed - decel * dt);
  // The handle turns the path most strongly in the slow final part of a draw.
  const late = Math.max(0, 1 - speed / 260);
  const turn = s.spin * (0.026 + 0.44 * late * late) * (1 - brush * MOTION.sweepCurl) * t;
  const cos = Math.cos(turn), sin = Math.sin(turn);
  const vx = (s.vx * cos - s.vy * sin) * endSpeed / speed;
  const vy = (s.vx * sin + s.vy * cos) * endSpeed / speed;
  return {
    ...s, vx, vy, x: s.x + (s.vx + vx) * t / 2, y: s.y + (s.vy + vy) * t / 2,
    angle: s.angle + s.spin * t * (0.5 + speed / 210)
  };
}

export function collide(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  if (distance > 2 * ICE.radius) return [a, b];
  const nx = distance ? dx / distance : 1, ny = distance ? dy / distance : 0;
  const shift = (2 * ICE.radius - distance) / 2;
  // Equal masses exchange only the approaching normal velocity.
  const impulse = Math.max(0, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny);
  return [
    { ...a, x: a.x - nx * shift, y: a.y - ny * shift,
      vx: a.vx - impulse * nx, vy: a.vy - impulse * ny, hit: a.hit || impulse > 0 },
    { ...b, x: b.x + nx * shift, y: b.y + ny * shift,
      vx: b.vx + impulse * nx, vy: b.vy + impulse * ny, hit: b.hit || impulse > 0 }
  ];
}

export function stepStones(stones, activeId, brush) {
  const next = stones.map(s => slide(s, s.id === activeId ? brush : 0));
  let impact = 0;
  for (let i = 0; i < next.length; i++) {
    for (let j = i + 1; j < next.length; j++) {
      const a = next[i], b = next[j];
      if (Math.abs(a.x - b.x) > 2 * ICE.radius || Math.abs(a.y - b.y) > 2 * ICE.radius) continue;
      [next[i], next[j]] = collide(a, b);
      impact = Math.max(impact, Math.hypot(a.vx - next[i].vx, a.vy - next[i].vy));
    }
  }
  return { stones: next.filter(s => !outOfPlay(s)), impact };
}

export function predictPath(shot, stones = []) {
  let s = launchStone(-1, 0, shot);
  const points = [s];
  for (let i = 1; moving(s); i++) {
    s = slide(s);
    const stop = outOfPlay(s) || stones.some(b => Math.hypot(b.x - s.x, b.y - s.y) <= 2 * ICE.radius);
    if (stop || !moving(s) || i % 8 === 0) points.push(s);
    if (stop) break;
  }
  return points;
}
