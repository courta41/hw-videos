// Castle Archery: a WebXR bow-and-arrow defence game for Meta Quest (also playable with a mouse or touch).
import * as THREE from 'three';
import { createWorld, heightAt, FIELD_Y, PALISADE_Z } from './world.js';
import { Horde, TYPES } from './enemies.js';
import { makeBow, setString, makeArrow, aimMesh, Arrow, ARROW_LEN, GRAVITY } from './bow.js';
import { Particles, Trail, Popups } from './fx.js';
import { Sound } from './audio.js';
import { Board } from './ui.js';
import { clamp, mulberry32 } from './noise.js';

const GATE_MAX = 20;
const BEST_KEY = 'castle-archery-best';

// ---------------------------------------------------------------- renderer + scene
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation(1);
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.05, 3000);
camera.position.set(0, 2.15, -0.35);
scene.add(camera);

const world = createWorld(scene, renderer);
const particles = new Particles(scene, 900);
const popups = new Popups(scene);
const horde = new Horde(scene);
const sound = new Sound();
const board = new Board(scene, world.boardPos, world.boardRotY);

// ---------------------------------------------------------------- game state
const state = {
  mode: 'title', score: 0, best: Number(localStorage.getItem(BEST_KEY) || 0), wave: 0, gate: GATE_MAX,
  combo: 0, fire: 0, kills: 0, newBest: false, message: '', phase: 'intro', phaseT: 0,
  queue: [], spawnT: 0, crowT: 0, rnd: Math.random,
};
const arrows = [];
const trails = new Map();
const viewer = new THREE.Vector3();
const isVR = () => renderer.xr.isPresenting;
const leftHanded = () => document.getElementById('lefty')?.checked;

function refresh() {
  board.draw({ ...state, gateMax: GATE_MAX, vr: isVR() });
  hud.score.textContent = state.score;
  hud.wave.textContent = state.wave || 1;
  hud.best.textContent = state.best;
  hud.gate.style.width = `${(state.gate / GATE_MAX) * 100}%`;
  hud.gate.style.background = state.gate <= GATE_MAX * 0.3 ? '#d64a3a' : '#5a9a4a';
  hud.fire.textContent = state.fire ? `🔥 ${state.fire}` : '';
  hud.combo.textContent = state.combo > 1 ? `x${Math.min(state.combo, 5)}` : '';
  hud.msg.textContent = state.mode === 'over' ? `The gate has fallen · ${state.score} points${state.newBest ? ' · new best!' : ''} · click to defend again` : state.message;
}

function waveList(n, rnd) {
  const count = Math.min(5 + n * 2, 42);
  const w = { grunt: 1, runner: n >= 2 ? 0.4 : 0, shield: n >= 3 ? 0.4 : 0, bomber: n >= 4 ? 0.22 + n * 0.01 : 0, brute: n >= 5 ? 0.15 + n * 0.015 : 0 };
  const total = Object.values(w).reduce((a, b) => a + b, 0);
  const list = [];
  for (let i = 0; i < count; i++) {
    let r = rnd() * total;
    for (const [k, v] of Object.entries(w)) { r -= v; if (r <= 0) { list.push(k); break; } }
  }
  // each new enemy type is introduced at the front of its first wave
  const intro = { 2: 'runner', 3: 'shield', 4: 'bomber', 5: 'brute' }[n];
  if (intro) list.unshift(intro);
  return list;
}

function startGame() {
  horde.clear();
  for (const a of arrows) removeArrow(a);
  arrows.length = 0;
  Object.assign(state, { mode: 'play', score: 0, wave: 0, gate: GATE_MAX, combo: 0, fire: 0, kills: 0, newBest: false, message: '' });
  world.door.material.color.set('#ffffff');
  nextWave();
}

