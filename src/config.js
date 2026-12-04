export const W = 2800;
export const H = 2000;
export const HR = [500, 1500];
export const VR = [500, 1400, 2300];
export const PXM = 9;
export const S = 1 / PXM;
export const toMph = v => Math.abs(v) * 2.237 / PXM;
export const mph2px = m => m * PXM / 2.237;

export const INTER = [];
for (const y of HR) for (const x of VR) INTER.push({ id: INTER.length, x, y, type: y === 500 ? 'stop' : 'light', offset: 0 });
export const DEF_OFF = [0, 0, 0, 0, 5, 10];

export const approaches = I => [
  { axis: 'EW', x: I.x - 64, y: I.y + 64, fx: -1, fy: 0, ax: 0, ay: -1, line: { x: I.x - 56, y: I.y, w: 4, h: 50 } },
  { axis: 'EW', x: I.x + 64, y: I.y - 64, fx: 1, fy: 0, ax: 0, ay: 1, line: { x: I.x + 52, y: I.y - 50, w: 4, h: 50 } },
  { axis: 'NS', x: I.x - 64, y: I.y - 64, fx: 0, fy: -1, ax: 1, ay: 0, line: { x: I.x - 50, y: I.y - 56, w: 50, h: 4 } },
  { axis: 'NS', x: I.x + 64, y: I.y + 64, fx: 0, fy: 1, ax: -1, ay: 0, line: { x: I.x, y: I.y + 52, w: 50, h: 4 } }
];

export const LOT = { x: 1450, y: 850, w: 430, h: 300 };
export const SPOTS = Array.from({ length: 7 }, (_, i) => ({ x: 1816, y: 868 + i * 38, w: 64, h: 38 }));
export const NSPOTS = Array.from({ length: 5 }, (_, i) => ({ x: 1520 + i * 50, y: 852, w: 38, h: 62 }));
export const TARGET_SPOT = 3;
export const SCHOOL = { x: 450, y: 760, w: 100, h: 480 };
export const CROSS = { x: 450, y: 985, w: 100, h: 30 };
export const FIELD = { x: 60, y: 600, w: 330, h: 200 };
export const COURT = { x: 60, y: 1200, w: 330, h: 200 };

export const PAINT = ['#2f6fe0', '#e9e4d8', '#30343c', '#d8a93a', '#5fae8c', '#a8323e', '#6b4fc8', '#f4f4f4', '#1f8f9a'];

export const PARKED = [];
SPOTS.forEach((s, i) => { if (i !== TARGET_SPOT) PARKED.push({ x: s.x + s.w / 2 + 3, y: s.y + s.h / 2, a: 0, color: PAINT[PARKED.length % PAINT.length] }); });
NSPOTS.forEach((s, i) => { if (i !== 2) PARKED.push({ x: s.x + s.w / 2, y: s.y + s.h / 2 - 3, a: Math.PI / 2, color: PAINT[(PARKED.length + 3) % PAINT.length] }); });

export function rng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const rnd = rng(7);
const ptInside = (x, y, r, m = 0) => x >= r.x - m && x <= r.x + r.w + m && y >= r.y - m && y <= r.y + r.h + m;
const COLS = [[0, 450], [550, 1350], [1450, 2250], [2350, 2800]];
const ROWS = [[0, 450], [550, 1450], [1550, 2000]];
const TONES = ['#e2d2bb', '#c2cedc', '#e8dfcc', '#d3bfd0', '#c0d6c8', '#ecd8a8', '#dcaea2', '#b7c5d8'];

export const BLOCKS = [];
export const CURBS = [];
export const BUILD = [];
export const TREES = [];

ROWS.forEach((ry, ri) => COLS.forEach((cx, ci) => {
  const b = { x: cx[0], y: ry[0], w: cx[1] - cx[0], h: ry[1] - ry[0] };
  BLOCKS.push(b);
  if (ci === 2 && ri === 1) CURBS.push({ x: 1450, y: 550, w: 800, h: 300 }, { x: 1450, y: 1150, w: 800, h: 300 }, { x: 1880, y: 850, w: 370, h: 300 });
  else CURBS.push(b);
  if (ci === 0 && ri === 1) { BUILD.push({ x: 70, y: 840, w: 300, h: 320, tone: '#e09a7c', height: 10, label: 'SCHOOL', face: 1 }); return; }
  if (ci === 2 && ri === 1) {
    BUILD.push(
      { x: 1490, y: 590, w: 330, h: 210, tone: TONES[1], height: 18 },
      { x: 1490, y: 1200, w: 330, h: 210, tone: TONES[3], height: 14 },
      { x: 1935, y: 600, w: 275, h: 810, tone: '#a9bdd2', height: 9, label: 'MARKET', face: -1 }
    );
    return;
  }
  const ix = b.x + 44, iy = b.y + 44, iw = b.w - 88, ih = b.h - 88;
  const nc = iw > 500 ? 2 : 1, nr = ih > 500 ? 2 : 1;
  const cw = (iw - (nc - 1) * 44) / nc, ch = (ih - (nr - 1) * 44) / nr;
  for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
    const s1 = rnd() * 40, s2 = rnd() * 40, s3 = rnd() * 40, s4 = rnd() * 40;
    BUILD.push({ x: ix + c * (cw + 44) + s1, y: iy + r * (ch + 44) + s2, w: cw - s1 - s3, h: ch - s2 - s4, tone: TONES[Math.floor(rnd() * TONES.length)], height: 9 + Math.floor(rnd() * 7) * 3.5 });
  }
}));

