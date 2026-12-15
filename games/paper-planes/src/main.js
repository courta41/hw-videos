// Paper Planes: a WebXR throwing game for Meta Quest (also playable with a mouse or touch).
import * as THREE from 'three';
import { createWorld, WATER_Y } from './world.js';
import { PaperPlane, makePlaneMesh, DESIGN_COUNT } from './plane.js';
import { Particles, Trail, Popups } from './fx.js';
import { Rings } from './rings.js';
import { Sound } from './audio.js';
import { Board } from './ui.js';
import { clamp } from './noise.js';

const PLANES_PER_GAME = 10;
const BEST_KEY = 'paper-planes-best';

// ---------------------------------------------------------------- renderer + scene
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation(1);
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 4000);
camera.position.set(0, 1.95, -0.35);
scene.add(camera);

const world = createWorld(scene, renderer);
const particles = new Particles(scene);
const popups = new Popups(scene);
const rings = new Rings(scene);
const sound = new Sound();
const board = new Board(scene, world.boardPos, world.boardRotY);

// ---------------------------------------------------------------- game state
const state = {
  mode: 'title', score: 0, best: Number(localStorage.getItem(BEST_KEY) || 0), left: PLANES_PER_GAME,
  thrown: 0, hoops: 0, longest: 0, wave: 0, seed: 1, newBest: false, message: '', overTimer: -1,
};
const flying = [];
const trails = new Map();
const stack = []; // mini planes on the table
const viewer = new THREE.Vector3();
const isVR = () => renderer.xr.isPresenting;

function rebuildStack() {
  for (const m of stack) scene.remove(m);
  stack.length = 0;
  for (let i = 0; i < state.left; i++) {
    const m = makePlaneMesh((state.thrown + state.left - 1 - i) % DESIGN_COUNT);
    m.scale.setScalar(0.9);
    m.position.copy(world.tablePos).add(new THREE.Vector3((Math.random() - 0.5) * 0.03, 0.04 + i * 0.012, (Math.random() - 0.5) * 0.03));
    m.rotation.set(0, -0.4 + (Math.random() - 0.5) * 0.3, 0);
    scene.add(m); stack.push(m);
  }
}

