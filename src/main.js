import * as THREE from 'three';
import { S, PXM, INTER, DEF_OFF, PARKED, BUILD, FOULS, toMph, mph2px, limitAt, onRoad } from './config.js';
import { bodyPoly, rectPoly, overlap, ptIn, clamp, damp } from './geom.js';
import { LESSONS, FREE } from './lessons.js';
import { freshState, updateRules, updatePed } from './rules.js';
import { Traffic } from './traffic.js';
import { World } from './world.js';
import { createCar, createPedestrian, tailMaterials } from './models.js';
import { Sound } from './audio.js';
import { Hud } from './hud.js';
import { Input } from './input.js';

const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return; } }
};

const coarse = matchMedia('(pointer:coarse)').matches;
if (coarse || 'ontouchstart' in window) document.body.classList.add('touch');
const quality = store.get('ds3d-quality', coarse || (navigator.hardwareConcurrency || 4) <= 4 ? 'low' : 'high');
const high = quality === 'high';

const MAXV = mph2px(50), MAXREV = mph2px(9), WHEEL_R = 0.36 * PXM;
const CAMS = ['chase', 'cockpit', 'drone'];
const CAM_NAMES = { chase: 'Chase camera', cockpit: 'Cockpit camera', drone: 'Drone camera' };

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: high, powerPreference: 'high-performance' });
} catch (e) {
  $('loader').querySelector('p').textContent = 'Your browser could not start WebGL. Try enabling hardware acceleration or another browser.';
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 1.5 : 1));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = high;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xd6e7f4, 160, 720);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 2400);
scene.add(new THREE.HemisphereLight(0xe4f0ff, 0x5d6b48, 1.25));
const sun = new THREE.DirectionalLight(0xfff0d8, 2.4);
sun.castShadow = high;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 240 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

const world = new World(scene, renderer, high);
const BPOLY = BUILD.map(rectPoly);
const PPOLY = PARKED.map(p => bodyPoly(p.x, p.y, p.a));
const place = (obj, x, y, a, h = 0) => { obj.position.set(x * S, h, y * S); obj.rotation.y = -a; };

PARKED.forEach(p => { const m = createCar(p.color, { lite: true, shadows: high }); place(m.root, p.x, p.y, p.a); scene.add(m.root); });
const player = createCar('#ff5a36', { player: true, shadows: high });
scene.add(player.root);
const pedModel = createPedestrian();
scene.add(pedModel.root);
const pool = [];

const green = 0x3ddc84;
const zone = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 1), new THREE.MeshBasicMaterial({ color: green, transparent: true, opacity: 0.4, depthWrite: false }));
const beamAlpha = (() => {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, '#000'); gr.addColorStop(1, '#fff');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(c);
})();
const beam = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: green, alphaMap: beamAlpha, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
const chevron = new THREE.Shape();
chevron.moveTo(1.1, 0); chevron.lineTo(-0.6, 0.85); chevron.lineTo(-0.2, 0); chevron.lineTo(-0.6, -0.85); chevron.closePath();
const arrow = new THREE.Mesh(new THREE.ExtrudeGeometry(chevron, { depth: 0.22, bevelEnabled: false }).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: green }));
scene.add(zone, beam, arrow);

const smokeTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const smoke = Array.from({ length: 36 }, () => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 }));
  s.visible = false; s.userData = { life: 0, max: 1, vx: 0, vy: 0, vz: 0, grow: 1 };
  scene.add(s);
  return s;
});
let smokeIdx = 0;
function puff(x, y, color, size, life) {
  const s = smoke[smokeIdx = (smokeIdx + 1) % smoke.length];
  s.visible = true;
  s.material.color.set(color);
  s.position.set(x * S + (Math.random() - 0.5) * 0.4, 0.35, y * S + (Math.random() - 0.5) * 0.4);
  s.scale.setScalar(size);
  Object.assign(s.userData, { life, max: life, vx: (Math.random() - 0.5) * 0.8, vy: 0.6 + Math.random() * 0.6, vz: (Math.random() - 0.5) * 0.8, grow: 1.6 });
}

const hud = new Hud();
const sound = new Sound();
const input = new Input();
input.bindTouch($('touch'));
const traffic = new Traffic();