BLOCKS.forEach(b => {
  for (let k = 0; k < 16; k++) {
    const x = b.x + 26 + rnd() * (b.w - 52), y = b.y + 26 + rnd() * (b.h - 52);
    if (BUILD.some(B => ptInside(x, y, B, 16)) || ptInside(x, y, LOT, 20) || ptInside(x, y, FIELD, 6) || ptInside(x, y, COURT, 6)) continue;
    TREES.push({ x, y, r: 9 + rnd() * 8, pine: rnd() < 0.35, hue: rnd() });
  }
});

const nearAny = (v, list, m) => list.some(c => Math.abs(v - c) < m);
export const LAMPS = [];
HR.forEach(yc => {
  for (let x = 130; x < W; x += 260) {
    if (!nearAny(x, VR, 140)) LAMPS.push({ x, y: yc - 62, dx: 0, dy: 1 });
    if (x + 130 < W && !nearAny(x + 130, VR, 140)) LAMPS.push({ x: x + 130, y: yc + 62, dx: 0, dy: -1 });
  }
});
VR.forEach(xc => {
  for (let y = 130; y < H; y += 260) {
    if (!nearAny(y, HR, 140) && !(xc === 1400 && y > 800 && y < 1200) && !(xc === 500 && y > 930 && y < 1070)) LAMPS.push({ x: xc + 62, y, dx: -1, dy: 0 });
    const y2 = y + 130;
    if (y2 < H && !nearAny(y2, HR, 140) && !(xc === 500 && y2 > 700 && y2 < 1070)) LAMPS.push({ x: xc - 62, y: y2, dx: 1, dy: 0 });
  }
});

export const SPEED_SIGNS = [
  { x: 436, y: 735, v: 15, fx: 0, fy: -1, school: true },
  { x: 564, y: 1265, v: 15, fx: 0, fy: 1, school: true },
  { x: 436, y: 1290, v: 30, fx: 0, fy: -1 },
  { x: 564, y: 710, v: 30, fx: 0, fy: 1 },
  { x: 160, y: 564, v: 30, fx: -1, fy: 0 },
  { x: 2700, y: 436, v: 30, fx: 1, fy: 0 },
  { x: 2700, y: 1436, v: 30, fx: 1, fy: 0 },
  { x: 1464, y: 1300, v: 30, fx: 0, fy: 1 },
  { x: 2236, y: 700, v: 30, fx: 0, fy: -1 },
  { x: 1440, y: 1160, v: 10, fx: 1, fy: 0 }
];

export function onRoad(x, y) {
  if (x < 0 || y < 0 || x > W || y > H) return false;
  for (const yc of HR) if (y >= yc - 50 && y <= yc + 50) return true;
  for (const xc of VR) if (x >= xc - 50 && x <= xc + 50) return true;
  return ptInside(x, y, LOT);
}

export function limitAt(x, y) {
  if (ptInside(x, y, LOT)) return 10;
  if (ptInside(x, y, SCHOOL)) return 15;
  return 30;
}

export const FOULS = {
  collision: { pts: 20, msg: 'Collision!', tip: 'Keep a safe space around your car and slow down near obstacles.' },
  offroad: { pts: 10, msg: 'Left the road', tip: 'Keep all four wheels on the pavement. Steer smaller and earlier.' },
  lane: { pts: 10, msg: 'Wrong side of the road', tip: 'In the US you drive on the RIGHT side of the yellow center line.' },
  stop: { pts: 20, msg: 'Rolled through a stop sign', tip: 'At a stop sign, come to a COMPLETE stop (0 mph) before the white line, then look both ways.' },
  red: { pts: 25, msg: 'Ran a red light', tip: 'Red means stop behind the white line and wait for green. Right on red is allowed only after a full stop.' },
  signal: { pts: 10, msg: 'Turned without signaling', tip: 'Signal before every turn so others know your plan: Q = left, E = right.' },
  speed: { pts: 10, msg: 'Speeding', tip: 'Check the speed-limit sign on your dashboard and ease off the gas.' },
  yield: { pts: 25, msg: 'Didn’t yield to a pedestrian', tip: 'People in a crosswalk have the right of way. Stop before the stripes and wait until they’re across.' },
  hitped: { pts: 100, msg: 'You hit a pedestrian', tip: 'Always scan crosswalks and be ready to stop, especially in school zones.' }
};
export const ALL_RULES = Object.keys(FOULS);