function newWind() {
  const diff = clamp(state.thrown / (PLANES_PER_GAME - 1), 0, 1);
  const strength = state.thrown === 0 ? 0.6 : 0.8 + Math.random() * (1.2 + diff * 2.8);
  const ang = (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.2; // mostly crosswind
  world.wind.set(Math.cos(ang) * strength, 0, Math.sin(ang) * strength * 0.6);
  sound.setWind(strength);
}

function refreshBoard() {
  board.draw({
    mode: state.mode, score: state.score, best: state.best, left: state.left, hoops: state.hoops,
    longest: Math.round(state.longest), newBest: state.newBest, vr: isVR(), message: state.message,
    windSpeed: Math.hypot(world.wind.x, world.wind.z), windAngle: Math.atan2(world.wind.z, world.wind.x),
  });
  hud.score.textContent = state.score;
  hud.best.textContent = state.best;
  hud.left.textContent = state.left;
  hud.msg.textContent = state.mode === 'over' ? `Final score ${state.score}${state.newBest ? ' · new best!' : ''} · click to fly again` : state.message;
  const ws = Math.hypot(world.wind.x, world.wind.z);
  hud.wind.textContent = `${ws.toFixed(1)} m/s`;
  hud.windArrow.style.transform = `rotate(${Math.atan2(world.wind.z, world.wind.x)}rad)`;
}

function startGame() {
  state.mode = 'play'; state.score = 0; state.left = PLANES_PER_GAME; state.thrown = 0; state.hoops = 0;
  state.longest = 0; state.wave = 0; state.seed = (Math.random() * 1e9) | 0; state.newBest = false; state.overTimer = -1;
  state.message = isVR() ? 'Hold a trigger to grab a plane, then throw!' : 'Hold to wind up, release to throw';
  rings.build(state.seed, 0, world.heightAt);
  newWind();
  rebuildStack();
  refreshBoard();
}

function endGame() {
  state.mode = 'over';
  if (state.score > state.best) { state.best = state.score; state.newBest = true; localStorage.setItem(BEST_KEY, String(state.best)); }
  sound.fanfare();
  particles.emit(world.boardPos.clone().add(new THREE.Vector3(0, 0.4, 0)), { n: 60, speed: 2.5, size: 0.05, up: 1.5, grav: 1.2, life: 2.5 });
  refreshBoard();
}

// Take the next plane from the stack. Returns null if none are left.
function takePlane() {
  if (state.mode === 'over') { startGame(); return null; }
  if (state.mode !== 'play' || state.left <= 0) return null;
  const design = state.thrown % DESIGN_COUNT;
  const p = new PaperPlane(design);
  const top = stack.pop(); if (top) scene.remove(top);
  state.left--; state.thrown++;
  sound.rustle();
  refreshBoard();
  return p;
}

function throwPlane(p, pos, quat, vel) {
  scene.attach(p.mesh);
  p.launch(pos, quat, vel);
  flying.push(p);
  const tr = new Trail(scene, '#ffffff');
  tr.reset(pos); trails.set(p, tr);
  sound.whoosh(clamp(vel.length() / 15, 0.2, 1));
  state.message = '';
  refreshBoard();
}

// ---------------------------------------------------------------- scoring + landing
function award(points, pos, text, sub, color) {
  state.score += points;
  popups.spawn(text, pos, viewer, { color, sub });
  refreshBoard();
}

function pulseAll(intensity, ms) {
  for (const h of hands) h.source?.gamepad?.hapticActuators?.[0]?.pulse?.(intensity, ms);
}

function onRing(p, r) {
  p.rings++;
  state.hoops++;
  const pts = (r.gold ? 500 : 100) * p.rings;
  rings.pop(r);
  particles.emit(r.obj.position, { n: r.gold ? 90 : 55, speed: r.gold ? 11 : 8, size: 0.25 + r.radius * 0.06, up: 2 });
  sound.chime(p.rings, r.gold, clamp(r.obj.position.x / 30, -1, 1));
  award(pts, r.obj.position.clone().add(new THREE.Vector3(0, r.radius * 1.3, 0)), `+${pts}`, p.rings > 1 ? `COMBO x${p.rings}` : r.gold ? 'GOLD HOOP' : '', r.gold ? '#ffd36b' : '#7fe0ff');
  pulseAll(0.6, 60);
  if (rings.remaining === 0) {
    state.wave++;
    setTimeout(() => {
      rings.build(state.seed + state.wave * 7919, state.wave, world.heightAt);
      popups.spawn('NEW COURSE!', new THREE.Vector3(0, 3, -14), viewer, { color: '#ffd36b', big: true });
      sound.fanfare();
    }, 900);
  }
}

function land(p, kind) {
  p.state = 'landed'; p.restTime = 0;
  if (state.mode === 'play' && !flying.some((q) => q.state === 'flying')) setTimeout(() => { if (state.mode === 'play') { newWind(); refreshBoard(); } }, 600);
  const dist = Math.hypot(p.pos.x - p.start.x, p.pos.z - p.start.z);
  state.longest = Math.max(state.longest, dist);
  const panX = clamp(p.pos.x / 30, -1, 1);
  const popPos = p.pos.clone().add(new THREE.Vector3(0, 2 + dist * 0.03, 0));
  if (kind === 'water') {
    particles.emit(p.pos, { n: 40, speed: 4, colors: ['#ffffff', '#d8f1f7', '#9fd3e0'], size: 0.25, up: 5, grav: 9, drag: 0.8, life: 1.4 });
    sound.thud(true, panX);
  } else {
    particles.emit(p.pos, { n: 18, speed: 2.5, colors: ['#ffffff', '#f4efe4'], size: 0.12, up: 2, grav: 4, life: 1.2 });
    sound.thud(false, panX);
  }
  const distPts = Math.round(dist);
  let bonus = 0, label = '', color = '#ffffff';
  const t = world.landingTarget;
  const td = Math.hypot(p.pos.x - t.x, p.pos.z - t.z);
  if (kind === 'ground' && td < t.r) {
    bonus = td < 1.3 ? 1500 : Math.round((1 - td / t.r) * 20) * 50 + 200;
    label = td < 1.3 ? 'BULLSEYE!' : 'ON TARGET'; color = '#ffd36b';
    particles.emit(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), { n: 120, speed: 12, size: 0.5, up: 6 });
    sound.fanfare();
  } else if (kind === 'roof') { bonus = 50; label = 'ROOFTOP!'; color = '#f08fb0'; }
  else if (kind === 'deck') { bonus = 0; }
  if (kind === 'deck') return;
  award(distPts + bonus, popPos, `+${distPts + bonus}`, label ? `${label}  ${distPts} m` : `${distPts} m`, color);
  pulseAll(0.3, 40);
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _ax = new THREE.Vector3();
// Gentle aim assist: a plane already heading close to a hoop curves into it.
function steerToRing(p, dt) {
  const r = rings.ahead(p.pos, p.vel);
  if (!r) return;
  _c.copy(r.obj.position).sub(p.pos).normalize();
  const sp = p.vel.length(); if (sp < 0.1) return;
  _a.copy(p.vel).divideScalar(sp);
  const ang = _a.angleTo(_c); if (ang < 1e-4) return;
  _ax.crossVectors(_a, _c).normalize();
  const turn = Math.min(ang, 0.9 * dt);
  p.vel.applyAxisAngle(_ax, turn);
  p.quat.premultiply(new THREE.Quaternion().setFromAxisAngle(_ax, turn));
}

function updatePlanes(dt, t) {
  for (let i = flying.length - 1; i >= 0; i--) {
    const p = flying[i];
    const tr = trails.get(p);
    if (p.state === 'flying') {
      const steps = Math.ceil(dt / (1 / 120));
      const h = dt / steps;
      for (let s = 0; s < steps && p.state === 'flying'; s++) {
        p.step(h, world.wind, t);
        steerToRing(p, h);
        const r = rings.test(p.prev, p.pos); if (r) onRing(p, r);
        // collisions
        const gh = world.heightAt(p.pos.x, p.pos.z);
        const onDeck = Math.abs(p.pos.x) < 2.3 && p.pos.z > -1.7 && p.pos.z < 1.7;
        if (onDeck && p.pos.y < 0.02) { p.pos.y = 0.02; land(p, 'deck'); break; }
        if (gh < WATER_Y && p.pos.y < WATER_Y + 0.05) { p.pos.y = WATER_Y + 0.05; land(p, 'water'); break; }
        if (p.pos.y < gh + 0.03) { p.pos.y = gh + 0.03; land(p, 'ground'); break; }
        for (const c of world.colliders) {
          const dx = p.pos.x - c.x, dz = p.pos.z - c.z;
          if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue;
          const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
          if (Math.abs(lx) < c.hw && Math.abs(lz) < c.hd && p.pos.y < c.top) { p.pos.y = c.top; land(p, 'roof'); break; }
        }
        if (p.state !== 'flying') break;
        if (p.flightTime > 45 || p.pos.length() > 900) { land(p, 'water'); break; }
      }
      if (p.state === 'landed') {
        // lie flat-ish, nose down a little
        const yaw = Math.atan2(p.vel.x, p.vel.z);
        p.quat.setFromEuler(new THREE.Euler(0.15, yaw, (Math.random() - 0.5) * 0.4, 'YXZ'));
        p.vel.set(0, 0, 0);
      }
    } else if (p.state === 'landed') {
      p.restTime += dt;
      if (p.restTime > 7) {
        const k = clamp((p.restTime - 7) / 1, 0, 1);
        p.mesh.scale.multiplyScalar(1 - k * 0.2);
        if (k >= 1) { p.state = 'gone'; scene.remove(p.mesh); flying.splice(i, 1); tr.dispose(scene); trails.delete(p); continue; }
      }
    }
    p.animate(t, viewer);
    _a.set(1, 0, 0).applyQuaternion(p.quat);
    _b.set(0, 0, -0.12 * p.mesh.scale.x).applyQuaternion(p.quat).add(p.pos);
    tr.update(dt, _b, _a, p.state === 'flying', p.mesh.scale.x);
  }
  if (state.mode === 'play' && state.left === 0 && !hands.some((h) => h.plane) && !desk.plane && flying.every((p) => p.state !== 'flying')) {
    if (state.overTimer < 0) state.overTimer = 2.0;
    state.overTimer -= dt;
    if (state.overTimer <= 0) endGame();
  }
}

// ---------------------------------------------------------------- aiming guide
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 13, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// A faint dotted line from the nose of a held plane, so you can see where it is pointing.
const guide = (() => {
  const n = 14, pos = new Float32Array(n * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 0.04, transparent: true, opacity: 0.8, depthWrite: false, fog: false, map: dotTexture() }));
  m.frustumCulled = false; m.visible = false; scene.add(m);
  return m;
})();
const _gp = new THREE.Vector3(), _gq = new THREE.Quaternion();
function updateGuide(mesh, t) {
  mesh.getWorldPosition(_gp); mesh.getWorldQuaternion(_gq);
  const v = launchVelocity(new THREE.Vector3(), _gq).normalize();
  const arr = guide.geometry.attributes.position.array;
  const off = (t * 1.5) % 1;
  for (let k = 0; k < 14; k++) {
    const d = (k + off) * 0.35;
    arr[k * 3] = _gp.x + v.x * d; arr[k * 3 + 1] = _gp.y + v.y * d - d * d * 0.004; arr[k * 3 + 2] = _gp.z + v.z * d;
  }
  guide.geometry.attributes.position.needsUpdate = true;
  guide.visible = true;
}

