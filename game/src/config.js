export const VIEW = { width: 1280, height: 800, panel: 852 };
export const ICE = {
  left: 48, right: 804, center: 426, tee: 277, house: 212,
  back: 65, hog: 554, hack: 726, bottom: 800, radius: 22
};
export const RULES = { stones: 6, ends: 8, extraEnds: 1 };
export const MOTION = {
  step: 1 / 120, friction: 66, sweepFriction: 0.29, sweepCurl: 0.76,
  minSpeed: 104, maxSpeed: 424, maxAim: 0.94, maxSpin: 1.5,
  drawPower: 0.436, chargeSeconds: 1.65
};
export const RUBY = 0;
export const AMBER = 1;
export const TEAMS = [
  { name: 'Ruby', color: '#ff4859', light: '#ff9491', mid: '#eb213f', dark: '#800b27' },
  { name: 'Amber', color: '#ffbf32', light: '#ffe99b', mid: '#ffb316', dark: '#a34905' }
];
export const COLORS = {
  navy: '#0b192e', white: '#f4faff', muted: '#9eb5cd', mint: '#5ae5d2',
  blue: '#164995', red: '#db2946', ice: '#dceef7'
};
export const LEVELS = ['Easy', 'Club', 'Pro'];
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