function nextWave() {
  state.wave++;
  state.queue = waveList(state.wave, state.rnd);
  state.phase = 'intro'; state.phaseT = 2.6; state.spawnT = 0;
  state.crowT = state.wave === 1 ? 14 : 6 + Math.random() * 14;
  horde.placeBarrels(state.wave === 1 ? 1 : 2);
  state.message = state.wave === 1 ? (isVR() ? 'Pull the string back with your other hand' : 'Hold to draw, release to shoot') : '';
  const names = { 2: 'Runners are fast!', 3: 'Shields break after 2 hits', 4: 'Pop the balloons!', 5: 'Brutes take 4 hits' };
  popups.spawn(`WAVE ${state.wave}`, new THREE.Vector3(0, -1, -22), viewer, { color: '#ffd36b', big: true, sub: names[state.wave] || '' });
  sound.horn();
  refresh();
}

function endGame() {
  state.mode = 'over';
  if (state.score > state.best) { state.best = state.score; state.newBest = true; localStorage.setItem(BEST_KEY, String(state.best)); }
  sound.sad();
  for (let k = 0; k < 4; k++) setTimeout(() => particles.emit(new THREE.Vector3((Math.random() - 0.5) * 4, FIELD_Y + 1.5, PALISADE_Z), { n: 30, speed: 5, size: 0.4, colors: ['#8a6040', '#5a3d28', '#c9a37a'], up: 4, grav: 9, flutter: 0 }), k * 150);
  world.door.material.color.set('#555555');
  refresh();
}

// ---------------------------------------------------------------- scoring
function pulse(intensity, ms, which) {
  for (const h of hands) if (which === undefined || which === h) h.source?.gamepad?.hapticActuators?.[0]?.pulse?.(intensity, ms);
}

function award(points, pos, text, sub, color = '#ffffff') {
  state.score += points;
  popups.spawn(text, pos, viewer, { color, sub });
}

function killed(e, pos, how) {
  state.kills++;
  const mult = Math.min(Math.max(state.combo, 1), 5);
  const head = how === 'head';
  const pts = Math.round(e.T.points * (head ? 1.5 : 1) * mult);
  award(pts, pos.clone().add(new THREE.Vector3(0, 1.4 * e.scale, 0)), `+${pts}`, head ? 'HEADSHOT!' : mult > 1 ? `COMBO x${mult}` : '', head ? '#ffd36b' : '#ffffff');
  particles.emit(new THREE.Vector3(e.pos.x, e.pos.y + 0.8 * e.scale, e.pos.z), { n: 22, speed: 3, size: 0.25 * e.scale, colors: ['#e8e2d8', '#cfc6b8', '#a89f92'], up: 1.5, grav: -0.3, drag: 2.5, life: 1.2, flutter: 0 });
  sound.grunt(clamp(e.pos.x / 30, -1, 1), e.type === 'brute');
  sound.chime(mult);
}

function explode(pos, radius, dmg, color = '#ff9a3a') {
  particles.emit(pos, { n: 70, speed: radius * 3, size: 0.45, colors: [color, '#ffd36b', '#ff5a2a', '#3a3030', '#5a4a40'], up: 3, grav: 5, drag: 1.4, life: 1.6, flutter: 0 });
  particles.emit(pos, { n: 25, speed: 2, size: 1.1, colors: ['#5a5050', '#7a7070', '#3a3434'], up: 2.5, grav: -0.6, drag: 1.2, life: 2.4, flutter: 0 });
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: '#ffd38a', transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
  flash.position.copy(pos); scene.add(flash);
  flashes.push({ m: flash, t: 0, r: radius });
  sound.boom(clamp(pos.x / 30, -1, 1), clamp(radius / 5, 0.5, 1.3));
  pulse(0.7, 120);
  let n = 0;
  for (const e of [...horde.list]) {
    if (e.state === 'dying' || e.state === 'gone') continue;
    const d = Math.hypot(e.pos.x - pos.x, (e.pos.y + (e.type === 'bomber' ? 1.5 : 0.8)) - pos.y, e.pos.z - pos.z);
    if (d < radius + 0.4 * e.scale) { if (horde.damage(e, dmg)) { n++; killed(e, e.pos, 'boom'); } }
  }
  for (const c of horde.crows) if (c.state === 'fly' && c.pos.distanceTo(pos) < radius) crowHit(c);
  for (const br of horde.barrels) if (br.alive && br.pos.distanceTo(pos) < radius) setTimeout(() => barrelHit(br), 160);
  if (n >= 3) popups.spawn(`${n} KILLS`, pos.clone().add(new THREE.Vector3(0, 4, 0)), viewer, { color: '#ff9a3a', big: true, sub: 'ONE BLAST!' });
}
const flashes = [];