// ---------------------------------------------------------------- VR hands
function controllerModel() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#3a3f48', flatShading: true });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.11, 10), mat);
  body.rotation.x = Math.PI / 2 - 0.4; body.position.set(0, -0.015, 0.045);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.007, 6, 24), new THREE.MeshLambertMaterial({ color: '#f4efe4' }));
  ring.position.set(0, 0.012, -0.02); ring.rotation.x = -0.6;
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshLambertMaterial({ color: '#e65c4f' }));
  btn.position.set(0, 0.006, 0.01);
  g.add(body, ring, btn);
  return g;
}

const hands = [0, 1].map((i) => {
  const ctrl = renderer.xr.getController(i);
  const grip = renderer.xr.getControllerGrip(i);
  grip.add(controllerModel());
  scene.add(ctrl, grip);
  const h = { i, ctrl, grip, source: null, plane: null, hist: [] };
  ctrl.addEventListener('connected', (e) => { h.source = e.data; });
  ctrl.addEventListener('disconnected', () => { h.source = null; });
  const grab = () => {
    sound.start();
    if (h.plane) return;
    const p = takePlane(); if (!p) return;
    h.plane = p; h.hist.length = 0;
    p.mesh.position.set(0, -0.01, -0.07); p.mesh.rotation.set(0, Math.PI, 0); p.mesh.scale.setScalar(1);
    ctrl.add(p.mesh);
    h.source?.gamepad?.hapticActuators?.[0]?.pulse?.(0.25, 30);
  };
  const release = () => {
    if (!h.plane) return;
    const p = h.plane; h.plane = null; guide.visible = false;
    const pos = new THREE.Vector3(), quat = new THREE.Quaternion();
    p.mesh.getWorldPosition(pos); p.mesh.getWorldQuaternion(quat);
    const vel = launchVelocity(handVelocity(h), quat);
    throwPlane(p, pos, quat, vel);
  };
  ctrl.addEventListener('selectstart', grab); ctrl.addEventListener('squeezestart', grab);
  ctrl.addEventListener('selectend', release); ctrl.addEventListener('squeezeend', () => { if (!h.source?.gamepad?.buttons?.[0]?.pressed) release(); });
  return h;
});

