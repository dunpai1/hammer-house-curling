import { AMBER, ICE, MOTION, RUBY, RULES, clamp } from './config.js';
import { launchStone, moving, shortOfHog, stepStones, stone } from './physics.js';
import { scoreEnd, settleEnd, teamToThrow } from './scoring.js';
import { automaticSweep } from './ai.js';

export function createMatch(level = 1) {
  const game = {
    level, end: 1, scores: [0, 0], hammer: AMBER, paused: false, demo: null,
    finished: false, winner: null, nextId: 1, spin: 1
  };
  beginEnd(game);
  return game;
}

function beginEnd(g) {
  g.stones = [];
  g.remaining = [RULES.stones, RULES.stones];
  g.result = null;
  prepareThrow(g);
}

function prepareThrow(g) {
  g.turn = teamToThrow(g.hammer, 2 * RULES.stones - g.remaining[0] - g.remaining[1]);
  g.phase = g.turn === RUBY ? 'aim' : 'thinking';
  g.aim = 0;
  g.power = MOTION.drawPower;
  g.charging = false;
  g.activeId = null;
  g.trail = [];
  g.brush = 0;
  g.sweepKey = false;
  g.elapsed = 0;
  g.aiShot = null;
}

export function advanceEnd(g) {
  if (g.phase !== 'end' || g.demo || g.paused) return;
  g.end++;
  g.hammer = g.nextHammer;
  beginEnd(g);
}

export const activeStone = g => g.stones.find(s => s.id === g.activeId);

export function throwStone(g, shot = g) {
  if (g.demo || g.paused || !['aim', 'thinking'].includes(g.phase) || !g.remaining[g.turn]) return false;
  const s = launchStone(g.nextId++, g.turn, shot);
  g.remaining[g.turn]--;
  g.stones.push(s);
  g.activeId = s.id;
  g.phase = 'sliding';
  g.power = shot.power;
  g.elapsed = 0;
  g.charging = false;
  return true;
}

export function brushIce(g, intensity) {
  if (g.phase === 'sliding' && g.turn === RUBY && !g.paused && !g.demo) {
    g.brush = Math.max(g.brush, clamp(intensity, 0, 1));
  }
}

function finishThrow(g) {
  g.stones = g.stones.filter(s => s.id !== g.activeId || !shortOfHog(s));
  if (g.remaining[RUBY] + g.remaining[AMBER] > 0) {
    prepareThrow(g);
    return;
  }
  g.result = scoreEnd(g.stones);
  Object.assign(g, settleEnd(g, g.result));
  g.phase = g.finished ? 'over' : 'end';
  g.activeId = null;
  g.brush = 0;
  g.trail = [];
}

export function tick(g) {
  if (g.demo || g.paused || g.finished || g.phase === 'end') return 0;
  const dt = MOTION.step;
  g.elapsed += dt;
  if (g.phase === 'aim' && g.charging) {
    g.chargeTime += dt;
    g.power = 1 - Math.abs(1 - (g.chargeTime / MOTION.chargeSeconds) % 2);
  }
  if (g.phase !== 'sliding') return 0;
  if (g.turn === AMBER) g.brush = automaticSweep(g.elapsed - dt);
  else g.brush = g.sweepKey ? 1 : Math.max(0, g.brush - 2.65 * dt);
  const s = activeStone(g);
  if (s && moving(s) && g.brush > 0.03) {
    const last = g.trail.at(-1);
    if (!last || Math.hypot(last.x - s.x, last.y - s.y) >= 2) {
      g.trail.push({ x: s.x, y: s.y, strength: g.brush });
    }
  }
  const step = stepStones(g.stones, g.activeId, g.brush);
  g.stones = step.stones;
  if (!g.stones.some(moving)) finishThrow(g);
  return step.impact;
}

// Frozen examples use the same stones, sweep samples and score calculation as play.
export function createDemo(name) {
  const g = createMatch();
  g.demo = name;
  g.end = 5;
  g.scores = [4, 3];
  const layout = [
    [RUBY, -122, -72, -0.54], [AMBER, 85, -117, 0.4],
    [RUBY, -38, 19, 0.25], [AMBER, 28, -49, -0.63],
    [RUBY, 128, 34, 0.52], [AMBER, -126, 72, -0.28],
    [RUBY, -64, 161, 0.83]
  ];
  if (name === 'score') {
    layout[3] = [AMBER, 64, -80, -0.63];
    layout[4] = [RUBY, 57, 34, 0.52];
  }
  for (const [team, dx, dy, angle] of layout) {
    if ((name === 'aim' || name === 'sweep') && g.stones.length === 6) break;
    g.stones.push({ ...stone(g.nextId++, team, ICE.center + dx, ICE.tee + dy), angle });
    g.remaining[team]--;
  }
  if (name === 'score') {
    g.remaining = [0, 0];
    finishThrow(g);
  } else if (name === 'aim') {
    g.aim = 0.15;
    g.spin = -1;
    g.power = 0.48;
  } else {
    const cover = name === 'cover';
    g.phase = 'sliding';
    g.turn = cover ? AMBER : RUBY;
    g.remaining[g.turn]--;
    g.activeId = g.nextId++;
    g.brush = 0.94;
    g.elapsed = 1.42;
    g.power = 0.52;
    g.spin = -1;
    for (let i = 0; i <= 96; i++) {
      const t = i / 96;
      g.trail.push({
        x: ICE.center + t * (cover ? 47 : 88) + 48 * Math.sin(t * Math.PI),
        y: ICE.hack - (cover ? 322 : 233) * t, strength: Math.min(0.94, 0.2 + t * 2)
      });
    }
    const { x, y } = g.trail.at(-1);
    g.stones.push({ ...stone(g.activeId, g.turn, x, y), vx: -55, vy: -174, spin: -1, angle: -0.38 });
  }
  return g;
}