function barrelHit(br) {
  if (!br.alive) return;
  br.alive = false; scene.remove(br.group);
  award(50, br.pos.clone().add(new THREE.Vector3(0, 2.5, 0)), '+50', 'KABOOM!', '#ff9a3a');
  explode(br.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 6.5, 5);
  refresh();
}

function crowHit(c) {
  c.state = 'fall'; c.vy = 2;
  state.fire += 5;
  sound.sparkle(); sound.caw(clamp(c.pos.x / 40, -1, 1));
  particles.emit(c.pos, { n: 50, speed: 6, size: 0.3, colors: ['#ffcf3f', '#fff0a0', '#ffffff', '#ffb347'], up: 2 });
  award(300, c.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), '+300', 'FIRE ARROWS x5!', '#ff9a3a');
  refresh();
}

// ---------------------------------------------------------------- arrows
function shoot(pos, dir, power, fromHand) {
  const fire = state.fire > 0 && state.mode === 'play';
  if (fire) state.fire--;
  const speed = 14 + Math.pow(power, 0.8) * 50;
  const a = new Arrow(scene, pos, dir.clone().normalize().multiplyScalar(speed), fire);
  a.hit = false;
  arrows.push(a);
  const tr = new Trail(scene, fire ? '#ffb347' : '#ffffff', 40); tr.reset(pos); trails.set(a, tr);
  sound.twang(power);
  if (fromHand) pulse(0.9, 50);
  refresh();
  return a;
}

function removeArrow(a) {
  if (a.mesh.parent) a.mesh.parent.remove(a.mesh);
  const tr = trails.get(a); if (tr) { tr.dispose(scene); trails.delete(a); }
}

function miss() { if (state.combo > 0) { state.combo = 0; refresh(); } }

function arrowImpact(a, hit) {
  if (hit) a.hit = true;
  const panX = clamp(a.pos.x / 30, -1, 1);
  if (a.fire) {
    a.state = 'gone';
    explode(a.pos.clone(), 4.5, 3, '#ff7a2a');
    if (hit?.kind === 'barrel') barrelHit(hit.br);
    if (hit?.kind === 'crow') crowHit(hit.c);
    if (hit) state.combo++;
    refresh();
    return;
  }
  if (!hit) return;
  if (hit.kind === 'enemy') {
    const e = hit.e;
    if (hit.part === 'shield') {
      // Shields take two arrows: the first sticks and cracks it, the second smashes it.
      e.shieldHp--;
      sound.clank(panX);
      const sh = e.parts.shield;
      if (e.shieldHp > 0) {
        particles.emit(a.pos, { n: 12, speed: 3, size: 0.1, colors: ['#ffe9a0', '#b8865a', '#ffffff'], up: 1, grav: 6, flutter: 0, life: 0.6 });
        popups.spawn('CRACK!', e.pos.clone().add(new THREE.Vector3(0, 2.4 * e.scale, 0)), viewer, { color: '#ffd36b' });
        if (sh) { sh.children[0].material.color.set('#5e3c22'); sh.rotation.z = 0.25; }
        a.state = 'stuck'; (sh || e.group).attach(a.mesh);
        pulse(0.4, 30);
        return 'stuck';
      }
      sound.thunk(panX, true);
      particles.emit(a.pos, { n: 30, speed: 5, size: 0.16, colors: ['#8a5a34', '#5e3c22', '#c9c9c9'], up: 2, grav: 9, flutter: 0, life: 1.0 });
      popups.spawn('SHIELD SMASHED!', e.pos.clone().add(new THREE.Vector3(0, 2.4 * e.scale, 0)), viewer, { color: '#ffd36b' });
      if (sh) sh.visible = false;
      e.flash = 0.25; state.combo++;
      a.state = 'gone'; a.mesh.visible = false;
      pulse(0.6, 50);
      refresh();
      return 'stuck';
    }
    if (hit.part === 'balloon') {
      sound.pop(panX);
      particles.emit(a.pos, { n: 30, speed: 5, size: 0.3, colors: ['#e65c4f', '#f6efe0'], up: 1, grav: 4 });
      state.combo++;
      horde.kill(e); killed(e, e.pos, 'pop');
      refresh();
      return 'through';
    }
    state.combo++;
    sound.thunk(panX, e.type === 'brute');
    const head = hit.part === 'head';
    const dead = horde.damage(e, head ? 2 : 1);
    if (dead) killed(e, e.pos, hit.part);
    else { sound.grunt(panX, e.type === 'brute'); popups.spawn(head ? 'HEADSHOT!' : 'HIT', e.pos.clone().add(new THREE.Vector3(0, 2.4 * e.scale, 0)), viewer, { color: '#ffd36b' }); }
    particles.emit(a.pos, { n: 8, speed: 2, size: 0.1, colors: ['#ffffff', '#e8e2d8'], up: 1, grav: 5, flutter: 0, life: 0.6 });
    // the arrow stays stuck in the enemy
    a.state = 'stuck'; e.group.attach(a.mesh);
    pulse(0.5, 40);
    refresh();
    return 'stuck';
  }
  if (hit.kind === 'crow') { state.combo++; crowHit(hit.c); a.state = 'gone'; return 'stuck'; }
  if (hit.kind === 'barrel') { state.combo++; barrelHit(hit.br); a.state = 'gone'; return 'stuck'; }
}