// The hand's fastest moment in the last ~0.12 s. People slow their hand just before letting go,
// so the speed at the instant of release is too low.
function handVelocity(h) {
  const hist = h.hist;
  if (hist.length < 2) return new THREE.Vector3();
  const last = hist[hist.length - 1];
  let best = new THREE.Vector3();
  for (let k = hist.length - 1; k > 0; k--) {
    const a = hist[k - 1], b = hist[k];
    if (last.t - b.t > 0.12) break;
    const dt = b.t - a.t; if (dt <= 1e-4) continue;
    const v = b.v || b.p.clone().sub(a.p).divideScalar(dt);
    if (v.lengthSq() > best.lengthSq()) best = v.clone();
  }
  return best;
}

// Turn a hand movement into a satisfying launch: generous speed, aimed partly where the
// controller points, and kept within a sensible climb/dive angle.
function launchVelocity(hv, quat) {
  const hs = hv.length();
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(quat); // plane nose
  const dir = hs > 0.6 ? hv.clone().normalize().lerp(fwd, 0.35) : fwd.clone();
  dir.normalize();
  const flat = Math.hypot(dir.x, dir.z);
  const heading = flat > 1e-3 ? Math.atan2(dir.x, dir.z) : Math.atan2(fwd.x, fwd.z);
  const pitch = clamp(Math.atan2(dir.y, flat) + 0.06, -0.12, 0.32);
  const speed = clamp(8 + hs * 1.6, 8, 20);
  return new THREE.Vector3(Math.sin(heading) * Math.cos(pitch), Math.sin(pitch), Math.cos(heading) * Math.cos(pitch)).multiplyScalar(speed);
}

