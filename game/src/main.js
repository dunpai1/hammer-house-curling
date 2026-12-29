import { MOTION } from './config.js';
import { createMatch, createDemo, advanceEnd, throwStone, tick, activeStone } from './world.js';
import { planAI } from './ai.js';
import { createRenderer } from './render.js';
import { attachInput } from './input.js';
import { createAudio } from './audio.js';

const canvas = document.querySelector('#rink');
const render = createRenderer(canvas);
const audio = createAudio();
const ui = { sound: audio.enabled, help: false, hover: null };
let game, lastTime, accumulator = 0;

function loadDemo() {
  const name = new URLSearchParams(location.hash.slice(1)).get('demo');
  game = createDemo(['cover', 'aim', 'sweep', 'score'].includes(name) ? name : 'cover');
  ui.help = false;
  accumulator = 0;
}

function deliver(shot) {
  if (throwStone(game, shot)) audio.release();
}

attachInput(canvas, () => game, ui, {
  unlock: audio.unlock,
  start() { game = createMatch(game.level); accumulator = 0; },
  deliver,
  next() { advanceEnd(game); },
  pause() {
    if (!game.demo && !game.result) game.paused = !game.paused;
  },
  sound() { audio.toggle(); ui.sound = audio.enabled; }
});

function simulate() {
  if (game.phase === 'thinking') {
    game.aiShot ??= planAI(game);
    if (game.elapsed >= 1.05) deliver(game.aiShot);
  }
  const impact = tick(game);
  if (impact > 8) audio.collision(impact);
  if (game.result) audio.score();
}

function frame(now) {
  const delta = Math.min(0.1, (now - (lastTime ?? now)) / 1000);
  lastTime = now;
  const running = !game.paused && !game.demo && !ui.help && !game.result;
  if (running) {
    accumulator += delta;
    while (accumulator >= MOTION.step && !game.result) {
      simulate();
      accumulator -= MOTION.step;
    }
  }
  const s = running && activeStone(game);
  audio.ice(s ? Math.hypot(s.vx, s.vy) : 0, game.brush);
  render(game, ui);
  requestAnimationFrame(frame);
}

window.addEventListener('hashchange', loadDemo);
loadDemo();
requestAnimationFrame(frame);
