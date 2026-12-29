import { VIEW, ICE, COLORS, TEAMS, LEVELS, RUBY, AMBER, RULES, MOTION } from './config.js';
import { predictPath, moving } from './physics.js';
import { activeStone } from './world.js';

const TAU = Math.PI * 2;
const { center: cx, tee: cy, house: radius } = ICE;
const { white, muted, navy, mint } = COLORS;

function rect(c, x, y, w, h, r, color) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}

function disc(c, x, y, r, color) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = color;
  c.fill();
}

function line(c, x, y, xx, yy, color, width = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(xx, yy);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function label(c, text, x, y, size, color, weight = 700, align = 'left', italic = false) {
  c.font = (italic ? 'italic ' : '') + weight + ' ' + size + 'px Arial, sans-serif';
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(text, x, y);
}

function gradient(c, x, y, xx, yy, colors) {
  const fill = c.createLinearGradient(x, y, xx, yy);
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
  return fill;
}

function drawHouse(c) {
  const rings = [
    [1, ['#2260b2', COLORS.blue, '#123d82']],
    [0.738, ['#f9ffff', '#e6f2fa']],
    [0.49, ['#f64251', COLORS.red, '#c71c3d']],
    [0.244, ['#ffffff', '#f0f7fc']]
  ];
  for (const [fraction, colors] of rings) {
    const r = radius * fraction;
    disc(c, cx, cy, r, gradient(c, cx - r, cy - r, cx + r, cy + r, colors));
    c.strokeStyle = '#14376626';
    c.lineWidth = 1.5;
    c.stroke();
  }
  line(c, ICE.left, cy, ICE.right, cy, '#193e6e88', 1.6);
  line(c, cx, 0, cx, ICE.bottom, '#274e7f8a', 1.6);
  disc(c, cx, cy, 6, '#153767');
  disc(c, cx, cy, 2.2, white);
}

function textureIce(c) {
  let seed = 142;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 19000; i++) {
    c.fillStyle = i % 3 ? '#ffffff52' : '#174c7321';
    c.fillRect(rand() * VIEW.panel, rand() * 800, 0.4 + rand() * 1.2, 0.5 + rand());
  }
  for (let i = 0; i < 1450; i++) {
    const x = rand() * VIEW.panel, y = rand() * 800;
    const length = 15 + rand() * 100, a = rand() * TAU;
    line(c, x, y, x + Math.cos(a) * length, y + Math.sin(a) * length,
      i % 4 ? '#ffffff38' : '#0c538315', 0.25 + rand() * 0.65);
  }
  for (const x of [100, 162, 531, 566, 880, 952, 1016]) {
    line(c, x, 0, x - 460, 800, '#ffffff10', x % 2 ? 90 : 29);
  }
}

function drawIce(c) {
  rect(c, 0, 0, VIEW.panel, 800, 0, gradient(c, 0, 0, VIEW.panel, 0,
    ['#accedf', COLORS.ice, '#eef9fd', COLORS.ice, '#accedf']));
  line(c, ICE.left, ICE.back, ICE.right, ICE.back, '#365e85bc', 2.4);
  drawHouse(c);
  line(c, ICE.left, ICE.hog, ICE.right, ICE.hog, '#c8314d', 10);
  for (const [y, name] of [[ICE.back, 'BACK LINE'], [cy, 'TEE LINE'], [ICE.hog - 4, 'HOG LINE']]) {
    label(c, name, 67, y - 14, 12, '#365777c2', 800);
    for (let i = 0; i < 3; i++) line(c, 755 + 9 * i, y - 10, 761 + 9 * i, y - 20, '#36577788', 4);
  }
  for (const side of [-1, 1]) {
    const x = cx + side * 239;
    for (let i = 0; i < 3; i++) {
      const y = 648 + 24 * i;
      line(c, x - 24, y, x + 1, y - 13, '#396a921a', 7);
      line(c, x + 24, y, x - 1, y - 13, '#396a921a', 7);
    }
    line(c, cx + side * 310, ICE.hack, cx + side * 48, ICE.hack, '#36618444', 1.5);
  }
  textureIce(c);
  for (const side of [0, 1]) {
    c.save();
    if (side) { c.translate(VIEW.panel, 0); c.scale(-1, 1); }
    rect(c, 0, 0, 28, 800, 0, '#102640');
    rect(c, 20, 0, 8, 800, 0, '#284865');
    rect(c, 28, 0, 16, 800, 0, gradient(c, 28, 0, 44, 0, ['#718caa', '#fbffff', '#a2bfd7']));
    rect(c, 44, 0, 4, 800, 0, '#244970');
    rect(c, 48, 0, 28, 800, 0, gradient(c, 48, 0, 76, 0, ['#20416b38', '#214b7100']));
    for (let y = 7; y < 800; y += 10) line(c, y % 50 === 7 ? 7 : 13, y, 19, y, '#7298b980', 1.4);
    for (const y of [ICE.back, cy, ICE.hog]) {
      rect(c, 2, y - 5, 42, 10, 1, y === ICE.hog ? '#f84258' : '#f4faff');
    }
    const x = cx - 34;
    rect(c, x, 745, 30, 31, 5, '#10213735');
    rect(c, x, 742, 30, 30, 5, '#566e84');
    rect(c, x + 2, 743, 26, 25, 4, '#172c41');
    for (let i = 1; i <= 4; i++) line(c, x + 5, 744 + i * 5, x + 25, 744 + i * 5, '#425970', 2);
    c.restore();
  }
}

