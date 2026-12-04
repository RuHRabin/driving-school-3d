import * as THREE from 'three';
import { W, H, HR, VR, S, INTER, LOT, SPOTS, NSPOTS, SCHOOL, CROSS, FIELD, COURT, BUILD, TREES, CURBS, LAMPS, SPEED_SIGNS, approaches, rng } from './config.js';
import { lightState } from './rules.js';

const LAMP_ON = { red: 0xff3b30, yellow: 0xffc400, green: 0x2ef07c };
const LAMP_OFF = { red: 0x3a1210, yellow: 0x3a2c08, green: 0x0c3018 };

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function texture(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function paintGround() {
  const [c, g] = canvas(W, H);
  const r = rng(3);
  g.fillStyle = '#6fa95c';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(30,70,25,.14)' : 'rgba(255,255,190,.08)';
    g.fillRect(r() * W, r() * H, 2 + r() * 3, 2 + r() * 3);
  }
  CURBS.forEach(b => { g.fillStyle = '#d3d0c6'; g.fillRect(b.x, b.y, b.w, b.h); });
  CURBS.forEach(b => {
    g.fillStyle = '#6fa95c';
    g.fillRect(b.x + 14, b.y + 14, b.w - 28, b.h - 28);
  });
  g.strokeStyle = 'rgba(0,0,0,.06)';
  g.lineWidth = 1;
  CURBS.forEach(b => { for (let x = b.x; x < b.x + b.w; x += 14) { g.beginPath(); g.moveTo(x, b.y); g.lineTo(x, b.y + 14); g.moveTo(x, b.y + b.h - 14); g.lineTo(x, b.y + b.h); g.stroke(); } });
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(30,70,25,.12)' : 'rgba(255,255,190,.07)'; g.fillRect(r() * W, r() * H, 2, 2); }
  g.fillStyle = '#7fbf68'; g.fillRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2;
  g.strokeRect(FIELD.x + 20, FIELD.y + 20, FIELD.w - 40, FIELD.h - 40);
  g.beginPath(); g.moveTo(FIELD.x + FIELD.w / 2, FIELD.y + 20); g.lineTo(FIELD.x + FIELD.w / 2, FIELD.y + FIELD.h - 20); g.stroke();
  g.beginPath(); g.arc(FIELD.x + FIELD.w / 2, FIELD.y + FIELD.h / 2, 26, 0, 7); g.stroke();
  g.fillStyle = '#c8664a'; g.fillRect(COURT.x, COURT.y, COURT.w, COURT.h);
  g.strokeRect(COURT.x + 16, COURT.y + 16, COURT.w - 32, COURT.h - 32);
  g.fillStyle = '#3a3d44';
  HR.forEach(y => g.fillRect(0, y - 50, W, 100));
  VR.forEach(x => g.fillRect(x - 50, 0, 100, H));
  g.fillStyle = '#44474f';
  g.fillRect(LOT.x - 4, LOT.y, LOT.w + 4, LOT.h);
  for (let i = 0; i < 26000; i++) {
    const x = r() * W, y = r() * H;
    g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.07)';
    g.fillRect(x, y, 1.5, 1.5);
  }
  g.strokeStyle = '#ececec'; g.lineWidth = 2;
  SPOTS.forEach(s => { g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x + s.w, s.y); g.moveTo(s.x, s.y + s.h); g.lineTo(s.x + s.w, s.y + s.h); g.stroke(); });
  NSPOTS.forEach(s => { g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x, s.y + s.h); g.moveTo(s.x + s.w, s.y); g.lineTo(s.x + s.w, s.y + s.h); g.stroke(); });
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '900 22px Arial,sans-serif'; g.fillText('PARKING', 1640, 1110);
  g.fillStyle = '#ffcc33'; g.font = '900 14px Arial,sans-serif'; g.fillText('10 MPH', 1640, 1132);
  const gap = (v, cs) => cs.some(q => Math.abs(v - q) < 52);
  g.fillStyle = '#f2c230';
  HR.forEach(y => { for (let x = 0; x < W; x += 4) { if (gap(x, VR)) continue; g.fillRect(x, y - 3, 4, 2); g.fillRect(x, y + 1, 4, 2); } });
  VR.forEach(x => { for (let y = 0; y < H; y += 4) { if (gap(y, HR)) continue; g.fillRect(x - 3, y, 2, 4); g.fillRect(x + 1, y, 2, 4); } });
  g.fillStyle = 'rgba(255,255,255,.8)';
  HR.forEach(y => { for (let x = 0; x < W; x += 4) { if (gap(x, VR)) continue; g.fillRect(x, y - 47, 4, 2); g.fillRect(x, y + 45, 4, 2); } });
  VR.forEach(x => { for (let y = 0; y < H; y += 4) { if (gap(y, HR)) continue; g.fillRect(x - 47, y, 2, 4); if (!(x === 1400 && y > 850 && y < 1150)) g.fillRect(x + 45, y, 2, 4); } });
  g.fillStyle = 'rgba(255,214,0,.16)'; g.fillRect(SCHOOL.x, SCHOOL.y, SCHOOL.w, SCHOOL.h);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '900 11px Arial,sans-serif';
  const paintText = (t, x, y, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillText(t, 0, 0); g.restore(); };
  paintText('SCHOOL', 475, 812, Math.PI); paintText('SLOW', 475, 798, Math.PI);
  paintText('SLOW', 525, 1202, 0); paintText('SCHOOL', 525, 1216, 0);
  for (let x = 452; x < 548; x += 11) g.fillRect(x, CROSS.y, 7, CROSS.h);
  INTER.forEach(I => approaches(I).forEach(a => { g.fillStyle = '#fff'; g.fillRect(a.line.x, a.line.y, a.line.w, a.line.h); }));
  return c;
}