const _s = new THREE.Vector3(), _ax = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function updateArrows(dt) {
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    if (a.state === 'flying') {
      const steps = Math.max(1, Math.ceil(dt * 240));
      const h = dt / steps;
      for (let k = 0; k < steps && a.state === 'flying'; k++) {
        a.step(h);
        // gentle aim assist
        if (!a.bounced && a.t > 0.05) {
          const tgt = horde.ahead(a.pos, a.vel, 0.06);
          if (tgt) {
            const sp = a.vel.length();
            _s.copy(tgt.c).sub(a.pos).normalize();
            const dir = a.vel.clone().divideScalar(sp);
            const ang = dir.angleTo(_s);
            if (ang > 1e-4) { _ax.crossVectors(dir, _s).normalize(); a.vel.applyAxisAngle(_ax, Math.min(ang, 0.35 * h)); }
          }
        }
        if (!a.bounced) {
          const hit = horde.hitTest(a.prev, a.pos);
          if (hit) {
            a.pos.copy(hit.point);
            const r = arrowImpact(a, hit);
            if (r === 'through') continue;
            break;
          }
        }
        const gh = heightAt(a.pos.x, a.pos.z);
        const palisade = a.prev.z < PALISADE_Z && a.pos.z >= PALISADE_Z && Math.abs(a.pos.x) < 32 && a.pos.y < FIELD_Y + 3.3;
        if (a.pos.y < gh || palisade) {
          if (palisade) a.pos.z = PALISADE_Z - 0.2; else a.pos.y = gh + 0.02;
          if (a.fire) arrowImpact(a, null);
          else { a.state = 'stuck'; a.rest = 0; sound.thud(clamp(a.pos.x / 30, -1, 1)); particles.emit(a.pos, { n: 6, speed: 1.2, size: 0.1, colors: ['#b8936a', '#8a6a4a'], up: 1.2, grav: 5, flutter: 0, life: 0.7 }); }
          if (!a.hit && !a.bounced) miss();
          break;
        }
        if (a.t > 8 || a.pos.y < FIELD_Y - 20) { a.state = 'gone'; if (!a.bounced) miss(); break; }
      }
      a.sync();
      if (a.fire && a.mesh.userData.flame) { a.mesh.userData.flame.scale.set(1 + Math.random() * 0.3, 1 + Math.random() * 0.3, 2 + Math.random()); if (Math.random() < 0.5) particles.emit(a.pos, { n: 1, speed: 0.4, size: 0.12, colors: ['#ffb347', '#ff7a2a'], up: 0.6, grav: -1, life: 0.5, flutter: 0 }); }
    } else {
      a.rest += dt;
    }
    const tr = trails.get(a);
    if (tr) {
      _s.crossVectors(a.vel.lengthSq() > 0.01 ? a.vel : _up, _up);
      if (_s.lengthSq() < 1e-6) _s.set(1, 0, 0); else _s.normalize();
      tr.update(dt, a.pos, _s, a.state === 'flying', 0.25);
    }
    if (a.state !== 'flying') {
      const inEnemy = a.mesh.parent && a.mesh.parent !== scene;
      const enemyGone = inEnemy && !a.mesh.parent.parent;
      if (a.state === 'gone' || a.rest > 8 || enemyGone) { removeArrow(a); arrows.splice(i, 1); }
    }
  }
  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i]; f.t += dt;
    const k = f.t / 0.35;
    f.m.scale.setScalar(0.5 + k * f.r); f.m.material.opacity = 0.85 * (1 - k);
    if (k >= 1) { scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); flashes.splice(i, 1); }
  }
}