function drawStone(c, x, y, team, angle, size = ICE.radius) {
  const t = TEAMS[team];
  c.save();
  c.translate(x, y);
  c.scale(size / 22, size / 22);
  c.shadowBlur = 8;
  c.shadowColor = '#00133080';
  c.shadowOffsetY = 4;
  disc(c, 0, 1, 22, '#122139');
  c.shadowColor = 'transparent';
  disc(c, 0, -0.7, 21.7, gradient(c, -15, -18, 13, 19,
    ['#f6fcff', '#a3b6c8', '#62778d', '#364964', '#92a4b4']));
  disc(c, 0, -1.6, 18.5, '#213751');
  disc(c, 0, -2.6, 17.5, gradient(c, -8, -20, 6, 16, [t.light, t.mid, t.dark]));
  disc(c, 0, -3.2, 14.7, gradient(c, 0, -17, 0, 12, [t.color, t.mid]));
  c.translate(0, -3);
  c.rotate(angle);
  rect(c, -14, -2, 28, 10, 5, '#24091866');
  rect(c, -15, -6, 30, 11, 5, t.dark);
  rect(c, -14.5, -7, 29, 10, 5, gradient(c, 0, -7, 0, 3, [t.light, t.color, t.mid]));
  rect(c, -11, -6.5, 22, 2.2, 1, '#ffffffbd');
  c.restore();
}

function drawBroom(c, s) {
  c.save();
  c.translate(s.x, s.y);
  c.rotate(Math.atan2(s.vx, -s.vy));
  c.translate(0, -43);
  c.rotate(0.14 * Math.sin(s.y * 0.16));
  c.shadowColor = '#13274166';
  c.shadowBlur = 5;
  c.shadowOffsetY = 3;
  rect(c, -31, -8, 62, 17, 5, '#12334d');
  c.shadowColor = 'transparent';
  rect(c, -29, -6, 58, 12, 4, '#34d8da');
  for (let x = -25; x <= 25; x += 5) line(c, x, -4, x, 5, '#107991', 2);
  rect(c, -22, -5, 44, 6, 3, '#113a59');
  c.lineCap = 'round';
  line(c, 0, 0, 63, 61, '#0c243c', 9);
  line(c, 1, -1, 62, 58, '#b0d9df', 3);
  line(c, 45, 43, 63, 61, '#0d3650', 10);
  line(c, 42, 40, 44, 42, mint, 9);
  disc(c, 0, 0, 6, '#19334c');
  disc(c, 0, 0, 3, white);
  c.restore();
}

function drawBrushTrail(c, trail) {
  c.save();
  c.lineCap = 'round';
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i];
    if (Math.hypot(a.x - b.x, a.y - b.y) > 10) continue;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const nx = -Math.sin(angle), ny = Math.cos(angle);
    c.globalAlpha = 0.16 + 0.84 * b.strength;
    line(c, a.x, a.y, b.x, b.y, '#03b8d31c', 51);
    line(c, a.x, a.y, b.x, b.y, '#e5ffff42', 25);
    for (const d of [-22, -15, 13, 22]) {
      line(c, a.x + nx * d, a.y + ny * d, b.x + nx * d, b.y + ny * d, '#fffefada', 1.65);
    }
    if (i % 3 === 0) {
      const w = 29 + 6 * Math.cos(i * 1.3), tilt = Math.sin(i * 0.52) * 11;
      line(c, b.x - nx * w, b.y - ny * w - tilt, b.x + nx * w, b.y + ny * w + tilt, '#f7ffffbc', 2.8);
    }
    if (i % 4 === 0) {
      const shift = Math.sin(i * 127) * 55;
      disc(c, b.x + shift, b.y, i % 12 ? 2 : 3.5, '#ffffffeb');
      disc(c, b.x - shift, b.y + 4, 1.8, '#08bdd8da');
    }
  }
  c.restore();
}

