import * as THREE from 'three';

const G = {};
const M = {};

function radialTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  x.fillStyle = gr;
  x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function plateTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#d4202c'; x.font = '900 52px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('L', 32, 36);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function shared() {
  if (G.body) return;
  G.body = new THREE.BoxGeometry(4.6, 0.62, 2.0);
  G.deck = new THREE.BoxGeometry(4.2, 0.16, 1.86);
  G.cabin = new THREE.BoxGeometry(2.3, 0.56, 1.76);
  G.roof = new THREE.BoxGeometry(2.0, 0.09, 1.66);
  G.bumper = new THREE.BoxGeometry(0.22, 0.3, 2.04);
  G.lamp = new THREE.BoxGeometry(0.06, 0.16, 0.42);
  G.lampBar = new THREE.BoxGeometry(0.06, 0.16, 1.7);
  G.blink = new THREE.BoxGeometry(0.08, 0.1, 0.16);
  G.mirror = new THREE.BoxGeometry(0.18, 0.14, 0.22);
  G.tire = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 14).rotateX(Math.PI / 2);
  G.hub = new THREE.CylinderGeometry(0.2, 0.2, 0.3, 10).rotateX(Math.PI / 2);
  G.axle = new THREE.CylinderGeometry(0.36, 0.36, 2.02, 12).rotateX(Math.PI / 2);
  G.blob = new THREE.PlaneGeometry(5.6, 2.9).rotateX(-Math.PI / 2);
  G.plate = new THREE.BoxGeometry(0.05, 0.36, 0.36);
  M.glass = new THREE.MeshPhongMaterial({ color: 0x1a2a3c, shininess: 120, specular: 0x8899aa });
  M.dark = new THREE.MeshLambertMaterial({ color: 0x1b1d22 });
  M.tire = new THREE.MeshLambertMaterial({ color: 0x141518 });
  M.hub = new THREE.MeshPhongMaterial({ color: 0xc9ced6, shininess: 80 });
  M.head = new THREE.MeshBasicMaterial({ color: 0xfff6d0 });
  M.blob = new THREE.MeshBasicMaterial({ map: radialTexture('rgba(0,0,0,0.55)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false });
  M.plate = new THREE.MeshLambertMaterial({ map: plateTexture() });
  M.tailOff = new THREE.MeshBasicMaterial({ color: 0x6e1414 });
  M.tailOn = new THREE.MeshBasicMaterial({ color: 0xff2020 });
}

export const tailMaterials = () => ({ on: M.tailOn, off: M.tailOff });

export function createCar(color, { player = false, lite = false, shadows = false } = {}) {
  shared();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const paint = new THREE.MeshPhongMaterial({ color, shininess: 70, specular: 0x555555 });
  const add = (geo, mat, x, y, z, parent = body) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (shadows) m.castShadow = true;
    parent.add(m);
    return m;
  };
  add(G.body, paint, 0, 0.66, 0);
  const cabin = add(G.cabin, M.glass, -0.3, 1.25, 0);
  const roof = add(G.roof, paint, -0.35, 1.57, 0);
  const blob = new THREE.Mesh(G.blob, M.blob);
  blob.position.y = 0.03;
  root.add(blob);
  const out = { root, body, paint, wheels: [], pivots: [], spin: 0, upper: [cabin, roof] };
  if (lite) {
    out.tail = add(G.lampBar, M.tailOff, -2.31, 0.78, 0);
    add(G.lampBar, M.head, 2.31, 0.78, 0);
    out.wheels.push(add(G.axle, M.tire, 1.45, 0.36, 0, root), add(G.axle, M.tire, -1.45, 0.36, 0, root));
    return out;
  }
  add(G.deck, paint, -0.05, 1.03, 0);
  add(G.bumper, M.dark, 2.25, 0.42, 0);
  add(G.bumper, M.dark, -2.25, 0.42, 0);
  add(G.mirror, paint, 0.75, 1.12, 1.06);
  add(G.mirror, paint, 0.75, 1.12, -1.06);
  [0.68, -0.68].forEach(z => add(G.lamp, M.head, 2.31, 0.8, z));
  const tailMat = new THREE.MeshBasicMaterial({ color: 0x6e1414 });
  [0.68, -0.68].forEach(z => add(G.lamp, tailMat, -2.31, 0.8, z));
  out.tailMat = tailMat;
  const revMat = new THREE.MeshBasicMaterial({ color: 0x555555 });
  add(G.blink, revMat, -2.32, 0.6, 0);
  out.revMat = revMat;
  out.blinkL = new THREE.MeshBasicMaterial({ color: 0x5a3a08 });
  out.blinkR = new THREE.MeshBasicMaterial({ color: 0x5a3a08 });
  [2.3, -2.3].forEach(x => { add(G.blink, out.blinkL, x, 0.8, -0.93); add(G.blink, out.blinkR, x, 0.8, 0.93); });
  [[1.45, 0.92, true], [1.45, -0.92, true], [-1.45, 0.92, false], [-1.45, -0.92, false]].forEach(([x, z, front]) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.36, z);
    root.add(pivot);
    const wheel = new THREE.Group();
    pivot.add(wheel);
    const t = new THREE.Mesh(G.tire, M.tire);
    if (shadows) t.castShadow = true;
    wheel.add(t, new THREE.Mesh(G.hub, M.hub));
    out.wheels.push(wheel);
    if (front) out.pivots.push(pivot);
  });
  if (player) out.upper.push(add(G.plate, M.plate, -0.4, 1.8, 0));
  return out;
}

export function createPedestrian() {
  const root = new THREE.Group();
  const skin = new THREE.MeshLambertMaterial({ color: 0xc68a63 });
  const shirt = new THREE.MeshLambertMaterial({ color: 0xe0533d });
  const pants = new THREE.MeshLambertMaterial({ color: 0x2b3a6b });
  const hair = new THREE.MeshLambertMaterial({ color: 0x3a2418 });
  const bag = new THREE.MeshLambertMaterial({ color: 0xffcc33 });
  const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  const limb = (w, h, d, mat, x, y) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const m = box(w, h, d, mat);
    m.position.y = -h / 2;
    m.castShadow = true;
    pivot.add(m);
    root.add(pivot);
    return pivot;
  };
  const legs = [limb(0.16, 0.86, 0.18, pants, -0.11, 0.88), limb(0.16, 0.86, 0.18, pants, 0.11, 0.88)];
  const arms = [limb(0.1, 0.6, 0.12, shirt, -0.28, 1.46), limb(0.1, 0.6, 0.12, shirt, 0.28, 1.46)];
  const torso = box(0.44, 0.62, 0.26, shirt);
  torso.position.y = 1.18;
  torso.castShadow = true;
  const pack = box(0.34, 0.4, 0.14, bag);
  pack.position.set(0, 1.2, -0.2);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), skin);
  head.position.y = 1.64;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), hair);
  cap.position.y = 1.66;
  root.add(torso, pack, head, cap);
  return { root, legs, arms };
}