// ---------------------------------------------------------------- the waves
const callbacks = {
  onGateHit(e) {
    if (state.mode !== 'play') return;
    state.gate = Math.max(0, state.gate - e.T.damage);
    world.gate.userData.shake = 1;
    sound.gateHit();
    particles.emit(new THREE.Vector3(e.pos.x, FIELD_Y + 1.2, PALISADE_Z - 0.2), { n: 10, speed: 3, size: 0.15, colors: ['#8a6040', '#c9a37a'], up: 2, grav: 8, flutter: 0, life: 0.9 });
    popups.spawn(`-${e.T.damage}`, new THREE.Vector3(e.pos.x, FIELD_Y + 3.5, PALISADE_Z), viewer, { color: '#ff6a5a' });
    world.door.material.color.setScalar(0.55 + 0.45 * (state.gate / GATE_MAX));
    pulse(0.35, 60);
    if (state.gate <= 0) endGame(); else refresh();
  },
  onBomb(e) {
    if (state.mode !== 'play') return;
    explode(e.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 2.5, 0);
    state.gate = Math.max(0, state.gate - e.T.damage);
    popups.spawn(`-${e.T.damage}`, e.pos.clone().add(new THREE.Vector3(0, 2, 0)), viewer, { color: '#ff6a5a', sub: 'BOMB!' });
    pulse(1, 200);
    if (state.gate <= 0) endGame(); else refresh();
  },
  onBomberLanded(e) {
    explode(e.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 3.5, 2);
  },
};

function updateWaves(dt) {
  if (state.mode !== 'play') return;
  if (state.phase === 'intro') {
    state.phaseT -= dt;
    if (state.phaseT <= 0) state.phase = 'fight';
  } else if (state.phase === 'fight') {
    state.spawnT -= dt;
    if (state.queue.length && state.spawnT <= 0) {
      const type = state.queue.shift();
      const e = horde.spawn(type, state.rnd);
      e.speed *= 1 + (state.wave - 1) * 0.035;
      state.spawnT = Math.max(0.6, 2.6 - state.wave * 0.16) * (0.6 + Math.random() * 0.8);
    }
    state.crowT -= dt;
    if (state.crowT <= 0) { horde.spawnCrow(); sound.caw(0); state.crowT = 22 + Math.random() * 16; }
    if (!state.queue.length && horde.alive === 0) {
      const bonus = state.wave * 100 + state.gate * 10;
      award(bonus, new THREE.Vector3(0, 0, -16), `+${bonus}`, `WAVE ${state.wave} CLEARED`, '#9fe0a8');
      sound.fanfare();
      state.phase = 'break'; state.phaseT = 4;
      refresh();
    }
  } else if (state.phase === 'break') {
    state.phaseT -= dt;
    if (state.phaseT <= 0) nextWave();
  }
}

