import assert from 'node:assert/strict';
import { ICE, RUBY, AMBER, MOTION, RULES } from '../game/src/config.js';
import { collide, launchStone, moving, outOfPlay, predictPath, shortOfHog, slide, stone } from '../game/src/physics.js';
import { inHouse, scoreEnd, settleEnd, teamToThrow } from '../game/src/scoring.js';
import { createDemo, createMatch, activeStone, advanceEnd, throwStone, tick } from '../game/src/world.js';
import { chooseIntent, planAI } from '../game/src/ai.js';
import { sweepIntensity } from '../game/src/input.js';

let count = 0;
function test(name, fn) {
  fn();
  console.log('ok ' + ++count + ' - ' + name);
}
const near = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) <= tolerance, a + ' ≠ ' + b);
const at = (id, team, dx, dy = 0) => stone(id, team, ICE.center + dx, ICE.tee + dy);
const draw = { aim: 0, spin: 0, power: MOTION.drawPower };
const miss = { ...draw, power: 0 };
const blank = { team: null, points: 0, ids: [] };
function play(g, shot) {
  assert.equal(throwStone(g, shot), true);
  for (let i = 0; g.phase === 'sliding' && i < 1600; i++) tick(g);
  assert.notEqual(g.phase, 'sliding', 'delivery must settle');
}

test('elastic collision conserves momentum and energy', () => {
  const a = { ...at(1, RUBY, 0), vx: 85, vy: 45 };
  const b = { ...at(2, AMBER, 30, 30), vx: -35, vy: 5 };
  const [x, y] = collide(a, b);
  const energy = s => s.vx ** 2 + s.vy ** 2;
  near(x.vx + y.vx, a.vx + b.vx);
  near(x.vy + y.vy, a.vy + b.vy);
  near(energy(x) + energy(y), energy(a) + energy(b));
  near(Math.hypot(x.x - y.x, x.y - y.y), ICE.radius * 2);
  assert.ok(x.hit && y.hit);
  assert.equal(a.hit, false);
  const [u, v] = collide({ ...x, vx: -15, vy: 0 }, { ...y, vx: 15, vy: 0 });
  near(u.vx, -15);
  near(v.vx, 15);
});

test('opposite curls mirror each other, straight draw stops at button', () => {
  const stop = spin => predictPath({ ...draw, spin }).at(-1);
  assert.ok(stop(-1).x < ICE.center - 30 && stop(1).x > ICE.center + 30);
  near(stop(-1).x + stop(1).x, ICE.center * 2);
  near(stop(0).y, ICE.tee, 1);
  assert.ok(!moving(stop(0)));
  const turn = speed => {
    const s = slide({ ...at(1, RUBY, 0), vy: -speed, spin: 1 });
    return Math.atan2(s.vx, -s.vy);
  };
  assert.ok(turn(50) > turn(230));
});

test('sweeping reduces friction and curl in proportion to intensity', () => {
  const s = launchStone(1, RUBY, { ...draw, spin: 1, power: 0.3 });
  const samples = [0, 0.5, 1].map(brush => {
    let cur = s;
    for (let i = 0; i < 180; i++) cur = slide(cur, brush);
    return cur;
  });
  const [dry, some, full] = samples;
  assert.ok(dry.y > some.y && some.y > full.y);
  assert.ok(dry.x > some.x && some.x > full.x);
  assert.ok(Math.hypot(full.vx, full.vy) > Math.hypot(dry.vx, dry.vy));
});

test('pointer sweeping requires speed and position ahead of the stone', () => {
  const s = launchStone(1, RUBY, draw);
  const prev = { x: s.x - 50, y: s.y - 50, time: 0 };
  assert.equal(sweepIntensity(s, { x: s.x, y: prev.y, time: 20 }, prev), 1);
  assert.equal(sweepIntensity(s, { x: s.x, y: s.y + 50, time: 20 }, prev), 0);
  assert.equal(sweepIntensity(s, { x: s.x, y: prev.y, time: 500 }, prev), 0);
});

test('hog line, collision exception and complete exit at every boundary', () => {
  const g = createMatch();
  play(g, miss);
  assert.equal(g.stones.length, 0);
  const short = stone(9, RUBY, ICE.center, ICE.hog - ICE.radius + 1);
  assert.ok(shortOfHog(short));
  assert.ok(!shortOfHog({ ...short, hit: true }));
  assert.ok(!shortOfHog({ ...short, y: short.y - 1 }));
  for (const [key, edge, sign] of [['x', ICE.left, -1], ['x', ICE.right, 1],
    ['y', ICE.back, -1], ['y', ICE.bottom, 1]]) {
    assert.ok(!outOfPlay({ ...short, [key]: edge + sign * ICE.radius }));
    assert.ok(outOfPlay({ ...short, [key]: edge + sign * (ICE.radius + 1) }));
  }
});

test('takeout ejects the rival and leaves the shooter in play', () => {
  const g = createMatch();
  g.stones = [at(90, AMBER, 0)];
  play(g, { ...draw, power: 0.86 });
  assert.deepEqual(g.stones.map(s => s.team), [RUBY]);
  assert.ok(g.stones[0].hit && inHouse(g.stones[0]));
});

test('only closer stones score, including a stone touching the house', () => {
  const group = [at(1, AMBER, 57), at(2, RUBY, 7), at(3, RUBY, 56), at(4, RUBY, 60)];
  assert.deepEqual(scoreEnd(group), { team: RUBY, points: 2, ids: [2, 3] });
  const edge = ICE.house + ICE.radius;
  assert.equal(scoreEnd([at(1, AMBER, edge)]).points, 1);
  assert.deepEqual(scoreEnd([at(1, AMBER, edge + 0.1)]), blank);
  assert.deepEqual(scoreEnd([at(1, AMBER, 30), at(2, RUBY, -30)]), blank);
  assert.deepEqual(scoreEnd([]), blank);
});

