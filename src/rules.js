import { INTER, HR, VR, LOT, CROSS, toMph, limitAt, onRoad } from './config.js';
import { ptIn, expand, rectPoly, bodyPoly, overlap, angDiff } from './geom.js';

export const interRect = I => ({ x: I.x - 50, y: I.y - 50, w: 100, h: 100 });

export function lightState(I, axis, time) {
  const t = ((time + I.offset) % 16 + 16) % 16;
  if (axis === 'NS') return t < 5 ? 'green' : t < 7 ? 'yellow' : 'red';
  return t >= 8 && t < 13 ? 'green' : t >= 13 && t < 15 ? 'yellow' : 'red';
}

export function freshState(lesson) {
  const rules = new Set(lesson.rules);
  rules.add('hitped');
  rules.add('collision');
  return {
    time: 0, score: 100, fouls: [], step: 0, done: false, failed: false, rules,
    inter: INTER.map(() => ({ in: false, stopped: false, onRed: false, sigL: false, sigR: false, entryA: 0, axis: 'NS', hinted: false })),
    visited: new Set(), offroad: false, wrongT: 0, wrongFouled: false, rightT: 0, overT: 0, speedCD: 0, colCD: 0,
    schoolHint: false, lotHint: false
  };
}

function laneCheck(g, dt, road) {
  const c = g.car, st = g.st;
  if (!road || Math.abs(c.v) <= 8) return;
  const nearI = INTER.some(I => Math.abs(c.x - I.x) < 85 && Math.abs(c.y - I.y) < 85);
  const lotArea = c.x > 1335 && c.x < 1900 && c.y > 825 && c.y < 1175;
  let wrong = false;
  if (!nearI && !lotArea) {
    const sg = Math.sign(c.v), dx = Math.cos(c.a) * sg, dy = Math.sin(c.a) * sg;
    for (const yc of HR) if (Math.abs(c.y - yc) < 50 && ((dx > 0.5 && c.y < yc) || (dx < -0.5 && c.y > yc))) wrong = true;
    for (const xc of VR) if (Math.abs(c.x - xc) < 50 && ((dy > 0.5 && c.x > xc) || (dy < -0.5 && c.x < xc))) wrong = true;
  }
  if (wrong) {
    st.wrongT += dt; st.rightT = 0;
    if (st.wrongT > 0.6 && !st.wrongFouled) { g.foul('lane'); st.wrongFouled = true; }
  } else {
    st.wrongT = 0; st.rightT += dt;
    if (st.rightT > 1) st.wrongFouled = false;
  }
}

function intersectionCheck(g, I, road) {
  const c = g.car, st = g.st, s = st.inter[I.id], mph = toMph(c.v);
  const r = interRect(I);
  const fx = c.x + Math.cos(c.a) * 20, fy = c.y + Math.sin(c.a) * 20;
  const inside = ptIn([fx, fy], r) || ptIn([c.x, c.y], r);
  const near = !inside && ptIn([c.x, c.y], expand(r, 115)) && road;
  if (near && mph < 1) s.stopped = true;
  if (near || inside) {
    if (c.blink === 'left') s.sigL = true;
    if (c.blink === 'right') s.sigR = true;
  }
  if (g.lesson.hints && !s.hinted && !inside) {
    const dx = I.x - c.x, dy = I.y - c.y, d = Math.hypot(dx, dy);
    if (d < 300 && d > 140 && c.v > 0 && (dx * Math.cos(c.a) + dy * Math.sin(c.a)) / d > 0.85) {
      s.hinted = true;
      if (I.type === 'stop' && st.rules.has('stop')) g.hint('Stop sign ahead', 'Start braking now so you can stop smoothly at the line.');
      else if (I.type === 'light' && st.rules.has('red')) {
        const ls = lightState(I, Math.abs(dx) > Math.abs(dy) ? 'EW' : 'NS', st.time);
        if (ls === 'green') g.hint('Green light ahead', 'Proceed carefully. It can change any time.');
        else g.hint(ls === 'yellow' ? 'Yellow light: prepare to stop' : 'Red light ahead', 'Slow down and stop behind the white line.');
      }
    }
  }
  if (inside && !s.in) {
    s.in = true; st.visited.add(I.id); s.entryA = c.a;
    s.axis = Math.abs(c.x - I.x) > Math.abs(c.y - I.y) ? 'EW' : 'NS';
    if (I.type === 'stop' && !s.stopped) g.foul('stop');
    if (I.type === 'light') {
      s.onRed = lightState(I, s.axis, st.time) === 'red';
      if (s.onRed && !s.stopped) g.foul('red');
    }
  }
  if (!inside && s.in && !ptIn([c.x, c.y], expand(r, 4))) {
    s.in = false;
    const d = angDiff(c.a, s.entryA);
    const turn = Math.abs(d) > 2.4 ? 'u' : d > 0.7 ? 'right' : d < -0.7 ? 'left' : 'straight';
    if (turn === 'left' || turn === 'right') {
      if (!(turn === 'left' ? s.sigL : s.sigR)) g.foul('signal');
      if (c.blink === turn) c.blink = null;
    }
    if (s.onRed && s.stopped && turn !== 'right') g.foul('red');
    s.stopped = false; s.onRed = false; s.sigL = s.sigR = false; s.hinted = false;
  }
  if (!inside && !near && !s.in) {
    s.sigL = s.sigR = false;
    if (Math.hypot(I.x - c.x, I.y - c.y) > 320) s.hinted = false;
  }
}