// ---------------------------------------------------------------- trajectory guide
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 13, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const GUIDE_N = 22;
const guide = (() => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(GUIDE_N * 3), 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff6d8', size: 0.09, transparent: true, opacity: 0.75, depthWrite: false, fog: false, map: dotTexture() }));
  m.frustumCulled = false; m.visible = false; scene.add(m);
  return m;
})();
function showGuide(pos, dir, power, t) {
  const v = dir.clone().normalize().multiplyScalar(14 + Math.pow(power, 0.8) * 50);
  const arr = guide.geometry.attributes.position.array;
  const off = (t * 2) % 1;
  for (let k = 0; k < GUIDE_N; k++) {
    const tt = (k + off) * 0.03 + 0.03;
    arr[k * 3] = pos.x + v.x * tt; arr[k * 3 + 1] = pos.y + v.y * tt - 0.5 * GRAVITY * tt * tt; arr[k * 3 + 2] = pos.z + v.z * tt;
  }
  guide.geometry.attributes.position.needsUpdate = true;
  guide.material.color.set(state.fire > 0 ? '#ffb347' : '#fff6d8');
  guide.visible = true;
}

// ---------------------------------------------------------------- VR: bow in one hand, draw with the other
function controllerModel() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#3a3f48', flatShading: true });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.11, 10), mat);
  body.rotation.x = Math.PI / 2 - 0.4; body.position.set(0, -0.015, 0.045);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.007, 6, 24), new THREE.MeshLambertMaterial({ color: '#f4efe4' }));
  ring.position.set(0, 0.012, -0.02); ring.rotation.x = -0.6;
  g.add(body, ring);
  return g;
}

const vrBow = makeBow(); vrBow.visible = false; scene.add(vrBow);
const nocked = { arrow: null, fire: false, draw: 0, lastTick: 0 };
const hands = [0, 1].map((i) => {
  const ctrl = renderer.xr.getController(i);
  const grip = renderer.xr.getControllerGrip(i);
  const model = controllerModel(); grip.add(model);
  scene.add(ctrl, grip);
  const h = { i, ctrl, grip, model, source: null, pressed: false };
  ctrl.addEventListener('connected', (e) => { h.source = e.data; });
  ctrl.addEventListener('disconnected', () => { h.source = null; });
  ctrl.addEventListener('selectstart', () => onPress(h));
  ctrl.addEventListener('selectend', () => onRelease(h));
  ctrl.addEventListener('squeezestart', () => { if (h !== bowHand()) swapHands(); });
  return h;
});
let bowSide = 'left';
function bowHand() { return hands.find((h) => h.source?.handedness === bowSide) || hands[bowSide === 'left' ? 0 : 1]; }
function drawHand() { const b = bowHand(); return hands.find((h) => h !== b); }
function swapHands() { if (nocked.arrow) return; bowSide = bowSide === 'left' ? 'right' : 'left'; sound.nock(); }

const _bp = new THREE.Vector3(), _dp = new THREE.Vector3(), _dir = new THREE.Vector3(), _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), _upv = new THREE.Vector3(), _tip = new THREE.Vector3(), _loc = new THREE.Vector3();
function onPress(h) {
  sound.start();
  if (state.mode === 'over') { startGame(); return; }
  if (state.mode !== 'play' || h === bowHand() || nocked.arrow) return;
  bowHand().grip.getWorldPosition(_bp); h.grip.getWorldPosition(_dp);
  nocked.fire = state.fire > 0;
  nocked.arrow = makeArrow(nocked.fire); scene.add(nocked.arrow);
  nocked.draw = 0; nocked.lastTick = 0;
  sound.nock();
  pulse(0.3, 30, h);
}
function onRelease(h) {
  if (h !== drawHand() || !nocked.arrow) return;
  const power = nocked.draw;
  scene.remove(nocked.arrow); nocked.arrow = null;
  guide.visible = false; sound.setDraw(0);
  setString(vrBow, null);
  if (power < 0.08) return;
  shoot(_tip.clone(), _dir.clone(), power, true);
}

