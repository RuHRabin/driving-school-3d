export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ptIn = (p, r) => p[0] >= r.x && p[0] <= r.x + r.w && p[1] >= r.y && p[1] <= r.y + r.h;
export const expand = (r, m) => ({ x: r.x - m, y: r.y - m, w: r.w + 2 * m, h: r.h + 2 * m });
export const rectPoly = r => [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];

export function bodyPoly(x, y, a, hl = 21, hw = 10) {
  const ca = Math.cos(a), sa = Math.sin(a);
  return [[hl, hw], [hl, -hw], [-hl, -hw], [-hl, hw]].map(([px, py]) => [x + px * ca - py * sa, y + px * sa + py * ca]);
}

export function overlap(A, B) {
  for (const P of [A, B]) {
    for (let i = 0; i < P.length; i++) {
      const p1 = P[i], p2 = P[(i + 1) % P.length];
      const nx = p2[1] - p1[1], ny = p1[0] - p2[0];
      let a1 = Infinity, a2 = -Infinity, b1 = Infinity, b2 = -Infinity;
      for (const p of A) { const d = p[0] * nx + p[1] * ny; a1 = Math.min(a1, d); a2 = Math.max(a2, d); }
      for (const p of B) { const d = p[0] * nx + p[1] * ny; b1 = Math.min(b1, d); b2 = Math.max(b2, d); }
      if (a2 < b1 || b2 < a1) return false;
    }
  }
  return true;
}

export function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

export const damp = (dt, rate) => 1 - Math.exp(-rate * dt);
