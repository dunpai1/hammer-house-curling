import { VIEW, ICE, MOTION, RUBY, clamp } from './config.js';
import { activeStone, brushIce } from './world.js';
import { controls } from './render.js';

function hitTest(x, y) {
  return Object.keys(controls).find(key => {
    const [left, top, w, h] = controls[key];
    return x >= left && x <= left + w && y >= top && y <= top + h;
  });
}

export function sweepIntensity(s, point, previous) {
  const speed = Math.hypot(s.vx, s.vy);
  if (!speed || !previous) return 0;
  const dx = point.x - s.x, dy = point.y - s.y;
  const ahead = (dx * s.vx + dy * s.vy) / speed;
  const across = Math.abs(dx * s.vy - dy * s.vx) / speed;
  if (ahead < ICE.radius || ahead > 150 || across > 100) return 0;
  const rate = Math.hypot(point.x - previous.x, point.y - previous.y) /
    Math.max(4, point.time - previous.time);
  return clamp((rate - 0.15) / 0.85, 0, 1);
}

function rotate(g, sign) {
  const amount = Math.sign(g.spin) === sign ? Math.abs(g.spin) + 0.5 : 0.5;
  g.spin = sign * (amount > MOTION.maxSpin ? 0.5 : amount);
}

function aimAt(g, p) {
  const angle = Math.atan2(p.x - ICE.center, Math.max(1, ICE.hack - p.y));
  g.aim = clamp(angle, -MOTION.maxAim, MOTION.maxAim);
}

export function attachInput(canvas, current, ui, actions) {
  let previous, drag, chargeSource, oldPower;
  const ready = g => !ui.help && !g.demo && !g.paused && g.phase === 'aim';
  const sweeping = g => !ui.help && !g.demo && !g.paused && g.phase === 'sliding' && g.turn === RUBY;
  function point(e) {
    const box = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - box.left) * VIEW.width / box.width,
      y: (e.clientY - box.top) * VIEW.height / box.height,
      time: e.timeStamp
    };
  }

  function startCharge(g, source) {
    if (g.charging) return;
    chargeSource = source;
    oldPower = g.power;
    g.charging = true;
    g.chargeTime = 0;
  }

  function release(g, source) {
    if (!ready(g) || !g.charging || chargeSource !== source) return;
    if (g.chargeTime < 0.16) g.power = oldPower;
    g.charging = false;
    actions.deliver();
  }

  function cancel() {
    const g = current();
    if (g.charging) g.power = oldPower;
    g.charging = false;
    g.sweepKey = false;
    drag = previous = chargeSource = null;
  }

  function setPower(g, x) {
    g.power = clamp((x - controls.power[0]) / controls.power[2], 0, 1);
  }

  function activate(key, p) {
    const g = current();
    if (key === 'help') { cancel(); ui.help = !ui.help; }
    if (key === 'sound') actions.sound();
    if (key === 'pause') { cancel(); actions.pause(); }
    if (key === 'restart') { cancel(); actions.start(); }
    if (key.startsWith('level')) g.level = Number(key.at(-1));
    if (key === 'primary') {
      if (g.demo || g.finished) actions.start();
      else if (g.paused) actions.pause();
      else if (g.result) actions.next();
      else if (ready(g)) actions.deliver();
      else if (sweeping(g)) { drag = 'brush'; g.sweepKey = true; }
    }
    if (!ready(g)) return;
    if (key === 'left' || key === 'right') rotate(g, key === 'left' ? -1 : 1);
    if (key === 'power') { drag = key; setPower(g, p.x); }
  }

  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    actions.unlock();
    canvas.setPointerCapture(e.pointerId);
    const p = point(e), g = current();
    previous = p;
    if (ui.help) { ui.help = false; return; }
    const key = hitTest(p.x, p.y);
    if (key) { activate(key, p); return; }
    if (p.x >= VIEW.panel || !ready(g)) return;
    if (p.y < ICE.hack - ICE.radius) aimAt(g, p);
    drag = 'ice';
    startCharge(g, 'ice');
  });

  canvas.addEventListener('pointermove', e => {
    if (!e.isPrimary) return;
    const p = point(e), g = current();
    ui.hover = hitTest(p.x, p.y);
    const onIce = p.x >= ICE.left && p.x <= ICE.right;
    canvas.style.cursor = ui.hover || ui.help ? 'pointer' : onIce && ready(g) ? 'crosshair' : 'default';
    if (ready(g)) {
      if (drag === 'power') setPower(g, p.x);
      else if (onIce && p.y < ICE.hack - ICE.radius && !g.charging) aimAt(g, p);
    } else if (sweeping(g)) {
      const s = activeStone(g);
      if (s) brushIce(g, sweepIntensity(s, p, previous));
    }
    previous = p;
  });

  canvas.addEventListener('pointerup', e => {
    if (!e.isPrimary) return;
    if (drag === 'ice') release(current(), 'ice');
    if (drag === 'brush') current().sweepKey = false;
    drag = null;
  });
  canvas.addEventListener('pointercancel', cancel);

  window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const g = current(), k = e.code;
    if (!['Space', 'Enter', 'KeyQ', 'KeyE', 'KeyS', 'ArrowLeft', 'ArrowRight',
      'ArrowUp', 'ArrowDown', 'KeyP', 'Escape', 'KeyH'].includes(k)) return;
    e.preventDefault();
    actions.unlock();
    if (e.repeat && !k.startsWith('Arrow')) return;
    if (k === 'KeyH' || (ui.help && k === 'Escape')) { activate('help'); return; }
    if (ui.help) return;
    if (k === 'KeyP' || k === 'Escape') { activate('pause'); return; }
    if ((k === 'Enter' || k === 'Space') && (g.demo || g.result || g.paused)) {
      activate('primary');
      return;
    }
    if (sweeping(g) && k === 'KeyS') g.sweepKey = true;
    if (!ready(g)) return;
    if (k === 'Enter') actions.deliver();
    if (k === 'Space') startCharge(g, 'space');
    if (k === 'ArrowUp' || k === 'ArrowDown' || (e.shiftKey && k.startsWith('Arrow'))) {
      const dir = k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : 1;
      g.aim = clamp(g.aim + dir * 0.009, -MOTION.maxAim, MOTION.maxAim);
    } else if (!e.repeat) {
      if (k === 'KeyQ' || k === 'ArrowLeft') rotate(g, -1);
      if (k === 'KeyE' || k === 'ArrowRight') rotate(g, 1);
    }
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'Space') release(current(), 'space');
    if (e.code === 'KeyS') current().sweepKey = false;
  });
  window.addEventListener('blur', () => {
    cancel();
    if (!current().paused) actions.pause();
  });
}