function windowTexture() {
  const [c, g] = canvas(128, 128);
  g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 118, 128, 10);
  const gr = g.createLinearGradient(0, 22, 0, 96);
  gr.addColorStop(0, '#5d7fa6'); gr.addColorStop(0.5, '#2c4462'); gr.addColorStop(1, '#1d2d42');
  for (const x of [14, 70]) {
    g.fillStyle = '#9aa3ad'; g.fillRect(x - 3, 19, 50, 80);
    g.fillStyle = gr; g.fillRect(x, 22, 44, 74);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x, 22); g.lineTo(x + 18, 22); g.lineTo(x, 50); g.fill();
    g.fillStyle = '#9aa3ad'; g.fillRect(x + 20, 22, 3, 74);
  }
  const t = texture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function stopTexture() {
  const [c, g] = canvas(128, 128);
  const oct = rad => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(64 + Math.cos(a) * rad, 64 + Math.sin(a) * rad); } g.closePath(); };
  g.fillStyle = '#fff'; oct(63); g.fill();
  g.fillStyle = '#c8202a'; oct(56); g.fill();
  g.fillStyle = '#fff'; g.font = '900 36px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('STOP', 64, 66);
  return texture(c);
}

function limitTexture(v, school) {
  const [c, g] = canvas(96, 128);
  g.fillStyle = school ? '#ffd21a' : '#fff'; g.fillRect(0, 0, 96, 128);
  g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(6, 6, 84, 116);
  g.fillStyle = '#111'; g.textAlign = 'center';
  g.font = '900 17px Arial,sans-serif'; g.fillText(school ? 'SCHOOL' : 'SPEED', 48, 34); g.fillText(school ? 'ZONE' : 'LIMIT', 48, 54);
  g.font = '900 50px Arial,sans-serif'; g.fillText(String(v), 48, 106);
  return texture(c);
}

function labelTexture(text, bg, fg) {
  const [c, g] = canvas(512, 128);
  g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
  g.fillStyle = fg; g.font = '900 84px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 70);
  return texture(c);
}