const game = {
  mode: 'menu', lesson: FREE, index: -1, st: null, traffic, ambientPed: true, cam: store.get('ds3d-cam', 'chase'),
  car: { x: 0, y: 0, a: 0, v: 0, steer: 0, blink: null, stopHold: 0, braking: false, throttle: 0, acc: 0, yaw: 0, h: 0 },
  ped: {},
  mph() { return toMph(this.car.v); },
  inBox(b) { return ptIn([this.car.x, this.car.y], b); },
  stoppedIn(b) { return this.inBox(b) && this.mph() < 0.6; },
  parkedIn(s) { const c = this.car; return bodyPoly(c.x, c.y, c.a).every(p => ptIn(p, s)) && Math.abs(Math.sin(c.a)) < 0.2 && this.mph() < 0.5; },
  foul(key) {
    const st = this.st;
    if (!st || st.done || !st.rules.has(key) || this.mode !== 'play') return;
    const F = FOULS[key];
    st.fouls.push(key);
    st.score = Math.max(0, st.score - F.pts);
    hud.toast('bad', `−${F.pts}  ${F.msg}`, F.tip, 4200);
    if (key === 'hitped') { sound.fail(); st.failed = true; st.done = true; setTimeout(() => finish(false), 900); }
    else sound.foul();
  },
  hint(title, sub) { if (this.mode !== 'play') return; hud.toast('info', title, sub); sound.info(); }
};
let progress = store.get('ds3d-progress', {});

function syncPool() {
  while (pool.length < traffic.cars.length) {
    const m = createCar('#ffffff', { lite: true, shadows: high });
    scene.add(m.root);
    pool.push(m);
  }
  pool.forEach((m, i) => {
    const c = traffic.cars[i];
    m.root.visible = !!c;
    if (c) m.paint.color.set(c.color);
  });
}

function startLesson(L, idx, menu = false) {
  game.lesson = L; game.index = idx;
  const c = game.car;
  Object.assign(c, { x: menu ? -600 : L.start.x, y: menu ? -600 : L.start.y, a: L.start.a, v: 0, steer: 0, blink: null, stopHold: 0, acc: 0, yaw: 0 });
  INTER.forEach(I => { I.offset = L.offsets && L.offsets[I.id] != null ? L.offsets[I.id] : DEF_OFF[I.id]; });
  game.ped = { x: 432, y: 1000, side: 0, state: 'idle', t: 3, fouled: false, walk: 0, dir: 1 };
  game.ambientPed = menu || !!L.free;
  game.st = freshState(L);
  traffic.reset(menu ? 14 : L.traffic, c);
  syncPool();
  hud.clearToasts();
  hud.lesson(L, idx, 0);
  snapCamera = true;
}

function openIntro(idx) {
  const L = idx < 0 ? FREE : LESSONS[idx];
  startLesson(L, idx);
  game.mode = 'intro';
  hud.intro(L, idx);
  hud.screen('intro');
  $('istart').focus();
}

function play() { sound.init(); game.mode = 'play'; hud.screen(null); }
function pause() { if (game.mode !== 'play') return; game.mode = 'paused'; sound.horn(false); hud.screen('pause'); $('presume').focus(); }
function restart() { startLesson(game.lesson, game.index); play(); }
function toMenu() {
  startLesson(FREE, -1, true);
  game.mode = 'menu';
  hud.menu(LESSONS, progress, openIntro);
  hud.screen('menu');
}

function finish(ok) {
  if (game.mode !== 'play') return;
  game.mode = 'result';
  sound.horn(false);
  const st = game.st, L = game.lesson, sc = st.score;
  const stars = !ok ? 0 : sc >= 90 ? 3 : sc >= 75 ? 2 : sc >= 60 ? 1 : 0;
  if (game.index >= 0 && stars > (progress[game.index] || 0)) { progress[game.index] = stars; store.set('ds3d-progress', progress); }
  const passed = ok && stars > 0 && (!L.test || sc >= 80);
  if (passed) sound.fanfare();
  const hasNext = game.index >= 0 && passed;
  hud.result({ ok, test: L.test, idx: game.index, score: sc, stars, fouls: st.fouls, hasNext, nextLabel: game.index + 1 < LESSONS.length ? 'Next lesson' : 'Free drive' });
  hud.screen('result');
  (hasNext ? $('rnext') : $('rretry')).focus();
}

function checkSteps() {
  const L = game.lesson, st = game.st;
  if (!L.steps.length || st.done) return;
  const step = L.steps[st.step];
  if (!step || !step.check(game, step)) return;
  st.step++;
  hud.lesson(L, game.index, st.step);
  if (st.step >= L.steps.length) {
    st.done = true;
    hud.toast('good', '✓ Lesson complete!');
    sound.chime();
    setTimeout(() => finish(true), 1100);
  } else {
    hud.toast('good', '✓ Nice!', '', 1500);
    sound.chime();
  }
}