function drawAim(c, g) {
  const path = predictPath(g, g.stones);
  const end = path.at(-1);
  c.save();
  c.setLineDash([10, 9]);
  c.lineCap = 'round';
  c.beginPath();
  for (const s of path) c.lineTo(s.x, s.y);
  c.lineWidth = 5.5;
  c.strokeStyle = '#ffffffdb';
  c.stroke();
  c.lineWidth = 2.8;
  c.strokeStyle = '#113c65';
  c.stroke();
  c.setLineDash([]);
  disc(c, end.x, end.y, ICE.radius, '#ffffff70');
  c.strokeStyle = '#102e56';
  c.lineWidth = 2.5;
  c.stroke();
  disc(c, end.x, end.y, 4, TEAMS[g.turn].mid);
  c.restore();
  drawStone(c, cx, ICE.hack, g.turn, g.spin * 0.35);
}

function drawSheet(c, g, ice) {
  c.drawImage(ice, 0, 0);
  c.save();
  c.beginPath();
  c.rect(ICE.left, 0, ICE.right - ICE.left, ICE.bottom);
  c.clip();
  drawBrushTrail(c, g.trail);
  if (g.phase === 'aim') drawAim(c, g);
  for (const s of g.stones) {
    if (g.result?.ids.includes(s.id)) {
      disc(c, s.x, s.y, ICE.radius + 8, '#fff39a90');
      c.strokeStyle = '#ffda5e';
      c.lineWidth = 3;
      c.stroke();
    }
    drawStone(c, s.x, s.y, s.team, s.angle);
  }
  const active = activeStone(g);
  if (active && moving(active) && g.brush > 0.1) drawBroom(c, active);
  c.restore();
}

const panelX = VIEW.panel + 24;
const panelW = VIEW.width - panelX - 24;
export const controls = {
  power: [896, 432, 340, 34],
  left: [1028, 486, 98, 40], right: [1136, 486, 100, 40],
  level0: [973, 554, 91, 41], level1: [1068, 554, 91, 41], level2: [1163, 554, 93, 41],
  primary: [panelX, 614, panelW, 61],
  restart: [panelX, 689, 120, 43], pause: [1006, 689, 120, 43], sound: [1136, 689, 120, 43],
  help: [1142, 748, 114, 38]
};

function drawLogo(c) {
  c.save();
  c.translate(882, 48);
  c.transform(1, 0, -0.23, 1, 0, 0);
  rect(c, 17, -25, 37, 8, 4, '#ff495c');
  rect(c, 42, -21, 11, 11, 3, '#ff495c');
  rect(c, 8, -13, 56, 26, 12, white);
  rect(c, 13, 17, 44, 7, 3, '#ff495c');
  line(c, 4, -4, 42, -4, navy, 4);
  line(c, 0, 5, 32, 5, navy, 4);
  c.restore();
  label(c, 'HAMMER HOUSE', 963, 39, 32, white, 900, 'left', true);
  label(c, 'C U R L I N G', 965, 70, 16, '#ff6472', 900, 'left', true);
  line(c, 1098, 70, 1249, 70, '#46536b', 2);
}

function drawHammer(c, x, y) {
  c.save();
  c.translate(x, y);
  c.rotate(0.65);
  rect(c, -2, -3, 4, 13, 1, '#ffd16a');
  rect(c, -8, -8, 16, 7, 1, '#ffd16a');
  c.restore();
}