function updateHands(t) {
  for (const h of hands) {
    if (!h.plane) continue;
    const p = new THREE.Vector3(); h.plane.mesh.getWorldPosition(p);
    const v = h.ctrl.hasLinearVelocity && h.ctrl.linearVelocity.lengthSq() > 0 ? h.ctrl.linearVelocity.clone() : null;
    h.hist.push({ t, p, v }); if (h.hist.length > 20) h.hist.shift();
    updateGuide(h.plane.mesh, t);
    h.plane.mesh.userData.flex.value = Math.sin(t * 20) * 0.15;
  }
}

// ---------------------------------------------------------------- mouse / touch
const desk = { plane: null, charge: 0, down: false, aim: new THREE.Vector2(0, 0), look: new THREE.Vector3(0, -6, -40), lookTarget: new THREE.Vector3(0, -6, -40) };
const ray = new THREE.Raycaster();
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => {
  if (isVR() || state.mode === 'title') return;
  sound.start();
  desk.down = true; desk.charge = 0;
  setAim(e);
  const p = takePlane(); if (!p) { desk.down = false; return; }
  desk.plane = p;
  camera.add(p.mesh);
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => setAim(e));
canvas.addEventListener('pointerup', () => {
  if (!desk.plane) return;
  const p = desk.plane; desk.plane = null; desk.down = false;
  const pos = new THREE.Vector3(), quat = new THREE.Quaternion();
  p.mesh.getWorldPosition(pos); p.mesh.getWorldQuaternion(quat);
  ray.setFromCamera(desk.aim, camera);
  const dir = ray.ray.direction.clone();
  const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
  dir.applyAxisAngle(right, 0.1);
  const power = 0.5 - 0.5 * Math.cos(Math.min(desk.charge, 1) * Math.PI);
  throwPlane(p, pos, quat, dir.multiplyScalar(5 + power * 15));
});
function setAim(e) {
  desk.aim.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
}