function updateVR(t) {
  const vr = isVR();
  vrBow.visible = vr;
  for (const h of hands) h.model.visible = vr && h !== bowHand();
  if (!vr) return;
  const bh = bowHand(), dh = drawHand();
  bh.grip.getWorldPosition(_bp); bh.grip.getWorldQuaternion(_q);
  if (nocked.arrow) {
    dh.grip.getWorldPosition(_dp);
    _dir.subVectors(_bp, _dp);
    const dist = _dir.length(); _dir.divideScalar(Math.max(dist, 1e-4));
    nocked.draw = clamp((dist - 0.14) / 0.5, 0, 1);
    // the bow turns to line up with the arrow; keep the hand's own "up"
    _upv.set(0, 1, 0).applyQuaternion(_q);
    _m4.lookAt(_bp, _tip.copy(_bp).add(_dir), _upv);
    vrBow.quaternion.setFromRotationMatrix(_m4);
    vrBow.position.copy(_bp);
    vrBow.updateMatrixWorld();
    setString(vrBow, vrBow.worldToLocal(_loc.copy(_dp)));
    _tip.copy(_dp).addScaledVector(_dir, ARROW_LEN);
    aimMesh(nocked.arrow, _tip, _dir);
    if (nocked.draw > 0.05) showGuide(_tip, _dir, nocked.draw, t); else guide.visible = false;
    sound.setDraw(nocked.draw);
    const tick = Math.floor(nocked.draw * 10);
    if (tick !== nocked.lastTick) { nocked.lastTick = tick; pulse(0.08 + nocked.draw * 0.35, 18, dh); }
    if (nocked.draw >= 1) pulse(0.12, 16, dh);
  } else {
    // resting: bow points where the hand points
    vrBow.position.copy(_bp); vrBow.quaternion.copy(_q);
    vrBow.rotateX(-0.5);
    setString(vrBow, null);
  }
}

// ---------------------------------------------------------------- mouse / touch
const deskBow = makeBow(); deskBow.scale.setScalar(0.5); camera.add(deskBow);
const deskArrow = makeArrow(false); deskArrow.visible = false; deskArrow.scale.setScalar(0.62); camera.add(deskArrow);
const deskFireArrow = makeArrow(true); deskFireArrow.visible = false; deskFireArrow.scale.setScalar(0.62); camera.add(deskFireArrow);
const desk = { down: false, charge: 0, aim: new THREE.Vector2(0, -0.1), look: new THREE.Vector3(0, -5, -40) };
const ray = new THREE.Raycaster();
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => {
  if (isVR() || state.mode === 'title') return;
  sound.start();
  if (state.mode === 'over') { startGame(); return; }
  desk.down = true; desk.charge = 0; setAim(e);
  sound.nock();
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => setAim(e));
canvas.addEventListener('pointerup', () => {
  if (!desk.down) return;
  desk.down = false; sound.setDraw(0); guide.visible = false;
  const power = easeCharge();
  if (power < 0.05) return;
  const { pos, dir } = deskShot();
  shoot(pos, dir, power, false);
});
function setAim(e) { desk.aim.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); }
const easeCharge = () => 0.5 - 0.5 * Math.cos(Math.min(desk.charge, 1) * Math.PI);
function deskShot() {
  ray.setFromCamera(desk.aim, camera);
  const dir = ray.ray.direction.clone();
  const pos = camera.position.clone().addScaledVector(dir, 0.6).add(new THREE.Vector3(0, -0.12, 0));
  return { pos, dir };
}