function drawScoreboard(c, g) {
  rect(c, panelX, 100, panelW, 244, 17, '#192e48');
  rect(c, panelX, 100, panelW, 55, [17, 17, 0, 0], '#233b57');
  const extra = g.end > RULES.ends;
  label(c, extra ? 'EXTRA END' : 'END', 896, 128, 15, '#c9d9ea', 800);
  if (!extra) {
    label(c, String(g.end), 943, 128, 26, white, 900);
    label(c, '/ ' + RULES.ends, 965, 129, 17, '#b6c9db');
  }
  for (let i = 0; i < RULES.ends; i++) {
    rect(c, 1005 + i * 17, 124, 13, 7, 2, i === g.end - 1 ? mint : i < g.end ? '#b6cde4' : '#49627b');
  }
  label(c, 'SCORE', 1236, 128, 14, '#c9d9ea', 800, 'right');
  line(c, 896, 249, 1236, 249, '#334961', 1.5);
  for (const [id, team] of TEAMS.entries()) {
    const y = 202 + 94 * id;
    rect(c, panelX, y - 25, 4, 50, 2, team.color);
    drawStone(c, 916, y, id, -0.29, 22);
    label(c, team.name, 952, y - 14, 24, white, 800);
    if (id === g.hammer) {
      rect(c, 1044, y - 26, 102, 25, 6, '#423c36');
      drawHammer(c, 1059, y - 14);
      label(c, 'HAMMER', 1074, y - 13, 13, '#ffcf62', 800);
    }
    for (let i = 0; i < RULES.stones; i++) {
      const x = 954 + i * 25;
      const color = i < g.remaining[id] ? team.color : '#405773';
      rect(c, x + 5, y + 9, 10, 3, 1.5, color);
      rect(c, x, y + 13, 19, 10, 4, color);
      line(c, x, y + 20, x + 19, y + 20, '#192e4877', 1.6);
    }
    label(c, String(g.scores[id]), 1208, y + 2, 60, team.color, 900, 'center');
  }
}

function status(g) {
  if (g.paused) return 'Play paused';
  if (g.phase === 'over') return 'Match complete';
  if (g.phase === 'end') return 'End complete';
  if (g.phase === 'aim') return g.charging ? 'Release to throw' : 'Your turn  /  Aim';
  if (g.phase === 'thinking') return 'Amber lining up';
  if (g.turn === AMBER) return g.brush > 0.1 ? 'Amber sweeping' : 'Amber in play';
  return g.brush > 0.1 ? 'Sweeping' : 'Sweep ahead of the stone';
}

function button(c, ui, key, text, selected = false, disabled = false) {
  const [x, y, w, h] = controls[key];
  const hovered = key === ui.hover && !disabled;
  const main = key === 'primary' && !disabled;
  const color = main ? gradient(c, x, y, x, y + h, hovered ?
    ['#ff6975', '#f43854'] : ['#ff4e61', '#df2545']) :
    selected ? '#365879' : hovered ? '#334d69' : '#203750';
  rect(c, x, y, w, h, main ? 14 : 9, color);
  if (selected) {
    c.strokeStyle = mint;
    c.lineWidth = 1.5;
    c.stroke();
  }
  label(c, text, x + w / 2, y + h / 2 + 1, main ? 21 : 15,
    disabled ? '#8da2b9' : selected ? mint : white, 800, 'center');
}

function drawDelivery(c, g, ui) {
  rect(c, panelX, 358, panelW, 181, 16, '#162b44');
  disc(c, 902, 386, 6.5, TEAMS[g.turn].color);
  label(c, status(g), 919, 387, 20, white, 800);
  const spin = g.aiShot?.spin ?? g.spin;
  const power = g.aiShot?.power ?? g.power;
  label(c, 'POWER', 896, 425, 14, muted);
  label(c, Math.round(power * 100) + '%', 1236, 425, 18, white, 800, 'right');
  rect(c, 896, 441, 340, 15, 7.5, '#071a30');
  rect(c, 896, 441, 340 * power, 15, 7.5,
    gradient(c, 896, 0, 1236, 0, ['#29c3c5', '#6cebd1', '#ffc148', '#ff5061']));
  const mark = 896 + MOTION.drawPower * 340;
  line(c, mark, 438, mark, 459, '#fbffff', 2);
  label(c, 'DRAW', mark, 470, 11, muted, 700, 'center');
  label(c, 'TAKEOUT', 1204, 470, 11, muted, 700, 'center');
  label(c, 'CURL', 896, 507, 14, muted);
  for (let i = 0; i < 3; i++) {
    rect(c, 949 + i * 15, 513 - 5 * i, 10, 7 + 5 * i, 2, i < Math.abs(spin) * 2 ? mint : '#415a75');
  }
  button(c, ui, 'left', '↶  Left', spin < 0);
  button(c, ui, 'right', 'Right  ↷', spin > 0);
}