const _m = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0);
function updateDesktop(dt, t) {
  if (isVR()) return;
  if (desk.plane) {
    desk.charge += dt * 0.9;
    const k = 0.5 - 0.5 * Math.cos(Math.min(desk.charge, 1) * Math.PI);
    const wobble = desk.charge > 1 ? Math.sin(t * 30) * 0.004 : 0;
    desk.plane.mesh.position.set(0.2 + desk.aim.x * 0.1, -0.2 + desk.aim.y * 0.06 - k * 0.03 + wobble, -0.62 + k * 0.1);
    ray.setFromCamera(desk.aim, camera);
    const tgt = camera.worldToLocal(ray.ray.at(30, new THREE.Vector3()));
    _m.lookAt(tgt, desk.plane.mesh.position, _up);
    desk.plane.mesh.quaternion.setFromRotationMatrix(_m);
    desk.plane.mesh.userData.flex.value = Math.sin(t * 20) * 0.1;
    chargeBar.style.width = `${Math.round(k * 100)}%`;
    chargeWrap.style.opacity = 1;
  } else chargeWrap.style.opacity = 0;
  // camera follows the newest plane in flight, then eases home
  const active = [...flying].reverse().find((p) => p.state === 'flying' && p.flightTime > 0.15);
  if (active) desk.lookTarget.lerp(active.pos, clamp(dt * 3, 0, 1));
  else desk.lookTarget.lerp(new THREE.Vector3(desk.aim.x * 12, -6 + desk.aim.y * 6, -40), clamp(dt * 1.5, 0, 1));
  desk.look.lerp(desk.lookTarget, clamp(dt * 4, 0, 1));
  camera.lookAt(desk.look);
  const fov = active ? clamp(70 - active.pos.distanceTo(camera.position) * 0.5, 32, 70) : 70;
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * clamp(dt * 1.5, 0, 1); camera.updateProjectionMatrix(); }
}

// ---------------------------------------------------------------- HTML overlay
const $ = (id) => document.getElementById(id);
const hud = { score: $('score'), best: $('best'), left: $('left'), msg: $('msg'), wind: $('wind'), windArrow: $('windArrow') };
const chargeWrap = $('charge'), chargeBar = $('chargeBar');
const overlay = $('overlay');
$('playHere').addEventListener('click', () => { sound.start(); overlay.classList.add('hidden'); $('hud').classList.remove('hidden'); startGame(); });
const vrBtn = $('playVR');
if (navigator.xr) {
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => {
    if (ok) { vrBtn.disabled = false; vrBtn.textContent = 'Play in VR'; }
    else vrBtn.textContent = 'VR not available on this device';
  }).catch(() => { vrBtn.textContent = 'VR not available on this device'; });
} else vrBtn.textContent = 'VR needs a headset browser';
vrBtn.addEventListener('click', async () => {
  sound.start();
  try {
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
    await renderer.xr.setSession(session);
    overlay.classList.add('hidden');
    startGame();
    session.addEventListener('end', () => { overlay.classList.remove('hidden'); $('hud').classList.add('hidden'); state.mode = 'title'; });
  } catch (err) { vrBtn.textContent = 'Could not start VR'; console.error(err); }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------- loop
let lastT = performance.now();
let elapsed = 0;
newWind();
state.left = PLANES_PER_GAME; rebuildStack();
rings.build(12345, 0, world.heightAt);
refreshBoard();

renderer.setAnimationLoop(() => {
  const now = performance.now(); const dt = Math.min((now - lastT) / 1000, 1 / 30); lastT = now;
  elapsed += dt;
  if (isVR()) renderer.xr.getCamera().getWorldPosition(viewer); else camera.getWorldPosition(viewer);
  world.update(elapsed, dt);
  updateHands(elapsed);
  updateDesktop(dt, elapsed);
  updatePlanes(dt, elapsed);
  rings.update(elapsed, dt);
  particles.update(dt);
  popups.update(dt);
  sound.update(dt);
  renderer.render(scene, camera);
});

// Test hooks (used by automated checks; harmless in play).
window.__game = {
  state, flying, rings, world, camera, startGame, desk,
  throwTest(vx, vy, vz) { const p = takePlane(); if (!p) return false; scene.add(p.mesh); throwPlane(p, new THREE.Vector3(0.2, 1.5, -0.8), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0)), new THREE.Vector3(vx, vy, vz)); return true; },
  tick(seconds) { for (let k = 0; k < seconds * 60; k++) { elapsed += 1 / 60; updatePlanes(1 / 60, elapsed); rings.update(elapsed, 1 / 60); } },
};