export function updateRules(g, dt) {
  const c = g.car, st = g.st, mph = toMph(c.v), road = onRoad(c.x, c.y);
  st.colCD -= dt; st.speedCD -= dt;
  if (!road) { if (!st.offroad) { st.offroad = true; g.foul('offroad'); } } else st.offroad = false;
  laneCheck(g, dt, road);
  if (mph > limitAt(c.x, c.y) + 3) {
    st.overT += dt;
    if (st.overT > 1 && st.speedCD <= 0) { g.foul('speed'); st.speedCD = 5; }
  } else st.overT = 0;
  for (const I of INTER) intersectionCheck(g, I, road);
  if (g.lesson.hints && !st.schoolHint && c.x > 450 && c.x < 550 && c.y > 560 && c.y < 1440 && Math.hypot(c.x - 500, c.y - 1000) < 380) {
    st.schoolHint = true; g.hint('School zone: 15 mph', 'Watch for children at the crosswalk.');
  }
  if (g.lesson.hints && !st.lotHint && ptIn([c.x, c.y], LOT)) {
    st.lotHint = true; g.hint('Parking lot: 10 mph', 'Go slow. People and cars move unpredictably here.');
  }
  const cp = bodyPoly(c.x, c.y, c.a), p = g.ped;
  if (p.state === 'cross' && p.x > 450 && p.x < 550 && !p.fouled && overlap(cp, rectPoly(CROSS))) { p.fouled = true; g.foul('yield'); }
  if (overlap(cp, rectPoly({ x: p.x - 6, y: p.y - 6, w: 12, h: 12 }))) g.foul('hitped');
}

export function updatePed(g, dt) {
  const p = g.ped, c = g.car;
  const blockers = [bodyPoly(c.x, c.y, c.a, 26, 13), ...g.traffic.cars.map(o => bodyPoly(o.x, o.y, o.a, 26, 13))];
  p.t += dt;
  if (p.state === 'idle') {
    const someone = Math.hypot(c.x - 500, c.y - 1000) < 270 || (g.ambientPed && p.t > 6);
    if (someone && p.t > 2.5) { p.state = 'wait'; p.t = 0; }
  } else if (p.state === 'wait') {
    const cross = rectPoly(CROSS);
    if (p.t > 0.6 && !blockers.some(b => overlap(b, cross))) { p.state = 'cross'; p.fouled = false; }
  } else if (p.state === 'cross') {
    const tx = p.side === 0 ? 568 : 432, dir = Math.sign(tx - p.x), nx = p.x + dir * 34 * dt;
    const me = rectPoly({ x: nx - 6, y: p.y - 6, w: 12, h: 12 });
    if (!blockers.some(b => overlap(b, me))) { p.x = nx; p.walk += dt; }
    p.dir = dir;
    if ((dir > 0 && p.x >= tx) || (dir < 0 && p.x <= tx)) { p.x = tx; p.side ^= 1; p.state = 'idle'; p.t = 0; }
  }
}