test('scoring side leads next end, blank keeps hammer', () => {
  const g = createMatch();
  for (const team of [RUBY, AMBER]) {
    const settled = settleEnd(g, { team, points: 2 });
    assert.equal(settled.nextHammer, 1 - team);
    assert.equal(settled.scores[team], 2);
    assert.equal(teamToThrow(settled.nextHammer, 0), team);
    assert.equal(teamToThrow(settled.nextHammer, 11), 1 - team);
  }
  assert.equal(settleEnd(g, blank).nextHammer, g.hammer);
});

test('12 deliveries alternate, end waits, hammer rotates on actual score', () => {
  const g = createMatch();
  for (let i = 0; i < 12; i++) {
    assert.equal(g.turn, i % 2);
    play(g, i === 11 ? draw : miss);
  }
  assert.deepEqual(g.remaining, [0, 0]);
  assert.deepEqual(g.scores, [0, 1]);
  assert.equal(g.phase, 'end');
  assert.equal(throwStone(g, draw), false);
  advanceEnd(g);
  assert.equal(g.end, 2);
  assert.equal(g.turn, AMBER);
  assert.equal(g.hammer, RUBY);
  assert.equal(g.stones.length, 0);
});

test('regulation win, one extra end, tied finish and extra-end win', () => {
  const g = createMatch();
  const win = { team: RUBY, points: 1 };
  assert.equal(settleEnd({ ...g, end: 8 }, win).winner, RUBY);
  for (let end = 1; end <= 8; end++) {
    for (let i = 0; i < 12; i++) play(g, miss);
    assert.equal(g.finished, false);
    advanceEnd(g);
  }
  assert.equal(g.end, RULES.ends + 1);
  assert.equal(settleEnd(g, blank).finished, true);
  assert.equal(settleEnd(g, blank).winner, null);
  for (let i = 0; i < 12; i++) play(g, i === 0 ? draw : miss);
  assert.equal(g.phase, 'over');
  assert.equal(g.winner, RUBY);
});

function aiPosition(stones = []) {
  const g = createMatch(2);
  g.turn = AMBER;
  g.phase = 'thinking';
  g.stones = stones;
  g.remaining = [4, 5];
  return g;
}

test('AI draws to button, guards a lead and takes out an exposed rival', () => {
  const g = aiPosition();
  const shot = planAI(g, () => 0.5);
  assert.equal(shot.intent, 'draw');
  play(g, shot);
  near(g.stones[0].x, ICE.center, 1);
  near(g.stones[0].y, ICE.tee, 1);
  const guard = aiPosition([at(20, AMBER, 0)]);
  assert.equal(chooseIntent(guard).intent, 'guard');
  play(guard, planAI(guard, () => 0.5));
  assert.equal(guard.stones.length, 2);
  assert.ok(!inHouse(guard.stones[1]) && !shortOfHog(guard.stones[1]));
  const hit = aiPosition([at(21, RUBY, -60)]);
  assert.equal(chooseIntent(hit).intent, 'takeout');
  play(hit, planAI(hit, () => 0.5));
  assert.ok(!hit.stones.some(s => s.team === RUBY));
});

test('AI targets and deliveries stay legal across all three error ranges', () => {
  const g = aiPosition();
  const errors = [];
  for (g.level = 0; g.level < 3; g.level++) {
    for (const n of [0, 0.25, 0.5, 0.75, 1]) {
      const shot = planAI(g, () => n);
      assert.ok(shot.power >= 0 && shot.power <= 1 && Math.abs(shot.aim) <= MOTION.maxAim);
      assert.ok(!outOfPlay(shot.target) && !shortOfHog(shot.target));
      const testGame = aiPosition();
      play(testGame, shot);
      assert.ok(testGame.stones.length === 1 && inHouse(testGame.stones[0]));
    }
    errors.push(Math.abs(planAI(g, () => 1).power - planAI(g, () => 0.5).power));
  }
  assert.ok(errors[0] > errors[1] && errors[1] > errors[2]);
});

test('AI sweeping creates a trail and pause freezes motion', () => {
  const g = aiPosition();
  throwStone(g, planAI(g, () => 0.5));
  for (let i = 0; i < 100; i++) tick(g);
  assert.ok(g.trail.length > 12 && g.brush > 0);
  g.paused = true;
  const snapshot = structuredClone(g);
  tick(g);
  assert.deepEqual(g, snapshot);
});

test('all four demo states are deterministic, populated and frozen', () => {
  for (const name of ['cover', 'aim', 'sweep', 'score']) {
    const g = createDemo(name);
    for (let i = 0; i < 30; i++) tick(g);
    assert.deepEqual(g, createDemo(name));
    assert.equal(g.end, 5);
    assert.equal(g.hammer, AMBER);
    assert.ok(g.stones.filter(inHouse).length >= 6);
    assert.equal(new Set(g.stones.map(s => s.team)).size, 2);
    if (name === 'cover') assert.deepEqual(g.scores, [4, 3]);
    if (name === 'cover' || name === 'sweep') {
      assert.ok(moving(activeStone(g)) && g.brush > 0 && g.trail.length > 10);
    }
    if (name === 'aim') assert.ok(g.phase === 'aim' && g.power > 0 && g.spin && predictPath(g, g.stones).length > 5);
    if (name === 'score') {
      assert.equal(g.phase, 'end');
      assert.deepEqual(g.result, { team: RUBY, points: 2, ids: [3, 5] });
      assert.deepEqual(g.scores, [6, 3]);
    }
  }
});

console.log(count + ' tests passed');