function collides(c) {
  const P = bodyPoly(c.x, c.y, c.a);
  if (P.some(p => p[0] < 0 || p[1] < 0 || p[0] > 2800 || p[1] > 2000)) return true;
  for (let i = 0; i < BUILD.length; i++) {
    const b = BUILD[i];
    if (Math.abs(c.x - (b.x + b.w / 2)) < b.w / 2 + 30 && Math.abs(c.y - (b.y + b.h / 2)) < b.h / 2 + 30 && overlap(P, BPOLY[i])) return true;
  }
  for (let i = 0; i < PARKED.length; i++) {
    const p = PARKED[i];
    if (Math.hypot(c.x - p.x, c.y - p.y) < 50 && overlap(P, PPOLY[i])) return true;
  }
  return traffic.cars.some(o => Math.hypot(c.x - o.x, c.y - o.y) < 50 && overlap(P, bodyPoly(o.x, o.y, o.a)));
}

let skidT = 0;
function stepCar(dt) {
  const I = input.state, c = game.car, st = game.st;
  const old = { x: c.x, y: c.y, a: c.a }, v0 = c.v;
  c.braking = false;
  c.throttle = I.up ? 1 : 0;
  if (I.up) {
    if (c.v < -2) { c.v += 260 * dt; c.braking = true; }
    else c.v += 75 * (1 - Math.max(0, c.v) / MAXV) * dt;
  }
  if (I.down) {
    if (c.v > 2) { c.v = Math.max(0, c.v - 230 * dt); c.braking = true; c.stopHold = 0; }
    else {
      c.stopHold += dt; c.braking = true;
      if (c.v > 0) c.v = 0;
      if (c.stopHold > 0.4 && c.v > -MAXREV) c.v -= 45 * dt;
    }
  } else c.stopHold = 0;
  if (!I.up && !I.down) {
    const d = 16 * dt + Math.abs(c.v) * 0.12 * dt;
    c.v = Math.abs(c.v) <= d ? 0 : c.v - Math.sign(c.v) * d;
  }
  const road = onRoad(c.x, c.y);
  if (!road && Math.abs(c.v) > mph2px(12)) c.v *= 1 - 2.5 * dt;
  const target = ((I.left ? -1 : 0) + (I.right ? 1 : 0)) * 0.6 / (1 + Math.abs(c.v) / 230);
  c.steer += (target - c.steer) * Math.min(1, dt * 7);
  const yaw = c.v / 28 * Math.tan(c.steer);
  c.a += yaw * dt;
  c.x += Math.cos(c.a) * c.v * dt;
  c.y += Math.sin(c.a) * c.v * dt;
  if (collides(c)) {
    Object.assign(c, old);
    const hard = Math.abs(c.v) > 15;
    if (hard) { sound.crash(); for (let i = 0; i < 8; i++) puff(c.x + Math.cos(c.a) * 20, c.y + Math.sin(c.a) * 20, '#cfcac0', 1.2, 0.9); }
    c.v = -c.v * 0.25;
    if (hard && st.colCD <= 0) { game.foul('collision'); st.colCD = 1.2; }
  }
  c.acc += ((c.v - v0) / Math.max(dt, 1e-4) - c.acc) * damp(dt, 8);
  c.yaw += (yaw - c.yaw) * damp(dt, 8);
  skidT -= dt;
  const rearX = c.x - Math.cos(c.a) * 16, rearY = c.y - Math.sin(c.a) * 16;
  if (I.down && c.v > mph2px(20) && skidT <= 0) { puff(rearX, rearY, '#e6e2da', 1.1, 1.1); if (Math.random() < 0.3) sound.skid(); skidT = 0.06; }
  if (!road && Math.abs(c.v) > 20 && skidT <= 0) { puff(rearX, rearY, '#b49a72', 1.4, 1.2); skidT = 0.08; }
  sound.engine(toMph(c.v), c.throttle, !road, true);
}

let snapCamera = true;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();