function updateDesktop(dt, t) {
  const show = !isVR() && state.mode !== 'title';
  deskBow.visible = show;
  if (isVR()) { deskArrow.visible = deskFireArrow.visible = false; return; }
  // the view leans a little toward where you aim
  const look = new THREE.Vector3(desk.aim.x * 14, -6 + desk.aim.y * 7, -36);
  desk.look.lerp(look, clamp(dt * 2, 0, 1));
  camera.lookAt(desk.look);
  camera.updateMatrixWorld();
  ray.setFromCamera(desk.aim, camera);
  const local = camera.worldToLocal(ray.ray.at(20, new THREE.Vector3()));
  const k = desk.down ? easeCharge() : 0;
  const bowPos = new THREE.Vector3(0.1 + desk.aim.x * 0.03, -0.17 + desk.aim.y * 0.03, -0.62);
  deskBow.position.copy(bowPos);
  _m4.lookAt(bowPos, local, new THREE.Vector3(0.55, 1, 0).normalize());
  deskBow.quaternion.setFromRotationMatrix(_m4);
  const arrowMesh = state.fire > 0 ? deskFireArrow : deskArrow;
  (state.fire > 0 ? deskArrow : deskFireArrow).visible = false;
  if (desk.down) {
    desk.charge += dt * 1.1;
    const dirL = local.clone().sub(bowPos).normalize();
    const nock = bowPos.clone().addScaledVector(dirL, -(0.07 + k * 0.26));
    deskBow.updateMatrix();
    const inv = deskBow.matrix.clone().invert();
    setString(deskBow, nock.clone().applyMatrix4(inv));
    arrowMesh.visible = true;
    aimMesh(arrowMesh, nock.clone().addScaledVector(dirL, ARROW_LEN * 0.62), dirL);
    const { pos, dir } = deskShot();
    showGuide(pos, dir, k, t);
    sound.setDraw(k);
    chargeBar.style.width = `${Math.round(k * 100)}%`; chargeWrap.style.opacity = 1;
  } else {
    setString(deskBow, null);
    arrowMesh.visible = state.mode === 'play';
    if (arrowMesh.visible) {
      const dirL = local.clone().sub(bowPos).normalize();
      aimMesh(arrowMesh, bowPos.clone().addScaledVector(dirL, ARROW_LEN * 0.62 - 0.07), dirL);
    }
    chargeWrap.style.opacity = 0;
  }
}

// ---------------------------------------------------------------- HTML overlay
const $ = (id) => document.getElementById(id);
const hud = { score: $('score'), wave: $('wave'), best: $('best'), gate: $('gateBar'), fire: $('fire'), combo: $('combo'), msg: $('msg') };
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
  bowSide = leftHanded() ? 'right' : 'left';
  try {
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
    await renderer.xr.setSession(session);
    overlay.classList.add('hidden'); $('hud').classList.add('hidden');
    startGame();
    session.addEventListener('end', () => { overlay.classList.remove('hidden'); state.mode = 'title'; horde.clear(); refresh(); });
  } catch (err) { vrBtn.textContent = 'Could not start VR'; console.error(err); }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------- loop
let lastT = performance.now();
let elapsed = 0;
refresh();

function frame(dt) {
  elapsed += dt;
  if (isVR()) renderer.xr.getCamera().getWorldPosition(viewer); else camera.getWorldPosition(viewer);
  world.update(elapsed, dt);
  updateWaves(dt);
  horde.update(dt, elapsed, callbacks);
  updateVR(elapsed);
  updateDesktop(dt, elapsed);
  updateArrows(dt);
  particles.update(dt);
  popups.update(dt);
  sound.update(dt);
}

renderer.setAnimationLoop(() => {
  const now = performance.now(); const dt = Math.min((now - lastT) / 1000, 1 / 30); lastT = now;
  frame(dt);
  renderer.render(scene, camera);
});

// Test hooks (used by automated checks; harmless in play).
window.__game = {
  state, horde, arrows, camera, startGame, hands, nocked,
  shootAt(x, y, z, power = 1) { const from = new THREE.Vector3(0, 1.5, -0.6); return shoot(from, new THREE.Vector3(x, y, z).sub(from), power, false); },
  shootDir(dx, dy, dz, power = 1) { return shoot(new THREE.Vector3(0, 1.5, -0.6), new THREE.Vector3(dx, dy, dz), power, false); },
  tick(seconds) { for (let k = 0; k < seconds * 60; k++) frame(1 / 60); },
  seed(n) { state.rnd = mulberry32(n); },
};