function drawPanel(c, g, ui) {
  rect(c, VIEW.panel, 0, VIEW.width - VIEW.panel, VIEW.height, 0,
    gradient(c, VIEW.panel, 0, VIEW.width, 800, ['#10213a', '#081629']));
  drawLogo(c);
  drawScoreboard(c, g);
  drawDelivery(c, g, ui);
  label(c, 'AI LEVEL', panelX, 575, 15, muted, 800);
  LEVELS.forEach((level, i) => button(c, ui, 'level' + i, level, g.level === i));
  const cpu = g.turn === AMBER && !g.result && !g.demo && !g.paused;
  const primary = g.demo ? '▶   START MATCH' : g.paused ? 'RESUME' : g.finished ? 'PLAY AGAIN' :
    g.result ? 'NEXT END   →' : cpu ? 'AMBER’S TURN' : g.phase === 'sliding' ? 'HOLD TO SWEEP' : 'DELIVER STONE   ↑';
  button(c, ui, 'primary', primary, false, cpu);
  button(c, ui, 'restart', 'Restart');
  button(c, ui, 'pause', g.paused ? 'Resume' : 'Pause', false, !!(g.demo || g.result));
  button(c, ui, 'sound', ui.sound ? 'Sound on' : 'Sound off');
  button(c, ui, 'help', 'How to play', ui.help);
  label(c, 'SPACE  Charge     Q / E  Curl', panelX, 758, 14, '#c5d6e6');
  label(c, 'S  Sweep     ↑ / ↓  Fine aim', panelX, 781, 14, '#c5d6e6');
}

function drawBanner(c, title, detail, color) {
  rect(c, cx - 244, 591, 488, 99, 16, '#0c2038f5');
  rect(c, cx - 218, 613, 5, 55, 2, color);
  label(c, title, cx, 626, 29, white, 900, 'center');
  label(c, detail, cx, 663, 17, color, 700, 'center');
}

function drawHelp(c) {
  rect(c, 91, 104, 670, 589, 24, '#0b1a30fa');
  label(c, 'HOW TO PLAY', 128, 154, 31, white, 900, 'left', true);
  const lines = [
    'You play Ruby. Amber throws last in the opening end.',
    'Aim with the pointer or ↑ / ↓. Q / E or ← / → adjust curl.',
    'Hold on the ice or hold Space to charge. Release to shoot.',
    'Tap the power bar to set weight. Tap ice to aim and throw,',
    'or use Enter to deliver. Try 44% for a draw, 80% for a hit.',
    'Sweep quickly across the ice ahead of your moving stone',
    'or hold S. Sweeping adds distance and reduces curl.',
    'Each side throws 6 stones per end. A stone must fully pass',
    'the hog line unless it hits another stone. Stones entirely',
    'past the back or side lines leave play. Guards are fair game.',
    'Only stones touching the house can score. Count one for',
    'each stone closer than the nearest rival. The other team',
    'gets last throw (hammer). A blank end keeps the hammer.',
    '8 ends, then one extra if tied. A second tie is a draw.'
  ];
  lines.forEach((t, i) => label(c, t, 128, 203 + 30 * i, 18, '#d6e5f4', 500));
  label(c, 'Tap to close   /   Esc', cx, 651, 17, mint, 700, 'center');
}

export function createRenderer(canvas) {
  const c = canvas.getContext('2d');
  const ice = document.createElement('canvas');
  ice.width = VIEW.panel;
  ice.height = VIEW.height;
  drawIce(ice.getContext('2d'));
  return (g, ui) => {
    drawSheet(c, g, ice);
    drawPanel(c, g, ui);
    if (g.paused) drawBanner(c, 'Paused', 'Press P to resume', mint);
    if (g.result) {
      const { team, points } = g.result;
      const result = points ? TEAMS[team].name + ' scores ' + points + (points === 1 ? ' point' : ' points') : 'Blank end';
      const next = TEAMS[g.nextHammer].name + ' has the hammer next end';
      const final = g.winner === null ? 'Match drawn' : TEAMS[g.winner].name + ' wins the match';
      drawBanner(c, result, g.finished ? final : next, points ? TEAMS[team].color : mint);
    }
    if (ui.help) drawHelp(c);
  };
}