function glowTexture() {
  const [c, g] = canvas(64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return texture(c);
}

class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(v, n, uv, col) {
    const o = this.p.length / 3;
    v.forEach((q, k) => { this.p.push(...q); this.n.push(...n); this.u.push(...uv[k]); this.c.push(col.r, col.g, col.b); });
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  box(x0, z0, x1, z1, y0, y1, col, { top = true, sides = true, wallUV = false, topUV = null } = {}) {
    const dx = x1 - x0, dz = z1 - z0, dy = y1 - y0;
    const uv = len => wallUV ? [[0, 0], [len / 4, 0], [len / 4, dy / 3.5], [0, dy / 3.5]] : [[0, 0], [0, 0], [0, 0], [0, 0]];
    if (sides) {
      this.quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], uv(dx), col);
      this.quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], uv(dx), col);
      this.quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], uv(dz), col);
      this.quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], uv(dz), col);
    }
    if (top) {
      const t = topUV || (() => [0, 0]);
      this.quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [t(x0, z1), t(x1, z1), t(x1, z0), t(x0, z0)], col);
    }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}

export class World {
  constructor(scene, renderer, high) {
    this.scene = scene;
    this.high = high;
    this.lights = [];
    this.lineMats = new Map();
    this.groundCanvas = paintGround();
    this.sky();
    this.ground(renderer);
    this.blocks();
    this.trees();
    this.lamps();
    this.signs();
    this.trafficLights();
  }

  shade(mesh, cast = true, receive = true) {
    if (this.high) { mesh.castShadow = cast; mesh.receiveShadow = receive; }
    return mesh;
  }

