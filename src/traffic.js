import { W, H, HR, VR, INTER, CROSS, PAINT, mph2px } from './config.js';
import { ptIn, expand } from './geom.js';
import { lightState, interRect } from './rules.js';

const LANES = [];
HR.forEach(y => {
  LANES.push({ axis: 'x', fixed: y + 25, road: y, dir: 1, len: W });
  LANES.push({ axis: 'x', fixed: y - 25, road: y, dir: -1, len: W });
});
VR.forEach(x => {
  LANES.push({ axis: 'y', fixed: x - 25, road: x, dir: 1, len: H });
  LANES.push({ axis: 'y', fixed: x + 25, road: x, dir: -1, len: H });
});

const VMAX = mph2px(24);

export class Traffic {
  constructor() { this.cars = []; }

  reset(n, player, rand = Math.random) {
    this.cars = [];
    let tries = 0;
    while (this.cars.length < n && tries++ < 400) {
      const lane = LANES[Math.floor(rand() * LANES.length)];
      const p = 60 + rand() * (lane.len - 120);
      const c = this.make(lane, p, rand);
      if (Math.hypot(c.x - player.x, c.y - player.y) < 260) continue;
      if (this.cars.some(o => o.lane === lane && Math.abs(o.p - p) < 120)) continue;
      if (INTER.some(I => Math.abs(c.x - I.x) < 80 && Math.abs(c.y - I.y) < 80)) continue;
      this.cars.push(c);
    }
  }

  make(lane, p, rand) {
    const c = { lane, p, v: VMAX * 0.8, x: 0, y: 0, a: 0, wait: 0, passed: -1, braking: false, color: PAINT[Math.floor(rand() * PAINT.length)], spin: 0 };
    this.place(c);
    return c;
  }

  place(c) {
    const L = c.lane;
    if (L.axis === 'x') { c.x = c.p; c.y = L.fixed; c.a = L.dir > 0 ? 0 : Math.PI; }
    else { c.x = L.fixed; c.y = c.p; c.a = L.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
  }

  clear(I, self, g) {
    const r = expand(interRect(I), 8);
    if (ptIn([g.car.x, g.car.y], r)) return false;
    return !this.cars.some(o => o !== self && ptIn([o.x, o.y], r));
  }

  gapFor(c, g, dt) {
    const L = c.lane, along = q => (q - c.p) * L.dir;
    let gap = Infinity;
    for (const o of this.cars) {
      if (o === c || o.lane !== L) continue;
      const d = along(o.p);
      if (d > 0) gap = Math.min(gap, d - 54);
    }
    const pl = g.car;
    const pa = L.axis === 'x' ? pl.x : pl.y, pf = L.axis === 'x' ? pl.y : pl.x;
    const dp = along(pa);
    if (dp > 0 && dp < 170 && Math.abs(pf - L.fixed) < 40) gap = Math.min(gap, dp - 50);
    for (const I of INTER) {
      if ((L.axis === 'x' ? I.y : I.x) !== L.road) continue;
      const cc = L.axis === 'x' ? I.x : I.y;
      const dl = along(cc - L.dir * 56) - 21;
      if (dl < -1 || dl > 220) continue;
      if (I.type === 'light') {
        const s = lightState(I, L.axis === 'x' ? 'EW' : 'NS', g.st.time);
        if (s === 'red' || (s === 'yellow' && dl > 30)) gap = Math.min(gap, dl);
      } else if (c.passed !== I.id) {
        if (dl < 5 && c.v < 6) {
          c.wait += dt;
          if (c.wait > 1.1 && this.clear(I, c, g)) { c.passed = I.id; c.wait = 0; }
        }
        if (c.passed !== I.id) gap = Math.min(gap, dl);
      }
    }
    const ped = g.ped;
    if (L.axis === 'y' && L.road === 500 && (ped.state === 'cross' || ped.state === 'wait')) {
      const q = L.dir > 0 ? CROSS.y - 6 : CROSS.y + CROSS.h + 6;
      const d = along(q) - 21;
      if (d > -1) gap = Math.min(gap, d);
    }
    return gap;
  }

  update(dt, g) {
    for (const c of this.cars) {
      const L = c.lane;
      const gap = this.gapFor(c, g, dt);
      const target = gap === Infinity ? VMAX : Math.min(VMAX, Math.sqrt(2 * 140 * Math.max(0, gap - 2)));
      c.braking = target < c.v - 2;
      c.v = c.v < target ? Math.min(target, c.v + 55 * dt) : Math.max(target, c.v - 260 * dt);
      c.p += L.dir * c.v * dt;
      if (c.p < -80 || c.p > L.len + 80) {
        const np = L.dir > 0 ? -70 : L.len + 70;
        const sx = L.axis === 'x' ? np : L.fixed, sy = L.axis === 'x' ? L.fixed : np;
        const free = !this.cars.some(o => o !== c && o.lane === L && Math.abs(o.p - np) < 130) && Math.hypot(g.car.x - sx, g.car.y - sy) > 160;
        if (free) { c.p = np; c.passed = -1; c.wait = 0; }
        else c.v = 0;
      }
      c.spin += c.v * dt;
      this.place(c);
    }
  }
}