function updateCamera(dt, t) {
  const c = game.car;
  if (game.mode === 'menu') {
    const ang = t * 0.045;
    tmpA.set(155 + Math.cos(ang) * 190, 72 + Math.sin(t * 0.07) * 10, 111 + Math.sin(ang) * 150);
    tmpB.set(155, 0, 111);
    camPos.lerp(tmpA, snapCamera ? 1 : damp(dt, 1.5));
    camLook.lerp(tmpB, snapCamera ? 1 : damp(dt, 1.5));
    snapCamera = false;
    camera.fov = 55;
  } else {
    const px = c.x * S, pz = c.y * S, fx = Math.cos(c.a), fz = Math.sin(c.a), mph = toMph(c.v);
    let k = damp(dt, 5);
    if (game.cam === 'chase') {
      tmpA.set(px - fx * 7.4, 3.1 + c.h, pz - fz * 7.4);
      tmpB.set(px + fx * 5, 1.2, pz + fz * 5);
      camera.fov = 60 + mph * 0.22;
    } else if (game.cam === 'cockpit') {
      tmpA.set(px + fx * 0.5 + fz * 0.38, 1.58 + c.h, pz + fz * 0.5 - fx * 0.38);
      tmpB.set(px + fx * 30 + fz * 0.38, 1.3, pz + fz * 30 - fx * 0.38);
      camera.fov = 68 + mph * 0.15;
      k = 1;
    } else {
      tmpA.set(px - fx * 15, 22, pz - fz * 15);
      tmpB.set(px + fx * 6, 0, pz + fz * 6);
      camera.fov = 55;
    }
    if (snapCamera) { k = 1; snapCamera = false; }
    camPos.lerp(tmpA, k);
    camLook.lerp(tmpB, game.cam === 'cockpit' ? 1 : damp(dt, 8));
  }
  camera.position.copy(camPos);
  camera.lookAt(camLook);
  camera.updateProjectionMatrix();
  const focus = game.mode === 'menu' ? camLook : tmpB.set(c.x * S, 0, c.y * S);
  sun.position.set(focus.x + 45, 80, focus.z + 30);
  sun.target.position.copy(focus);
}

let blinkPhase = false;
function updateVisuals(dt, t) {
  const c = game.car, inMenu = game.mode === 'menu';
  player.root.visible = !inMenu;
  player.upper.forEach(m => { m.visible = game.cam !== 'cockpit'; });
  const curb = !onRoad(c.x, c.y) && c.x > 0 && c.y > 0;
  c.h += ((curb ? 0.15 : 0) - c.h) * damp(dt, 12);
  place(player.root, c.x, c.y, c.a, c.h);
  player.body.rotation.z += (clamp(c.acc * 0.00022, -0.06, 0.05) - player.body.rotation.z) * damp(dt, 6);
  player.body.rotation.x += (clamp(-c.v * c.yaw * 0.00035, -0.06, 0.06) - player.body.rotation.x) * damp(dt, 6);
  player.spin -= c.v * dt / WHEEL_R;
  player.wheels.forEach(w => { w.rotation.z = player.spin; });
  player.pivots.forEach(p => { p.rotation.y = -c.steer; });
  player.tailMat.color.setHex(c.braking && Math.abs(c.v) > 0.5 || c.stopHold > 0 ? 0xff2424 : 0x6e1414);
  player.revMat.color.setHex(c.v < -1 ? 0xffffff : 0x555555);
  const on = (performance.now() % 700) < 380;
  if (c.blink && on !== blinkPhase && game.mode === 'play') sound.tick(on);
  blinkPhase = on;
  player.blinkL.color.setHex(c.blink === 'left' && on ? 0xffb21a : 0x5a3a08);
  player.blinkR.color.setHex(c.blink === 'right' && on ? 0xffb21a : 0x5a3a08);
  traffic.cars.forEach((o, i) => {
    const m = pool[i];
    place(m.root, o.x, o.y, o.a);
    m.wheels.forEach(w => { w.rotation.z = -o.spin / WHEEL_R; });
    m.tail.material = o.braking || o.v < 2 ? tailMaterials().on : tailMaterials().off;
  });
  const p = game.ped;
  const onCurbPed = p.x < 450 || p.x > 550;
  place(pedModel.root, p.x, p.y, 0, onCurbPed ? 0.15 : 0);
  pedModel.root.rotation.y = (p.state === 'cross' ? p.dir : p.side === 0 ? 1 : -1) > 0 ? Math.PI / 2 : -Math.PI / 2;
  const swing = p.state === 'cross' ? Math.sin(p.walk * 9) * 0.55 : 0;
  pedModel.legs[0].rotation.x = swing; pedModel.legs[1].rotation.x = -swing;
  pedModel.arms[0].rotation.x = -swing * 0.8; pedModel.arms[1].rotation.x = swing * 0.8;
  const L = game.lesson, st = game.st;
  const step = !inMenu && L.steps[st.step];
  const tgt = step && step.target && !st.done ? step.target : null;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  zone.visible = beam.visible = !!tgt;
  arrow.visible = false;
  if (tgt) {
    const cx = (tgt.x + tgt.w / 2) * S, cz = (tgt.y + tgt.h / 2) * S;
    const spot = !!step.spot;
    zone.material.color.setHex(spot ? 0xffcc33 : green);
    beam.material.color.setHex(spot ? 0xffcc33 : green);
    zone.position.set(cx, 0.04, cz); zone.scale.set(tgt.w * S, 1, tgt.h * S);
    zone.material.opacity = 0.25 + pulse * 0.25;
    beam.position.set(cx, 0.05, cz); beam.scale.set(tgt.w * S, 5 + pulse, tgt.h * S);
    beam.material.opacity = 0.35 + pulse * 0.2;
    const dx = cx - c.x * S, dz = cz - c.y * S, d = Math.hypot(dx, dz);
    if (d > 16) {
      arrow.visible = true;
      const ahead = game.cam === 'cockpit' ? 14 : 6;
      arrow.position.set(c.x * S + dx / d * ahead, 3 + c.h + Math.sin(t * 4) * 0.15, c.y * S + dz / d * ahead);
      arrow.rotation.set(0, -Math.atan2(dz, dx), -0.5);
    }
  }
  smoke.forEach(s => {
    if (!s.visible) return;
    const u = s.userData;
    u.life -= dt;
    if (u.life <= 0) { s.visible = false; return; }
    s.position.x += u.vx * dt; s.position.y += u.vy * dt; s.position.z += u.vz * dt;
    s.scale.multiplyScalar(1 + u.grow * dt);
    s.material.opacity = (u.life / u.max) * 0.5;
  });
  world.update(st.time);
  if (!inMenu) {
    hud.update({ mph: Math.round(toMph(c.v)), limit: limitAt(c.x, c.y), gear: c.v < -1 ? 'R' : Math.abs(c.v) < 1 ? 'P' : 'D', left: c.blink === 'left' && on, right: c.blink === 'right' && on, score: st.score });
    hud.map(c, tgt, traffic.cars, pulse);
  }
}