  sky() {
    const geo = new THREE.SphereGeometry(1100, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x3d7fd6) }, mid: { value: new THREE.Color(0x9cc6ef) }, bottom: { value: new THREE.Color(0xdceaf5) } },
      vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'uniform vec3 top;uniform vec3 mid;uniform vec3 bottom;varying vec3 vP;void main(){float h=vP.y;vec3 c=h>0.0?mix(mid,top,smoothstep(0.0,0.55,h)):bottom;c=mix(bottom,c,smoothstep(-0.02,0.12,h));gl_FragColor=vec4(c,1.0);}'
    });
    this.skyMesh = new THREE.Mesh(geo, mat);
    this.skyMesh.position.set(W * S / 2, 0, H * S / 2);
    this.scene.add(this.skyMesh);
    const r = rng(11);
    const puff = new THREE.IcosahedronGeometry(1, 1);
    const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8899aa, flatShading: true, fog: false });
    const clouds = new THREE.InstancedMesh(puff, cloudMat, 90);
    const d = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < 18; i++) {
      const ang = r() * Math.PI * 2, rad = 250 + r() * 450;
      const cx = W * S / 2 + Math.cos(ang) * rad, cz = H * S / 2 + Math.sin(ang) * rad, cy = 110 + r() * 70;
      for (let j = 0; j < 5; j++) {
        d.position.set(cx + (j - 2) * 12 + r() * 6, cy + r() * 5, cz + r() * 10);
        const s = 10 + r() * 10;
        d.scale.set(s * 1.4, s * 0.6, s);
        d.updateMatrix();
        clouds.setMatrixAt(k++, d.matrix);
      }
    }
    this.scene.add(clouds);
    const hillGeo = new THREE.ConeGeometry(1, 1, 7);
    const hills = new THREE.InstancedMesh(hillGeo, new THREE.MeshLambertMaterial({ color: 0x6d8f6a, flatShading: true }), 46);
    for (let i = 0; i < 46; i++) {
      const ang = i / 46 * Math.PI * 2 + r() * 0.1, rad = 520 + r() * 120;
      const h = 40 + r() * 90, w = 70 + r() * 80;
      d.position.set(W * S / 2 + Math.cos(ang) * rad, h / 2 - 2, H * S / 2 + Math.sin(ang) * rad);
      d.scale.set(w, h, w);
      d.rotation.set(0, r() * 3, 0);
      d.updateMatrix();
      hills.setMatrixAt(i, d.matrix);
      hills.setColorAt(i, new THREE.Color().setHSL(0.28 + r() * 0.08, 0.25, 0.38 + r() * 0.12));
    }
    this.scene.add(hills);
  }

  ground(renderer) {
    const tex = texture(this.groundCanvas);
    tex.anisotropy = Math.min(this.high ? 8 : 4, renderer.capabilities.getMaxAnisotropy());
    this.groundTex = tex;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(W * S, H * S), new THREE.MeshLambertMaterial({ map: tex }));
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(W * S / 2, 0, H * S / 2);
    this.shade(plane, false, true);
    this.scene.add(plane);
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), new THREE.MeshLambertMaterial({ color: 0x6a9f58 }));
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(W * S / 2, -0.05, H * S / 2);
    this.scene.add(outer);
  }

  blocks() {
    const tops = new Geo(), sides = new Geo(), walls = new Geo(), roofs = new Geo();
    const white = new THREE.Color(1, 1, 1);
    const topUV = (x, z) => [x / (W * S), 1 - z / (H * S)];
    CURBS.forEach(b => {
      tops.box(b.x * S, b.y * S, (b.x + b.w) * S, (b.y + b.h) * S, 0, 0.15, white, { sides: false, topUV });
      sides.box(b.x * S, b.y * S, (b.x + b.w) * S, (b.y + b.h) * S, 0, 0.15, new THREE.Color(0xb9b5aa), { top: false });
    });
    const r = rng(21);
    BUILD.forEach(b => {
      const x0 = b.x * S, z0 = b.y * S, x1 = (b.x + b.w) * S, z1 = (b.y + b.h) * S, top = 0.15 + b.height;
      const col = new THREE.Color(b.tone).multiplyScalar(0.92 + r() * 0.1);
      walls.box(x0, z0, x1, z1, 0.15, top, col, { top: false, wallUV: true });
      const roof = new THREE.Color(b.tone).multiplyScalar(0.62);
      roofs.box(x0, z0, x1, z1, top - 0.01, top, roof, { sides: false });
      roofs.box(x0, z0, x1, z1, top, top + 0.5, new THREE.Color(b.tone).multiplyScalar(0.8), { top: false });
      const units = 1 + Math.floor(r() * 3);
      for (let i = 0; i < units; i++) {
        const w = 1.5 + r() * 2.5, d = 1.5 + r() * 2;
        const ux = x0 + 1 + r() * Math.max(0.1, (x1 - x0) - w - 2), uz = z0 + 1 + r() * Math.max(0.1, (z1 - z0) - d - 2);
        roofs.box(ux, uz, ux + w, uz + d, top, top + 0.8 + r() * 1.2, new THREE.Color(0x9aa0a8), {});
      }
      if (b.label) this.label(b, top);
    });
    const topMesh = new THREE.Mesh(tops.build(), new THREE.MeshLambertMaterial({ map: this.groundTex }));
    const sideMesh = new THREE.Mesh(sides.build(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    const wallMesh = new THREE.Mesh(walls.build(), new THREE.MeshLambertMaterial({ map: windowTexture(), vertexColors: true }));
    const roofMesh = new THREE.Mesh(roofs.build(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.shade(topMesh, false, true);
    this.shade(wallMesh, true, true);
    this.shade(roofMesh, true, true);
    this.scene.add(topMesh, sideMesh, wallMesh, roofMesh);
  }

  label(b, top) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 3), new THREE.MeshBasicMaterial({ map: labelTexture(b.label, b.label === 'SCHOOL' ? '#1f4e9c' : '#c62f2f', '#fff') }));
    const x = (b.face > 0 ? b.x + b.w : b.x) * S + 0.06 * b.face;
    sign.position.set(x, top - 2.6, (b.y + b.h / 2) * S);
    sign.rotation.y = b.face > 0 ? Math.PI / 2 : -Math.PI / 2;
    this.scene.add(sign);
  }

  trees() {
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.2, 1.6, 6).translate(0, 0.8, 0);
    const roundGeo = new THREE.IcosahedronGeometry(1, 1);
    const pineGeo = new THREE.ConeGeometry(1, 2.4, 7);
    const trunk = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x6b4a32 }), TREES.length);
    const rounds = TREES.filter(t => !t.pine), pines = TREES.filter(t => t.pine);
    const leafMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    const round = new THREE.InstancedMesh(roundGeo, leafMat, rounds.length);
    const pine = new THREE.InstancedMesh(pineGeo, leafMat, pines.length);
    const d = new THREE.Object3D();
    const col = new THREE.Color();
    TREES.forEach((t, i) => {
      const s = t.r * S * 1.35;
      d.position.set(t.x * S, 0.15, t.y * S); d.scale.set(1, 1 + s * 0.3, 1); d.rotation.set(0, 0, 0); d.updateMatrix();
      trunk.setMatrixAt(i, d.matrix);
    });
    rounds.forEach((t, i) => {
      const s = t.r * S * 1.35;
      d.position.set(t.x * S, 1.6 + s * 0.9, t.y * S); d.scale.set(s, s * 1.1, s); d.rotation.set(0, t.hue * 6, 0); d.updateMatrix();
      round.setMatrixAt(i, d.matrix);
      round.setColorAt(i, col.setHSL(0.26 + t.hue * 0.07, 0.45, 0.3 + t.hue * 0.1));
    });
    pines.forEach((t, i) => {
      const s = t.r * S * 1.1;
      d.position.set(t.x * S, 1.4 + s * 1.2, t.y * S); d.scale.set(s, s * 1.6, s); d.rotation.set(0, t.hue * 6, 0); d.updateMatrix();
      pine.setMatrixAt(i, d.matrix);
      pine.setColorAt(i, col.setHSL(0.33 + t.hue * 0.05, 0.4, 0.22 + t.hue * 0.08));
    });
    [trunk, round, pine].forEach(m => { this.shade(m, true, false); this.scene.add(m); });
  }

  lamps() {
    const n = LAMPS.length;
    const metal = new THREE.MeshLambertMaterial({ color: 0x4a4f58 });
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 6, 6).translate(0, 3, 0), metal, n);
    const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.08, 0.08).translate(0.9, 0, 0), metal, n);
    const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.14, 0.3), new THREE.MeshBasicMaterial({ color: 0xfff3cf }), n);
    const d = new THREE.Object3D();
    LAMPS.forEach((l, i) => {
      const x = l.x * S, z = l.y * S, rot = -Math.atan2(l.dy, l.dx);
      d.rotation.set(0, rot, 0); d.scale.set(1, 1, 1);
      d.position.set(x, 0.15, z); d.updateMatrix(); pole.setMatrixAt(i, d.matrix);
      d.position.set(x, 6.05, z); d.updateMatrix(); arm.setMatrixAt(i, d.matrix);
      d.position.set(x + l.dx * 1.7, 5.98, z + l.dy * 1.7); d.updateMatrix(); head.setMatrixAt(i, d.matrix);
    });
    this.shade(pole, true, false);
    this.scene.add(pole, arm, head);
  }

  signPost(x, y, fx, fy, mat, w, h, height = 2.3) {
    const g = new THREE.Group();
    const post = new THREE.Mesh(this.postGeo, this.postMat);
    post.position.y = height / 2;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    face.position.set(0, height, 0.04);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.backMat);
    back.position.set(0, height, 0.02);
    back.rotation.y = Math.PI;
    g.add(post, face, back);
    g.position.set(x * S, 0.15, y * S);
    g.rotation.y = Math.atan2(fx, fy);
    this.shade(post, true, false);
    this.scene.add(g);
  }

  signs() {
    this.postGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.3, 6);
    this.postMat = new THREE.MeshLambertMaterial({ color: 0x9aa0a8 });
    this.backMat = new THREE.MeshLambertMaterial({ color: 0x8a8f96 });
    const stopMat = new THREE.MeshBasicMaterial({ map: stopTexture(), transparent: true, alphaTest: 0.5 });
    INTER.forEach(I => { if (I.type === 'stop') approaches(I).forEach(a => this.signPost(a.x, a.y, a.fx, a.fy, stopMat, 0.85, 0.85)); });
    const mats = {};
    SPEED_SIGNS.forEach(s => {
      const key = s.v + (s.school ? 's' : '');
      mats[key] = mats[key] || new THREE.MeshBasicMaterial({ map: limitTexture(s.v, s.school) });
      this.signPost(s.x, s.y, s.fx, s.fy, mats[key], 0.66, 0.88);
    });
  }

  trafficLights() {
    const metal = new THREE.MeshLambertMaterial({ color: 0x3b4048 });
    const housing = new THREE.MeshLambertMaterial({ color: 0x1d1f24 });
    const poleGeo = new THREE.CylinderGeometry(0.1, 0.13, 6.2, 8).translate(0, 3.1, 0);
    const armGeo = new THREE.BoxGeometry(4.4, 0.12, 0.12).translate(2.2, 0, 0);
    const boxGeo = new THREE.BoxGeometry(0.44, 1.2, 0.36);
    const plateGeo = new THREE.BoxGeometry(0.72, 1.48, 0.04);
    const lampGeo = new THREE.CircleGeometry(0.14, 16);
    const glow = new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    INTER.forEach(I => {
      if (I.type !== 'light') return;
      const mats = {};
      ['EW', 'NS'].forEach(ax => {
        mats[ax] = { red: new THREE.MeshBasicMaterial({ color: LAMP_OFF.red }), yellow: new THREE.MeshBasicMaterial({ color: LAMP_OFF.yellow }), green: new THREE.MeshBasicMaterial({ color: LAMP_OFF.green }), glows: [], line: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) };
      });
      approaches(I).forEach(a => {
        const m = mats[a.axis];
        const x = a.x * S, z = a.y * S;
        const pole = new THREE.Mesh(poleGeo, metal);
        pole.position.set(x, 0.15, z);
        const arm = new THREE.Mesh(armGeo, metal);
        arm.position.set(x, 6.1, z);
        arm.rotation.y = -Math.atan2(a.ay, a.ax);
        const head = new THREE.Group();
        head.position.set(x + a.ax * 3.9, 5.4, z + a.ay * 3.9);
        head.rotation.y = Math.atan2(a.fx, a.fy);
        const hb = new THREE.Mesh(boxGeo, housing);
        const plate = new THREE.Mesh(plateGeo, housing);
        plate.position.z = -0.2;
        head.add(hb, plate);
        ['red', 'yellow', 'green'].forEach((k, i) => {
          const lamp = new THREE.Mesh(lampGeo, m[k]);
          lamp.position.set(0, 0.38 - i * 0.38, 0.185);
          const sp = new THREE.Sprite(glow.clone());
          sp.material.color.setHex(LAMP_ON[k]);
          sp.position.set(0, 0.38 - i * 0.38, 0.3);
          sp.scale.set(1.3, 1.3, 1);
          sp.visible = false;
          sp.userData.color = k;
          m.glows.push(sp);
          head.add(lamp, sp);
        });
        const line = new THREE.Mesh(new THREE.PlaneGeometry(a.line.w * S, a.line.h * S).rotateX(-Math.PI / 2), m.line);
        line.position.set((a.line.x + a.line.w / 2) * S, 0.03, (a.line.y + a.line.h / 2) * S);
        this.shade(pole, true, false);
        this.shade(hb, true, false);
        this.scene.add(pole, arm, head, line);
      });
      this.lights.push({ I, mats });
    });
  }

  update(time) {
    this.lights.forEach(({ I, mats }) => {
      ['EW', 'NS'].forEach(ax => {
        const s = lightState(I, ax, time), m = mats[ax];
        if (m.state === s) return;
        m.state = s;
        ['red', 'yellow', 'green'].forEach(k => m[k].color.setHex(k === s ? LAMP_ON[k] : LAMP_OFF[k]));
        m.glows.forEach(g => { g.visible = g.userData.color === s; });
        m.line.color.setHex(LAMP_ON[s]);
      });
    });
  }
}