function cycleCamera() {
  game.cam = CAMS[(CAMS.indexOf(game.cam) + 1) % CAMS.length];
  store.set('ds3d-cam', game.cam);
  snapCamera = true;
  hud.toast('info', CAM_NAMES[game.cam], 'Press C to switch views', 1400);
}

function toggleMute() {
  sound.init();
  sound.setMuted(!sound.muted);
  $('sbtn').textContent = sound.muted ? 'Sound: off' : 'Sound: on';
}

input.on('press', k => {
  sound.init();
  if (game.mode === 'play') {
    if (k === 'q' || k === 'e') { const d = k === 'q' ? 'left' : 'right'; game.car.blink = game.car.blink === d ? null : d; sound.click(); }
    else if (k === 'c') cycleCamera();
    else if (k === 'h') sound.horn(true);
    else if (k === 'm') toggleMute();
    else if (k === 'escape' || k === 'p' || k === 'pause') pause();
    else if (k === 'r') restart();
  } else if (game.mode === 'paused' && (k === 'escape' || k === 'p' || k === 'pause')) play();
  else if (game.mode === 'intro' && k === 'escape') toMenu();
  else if (k === 'm') toggleMute();
});
input.on('release', k => { if (k === 'h') sound.horn(false); });

$('istart').onclick = play;
$('iback').onclick = toMenu;
$('presume').onclick = play;
$('prestart').onclick = restart;
$('pmenu').onclick = toMenu;
$('rretry').onclick = () => openIntro(game.index);
$('rmenu').onclick = toMenu;
$('rnext').onclick = () => openIntro(game.index + 1 < LESSONS.length ? game.index + 1 : -1);
$('sbtn').onclick = toggleMute;
$('sbtn').textContent = sound.muted ? 'Sound: off' : 'Sound: on';
$('qbtn').textContent = high ? 'Graphics: high' : 'Graphics: low';
$('qbtn').onclick = () => { store.set('ds3d-quality', high ? 'low' : 'high'); location.reload(); };
addEventListener('pointerdown', () => sound.init(), { once: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000, st = game.st;
  if (game.mode === 'play') {
    st.time += dt;
    stepCar(dt);
    updatePed(game, dt);
    traffic.update(dt, game);
    if (!st.done) { updateRules(game, dt); checkSteps(); }
  } else {
    if (game.mode === 'menu') { st.time += dt; updatePed(game, dt); traffic.update(dt, game); }
    sound.engine(0, 0, false, false);
  }
  updateVisuals(dt, t);
  updateCamera(dt, t);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

toMenu();
requestAnimationFrame(now => { last = now; frame(now); $('loader').classList.add('done'); });
