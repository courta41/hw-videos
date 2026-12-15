// Stack-It: a WebXR tower-building game for Meta Quest (also playable with a mouse or touch).
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createWorld, PED, DISPENSER, ISLAND_R } from './world.js';
import { SHAPES, COLORS, makeBag, buildMesh, buildColliders, hullPoints } from './shapes.js';
import { Particles, Popups } from './fx.js';
import { Sound } from './audio.js';
import { Board } from './ui.js';
import { clamp, mulberry32 } from './noise.js';
import { LEVELS, loadProgress, saveProgress, starsFor, unlockedUpTo } from './levels.js';

const STEP = 1 / 120;

async function main() {
  await RAPIER.init();

  // -------------------------------------------------------------- renderer + scene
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
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.03, 3000);
  camera.position.set(0.1, 1.5, 1.15);
  scene.add(camera);

  const world = createWorld(scene);
  const particles = new Particles(scene, 500);
  const popups = new Popups(scene);
  const sound = new Sound();
  const board = new Board(scene, new THREE.Vector3(-1.0, 1.25, -0.95), 0.55);

  // -------------------------------------------------------------- physics
  const phys = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  phys.timestep = STEP;
  phys.integrationParameters.numSolverIterations = 8;
  const events = new RAPIER.EventQueue(true);
  const ground = phys.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.25, 0));
  phys.createCollider(RAPIER.ColliderDesc.cylinder(0.25, ISLAND_R).setFriction(0.9), ground);
  const column = phys.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(PED.x, (PED.top - 0.08) / 2, PED.z));
  phys.createCollider(RAPIER.ColliderDesc.cylinder((PED.top - 0.08) / 2, 0.24), column);
  const slabY = PED.top - 0.04;
  const slab = phys.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(PED.x, slabY, PED.z));
  let slabCollider = phys.createCollider(RAPIER.ColliderDesc.cuboid(PED.half, 0.04, PED.half).setFriction(1.0), slab);
  let plinthHalf = PED.half;
  // Levels can make the plinth top smaller.
  function setPlinth(half) {
    if (half === plinthHalf) return;
    phys.removeCollider(slabCollider, true);
    slabCollider = phys.createCollider(RAPIER.ColliderDesc.cuboid(half, 0.04, half).setFriction(1.0), slab);
    plinthHalf = half;
    slabMesh.scale.set(half / PED.half, 1, half / PED.half);
    markerFrame.scale.set(1.3 * half / PED.half, 1.3 * half / PED.half, 1);
  }
  const slabMesh = new THREE.Mesh(new RoundedBoxGeometry(PED.half * 2, 0.08, PED.half * 2, 2, 0.012), new THREE.MeshLambertMaterial({ color: '#b98a5e' }));
  slabMesh.castShadow = true; slabMesh.receiveShadow = true; scene.add(slabMesh);

  // -------------------------------------------------------------- game state
  const state = {
    mode: 'title', phase: 'ready', phaseT: 0, calm: 0, left: 0, placed: 0, height: 0, maxHeight: 0,
    lv: 0, progress: loadProgress(), stars: 0, passed: false, timeLeft: 0, spawnDelay: -1, measureT: 0,
    best: 0, newBest: false, message: '', alert: false, level: 0, finalQuake: false,
    quake: null, bag: [], bagI: 0, rnd: Math.random, onTower: 0,
  };
  const blocks = [];
  const byCollider = new Map();
  let current = null; // the block in the dispenser or in your hand
  const wind = new THREE.Vector3();
  let windStrength = 0, windAngle = 0;
  const viewer = new THREE.Vector3();
  const isVR = () => renderer.xr.isPresenting;
  const L = () => LEVELS[state.lv];

  function refresh() {
    const next = state.bag[state.bagI] ? SHAPES[state.bag[state.bagI]].name : '';
    const lvl = L();
    board.draw({ ...state, next: state.left > 0 ? next : '', vr: isVR(), levelName: `${state.lv + 1}. ${lvl.name}`, tip: lvl.tip, targets: lvl.stars, timed: !!lvl.timed, hasNext: state.lv < LEVELS.length - 1,
      windText: windStrength > 0.05 ? `Wind: ${windStrength < 0.4 ? 'breezy' : windStrength < 0.7 ? 'gusty' : 'stormy'}` : '' });
    hud.level.textContent = `${state.lv + 1}. ${lvl.name}`;
    hud.height.textContent = `${state.height} cm`;
    hud.best.textContent = `${state.best} cm`;
    hud.leftLabel.textContent = lvl.timed ? 'TIME' : 'BLOCKS LEFT';
    hud.left.textContent = lvl.timed ? `${Math.ceil(Math.max(state.timeLeft, 0))}s` : state.left;
    hud.target.textContent = lvl.stars.map((c, i) => `${'★'.repeat(i + 1)} ${c}`).join('  ');
    $('endBtns').classList.toggle('hidden', !(state.mode === 'over' && !isVR()));
    if (state.mode !== 'title' && !isVR()) $('turns').classList.toggle('hidden', state.mode === 'over');
    $('nextLevel').classList.toggle('hidden', !(state.passed && state.lv < LEVELS.length - 1));
    hud.next.textContent = current ? SHAPES[current.key].name : '';
    hud.msg.textContent = state.mode === 'over' ? `${state.height} cm · ${'★'.repeat(state.stars)}${'☆'.repeat(3 - state.stars)} · ${state.passed ? 'level passed!' : `${lvl.stars[0]} cm to pass`}` : state.message;
    hud.msg.style.color = state.alert ? '#ffd0c8' : '#ffffff';
  }

  // -------------------------------------------------------------- blocks
  function makeBlock(key, pos, quat) {
    const color = COLORS[blocks.length % COLORS.length];
    const mesh = buildMesh(key, color);
    scene.add(mesh);
    const body = phys.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x, pos.y, pos.z).setRotation(quat).setCcdEnabled(true));
    const b = { key, mesh, body, state: 'dispenser', pts: hullPoints(key), color, size: 0, hand: null, offset: new THREE.Vector3(), rotOffset: new THREE.Quaternion() };
    for (const cd of buildColliders(key, L().friction ?? 0.9)) {
      cd.setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
      const c = phys.createCollider(cd, body);
      byCollider.set(c.handle, b);
    }
    b.size = Math.max(...b.pts.map((p) => p.length())) * 2;
    blocks.push(b);
    return b;
  }

  function removeBlock(b) {
    scene.remove(b.mesh);
    for (let i = 0; i < b.body.numColliders(); i++) byCollider.delete(b.body.collider(i).handle);
    phys.removeRigidBody(b.body);
    const i = blocks.indexOf(b); if (i >= 0) blocks.splice(i, 1);
    if (current === b) current = null;
  }

  function spawnNext() {
    if (state.left <= 0) return;
    if (state.bagI >= state.bag.length) state.bag.push(...makeBag(state.rnd, L().pool, 40).slice(1));
    const key = state.bag[state.bagI++];
    const q = new THREE.Quaternion();
    current = makeBlock(key, DISPENSER, q);
    current.spin = 0;
    state.left--;
    state.phase = 'ready';
    state.message = state.placed === 0 ? (isVR() ? 'Pull a trigger to take the block' : 'Click to pick up the block') : '';
    state.alert = false;
    sound.appear();
    particles.emit(DISPENSER, { n: 16, speed: 0.6, size: 0.025, up: 0.3, grav: 0.3, life: 0.8 });
    refresh();
  }

  function setDynamic(b, vel) {
    b.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    b.body.setLinvel(vel ? { x: vel.x, y: vel.y, z: vel.z } : { x: 0, y: 0, z: 0 }, true);
    b.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    b.state = 'free';
  }

  const _p = new THREE.Vector3(), _q = new THREE.Quaternion();
  function blockPose(b) {
    const t = b.body.translation(), r = b.body.rotation();
    _p.set(t.x, t.y, t.z); _q.set(r.x, r.y, r.z, r.w);
  }
  function extent(b) {
    blockPose(b);
    let lo = Infinity, hi = -Infinity;
    const v = new THREE.Vector3();
    for (const p of b.pts) { v.copy(p).applyQuaternion(_q).add(_p); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
    return { lo, hi, x: _p.x, z: _p.z, y: _p.y };
  }

  // Tower height in cm from blocks still on the plinth; blocks that fell are marked lost.
  function measure() {
    let top = PED.top, on = 0;
    for (const b of blocks) {
      if (b.state !== 'free') continue;
      const e = extent(b);
      const onPlinth = e.lo > PED.top - 0.05 && Math.abs(e.x - PED.x) < 0.9 && Math.abs(e.z - PED.z) < 0.9;
      if (!onPlinth) {
        b.state = 'lost';
        sound.lost();
        popups.spawn('LOST', new THREE.Vector3(e.x, Math.max(e.y, 0.2) + 0.25, e.z), viewer, { color: '#ffb3a8' });
        b.mesh.traverse((o) => { if (o.material && !Array.isArray(o.material)) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; } });
        continue;
      }
      on++;
      top = Math.max(top, e.hi);
    }
    state.onTower = on;
    return Math.round((top - PED.top) * 100);
  }

  function motion() {
    let m = 0;
    for (const b of blocks) {
      if (b.state !== 'free') continue;
      const v = b.body.linvel(), w = b.body.angvel();
      m = Math.max(m, Math.hypot(v.x, v.y, v.z) + 0.05 * Math.hypot(w.x, w.y, w.z));
    }
    return m;
  }

  // -------------------------------------------------------------- game flow
  function startGame(lv = state.lv) {
    for (const b of [...blocks]) removeBlock(b);
    current = null;
    state.lv = clamp(lv, 0, LEVELS.length - 1);
    const lvl = L();
    Object.assign(state, { mode: 'play', phase: 'ready', left: lvl.timed ? Infinity : lvl.blocks, placed: 0, height: 0, maxHeight: 0, newBest: false, message: '', alert: false, level: 0, quake: null, finalQuake: false, onTower: 0,
      stars: 0, passed: false, timeLeft: lvl.timed || 0, spawnDelay: -1, measureT: 0, best: state.progress.best[state.lv] || 0 });
    state.bag = makeBag(state.rnd, lvl.pool, (lvl.blocks || 60) + 2); state.bagI = 0;
    setPlinth(lvl.plinth || PED.half);
    quakeOffset.set(0, 0, 0); sound.setRumble(0);
    placeBestFlag(); placeStarLines();
    popups.spawn(`LEVEL ${state.lv + 1}`, new THREE.Vector3(PED.x, PED.top + 0.55, PED.z), viewer, { color: '#ffd36b', big: true, sub: lvl.name });
    windStrength = 0; sound.setWind(0);
    marker.visible = false;
    spawnNext();
  }

  function endGame() {
    state.mode = 'over'; state.phase = 'done';
    if (current) { removeBlock(current); current = null; }
    for (const h of hands) h.block = null;
    desk.hand.block = null;
    state.stars = starsFor(state.lv, state.height);
    state.passed = state.stars > 0;
    const p = state.progress;
    if (state.height > (p.best[state.lv] || 0)) { p.best[state.lv] = state.height; state.newBest = state.height > 0; }
    p.stars[state.lv] = Math.max(p.stars[state.lv] || 0, state.stars);
    saveProgress(p);
    state.best = p.best[state.lv] || 0; placeBestFlag();
    state.message = '';
    if (state.passed) sound.fanfare(); else sound.lost();
    const top = new THREE.Vector3(PED.x, PED.top + state.height / 100 + 0.15, PED.z);
    particles.emit(top, { n: 120, speed: 2.2, size: 0.05, up: 2, grav: 2, life: 2.6 });
    popups.spawn(`${'★'.repeat(state.stars)}${'☆'.repeat(3 - state.stars)}`, top.clone().add(new THREE.Vector3(0, 0.1, 0)), viewer, { color: state.passed ? '#ffd36b' : '#cfd8e0', big: true, sub: `${state.height} cm${state.newBest ? ' · NEW BEST' : ''}` });
    refresh();
  }

  function release(b, vel) {
    if (!b || b.state !== 'held') return;
    const h = b.hand; if (h) h.block = null;
    b.hand = null;
    const v = vel ? vel.clone() : null;
    if (v && v.length() > 2) v.setLength(2);
    setDynamic(b, v);
    sound.drop();
    if (b === current) {
      current = null; state.message = '';
      if (L().timed) { state.placed++; state.spawnDelay = 0.35; }
      else { state.phase = 'settle'; state.phaseT = 0; state.calm = 0; }
      refresh();
    }
  }

  function evaluate() {
    const before = state.height;
    state.height = measure();
    if (state.height > state.maxHeight) state.maxHeight = state.height;
    const top = new THREE.Vector3(PED.x, PED.top + state.height / 100, PED.z);
    if (state.height > before) {
      const gained = state.height - before;
      popups.spawn(`+${gained} cm`, top.clone().add(new THREE.Vector3(0.2, 0.12, 0)), viewer, { color: '#9fe0a8' });
      sound.ding(Math.floor(state.height / 20));
      if (state.height > state.best && before <= state.best && state.best > 0) { popups.spawn('RECORD HEIGHT!', top.clone().add(new THREE.Vector3(0, 0.3, 0)), viewer, { color: '#ffd36b' }); sound.fanfare(); }
    } else if (state.height < before) {
      popups.spawn(`-${before - state.height} cm`, top.clone().add(new THREE.Vector3(0.2, 0.12, 0)), viewer, { color: '#ffb3a8' });
    }
    moveMarker();
    refresh();
  }

  function startQuake(level, final) {
    state.phase = 'quake'; state.phaseT = 0;
    state.quake = { level, final, dur: final ? 4 : 3, warn: 1.2 };
    state.message = final ? 'FINAL QUAKE! Will it stand?' : 'Earthquake coming!';
    state.alert = true;
    sound.warn();
    refresh();
  }

  function afterSettled() {
    evaluate();
    if (state.phase === 'after-quake') {
      state.alert = false;
      if (state.quake?.final) { endGame(); return; }
      state.quake = null;
      spawnNext();
      return;
    }
    state.placed++;
    const lvl = L();
    if (state.left <= 0) { if (lvl.finalQuake === false) endGame(); else startQuake(state.level + 1, true); }
    else if (lvl.quakeEvery && state.placed % lvl.quakeEvery === 0) { state.level++; startQuake(state.level, false); }
    else spawnNext();
  }

  function updateFlow(dt, t) {
    if (state.mode !== 'play') return;
    state.phaseT += dt;
    if (L().timed && state.phase === 'ready') {
      // against the clock: blocks keep coming and the height is checked as you go
      state.timeLeft -= dt;
      if (state.spawnDelay >= 0) { state.spawnDelay -= dt; if (state.spawnDelay < 0) spawnNext(); }
      state.measureT -= dt;
      if (state.measureT <= 0) { state.measureT = 0.5; evaluate(); }
      if (Math.ceil(state.timeLeft) !== Math.ceil(state.timeLeft + dt)) { refresh(); if (state.timeLeft <= 5) sound.warn(); }
      if (state.timeLeft <= 0) {
        if (current && current.state === 'held') release(current, null);
        if (current) { removeBlock(current); current = null; }
        state.quake = { final: true };
        state.phase = 'after-quake'; state.phaseT = 0; state.calm = 0; state.message = 'Time! Hold steady…'; state.alert = true;
        refresh();
      }
    }
    if (state.phase === 'settle' || state.phase === 'after-quake') {
      state.calm = motion() < 0.04 ? state.calm + dt : 0;
      if (state.calm > 0.6 || state.phaseT > 6) afterSettled();
    } else if (state.phase === 'quake') {
      const q = state.quake;
      const tt = state.phaseT - q.warn;
      let off = 0, offZ = 0, k = 0;
      if (tt > 0 && tt < q.dur) {
        k = Math.sin((tt / q.dur) * Math.PI);
        const A = (0.004 + 0.002 * (q.level + (L().quakeBoost || 0))) * k;
        off = Math.sin(tt * Math.PI * 2 * 5.5) * A + Math.sin(tt * Math.PI * 2 * 9.1) * A * 0.35;
        offZ = Math.sin(tt * Math.PI * 2 * 4.3 + 1) * A * 0.7;
        if (Math.random() < 0.3) for (const h of hands) h.source?.gamepad?.hapticActuators?.[0]?.pulse?.(0.2 + k * 0.5, 30);
        if (Math.random() < 0.15) particles.emit(new THREE.Vector3(PED.x + (Math.random() - 0.5) * 0.6, 0.05, PED.z + (Math.random() - 0.5) * 0.6), { n: 2, speed: 0.4, size: 0.04, colors: ['#a89c90', '#8a6446'], up: 0.6, grav: 3, life: 0.7, flutter: 0 });
      }
      quakeOffset.set(off, 0, offZ);
      sound.setRumble(k);
      if (tt >= q.dur) { quakeOffset.set(0, 0, 0); sound.setRumble(0); state.phase = 'after-quake'; state.phaseT = 0; state.calm = 0; state.message = 'Hold steady…'; refresh(); }
    }
    // wind picks up after the first quake
    const lvl = L();
    const target = state.mode !== 'play' || lvl.wind === 0 ? 0 : lvl.wind !== undefined ? lvl.wind + state.level * 0.12 : state.level >= 1 ? 0.25 + state.level * 0.2 : 0;
    windStrength += (target - windStrength) * clamp(dt * 0.5, 0, 1);
    windAngle += dt * 0.05;
    const gust = 0.55 + 0.45 * Math.sin(t * 0.8) * Math.sin(t * 0.31 + 1.3);
    wind.set(Math.cos(windAngle), 0, Math.sin(windAngle) * 0.4).normalize().multiplyScalar(windStrength * gust);
    sound.setWind(windStrength * gust);
  }
  const quakeOffset = new THREE.Vector3();

  // -------------------------------------------------------------- height marker + best flag
  function labelSprite(text, color) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 96;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
    s.renderOrder = 10;
    s.userData.draw = (txt) => {
      const g = c.getContext('2d'); g.clearRect(0, 0, 256, 96);
      g.fillStyle = color; g.beginPath(); g.roundRect(8, 12, 240, 72, 24); g.fill();
      g.font = '900 46px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#20304a'; g.fillText(txt, 128, 64);
      s.material.map.colorSpace = THREE.SRGBColorSpace; s.material.map.needsUpdate = true;
    };
    s.userData.draw(text);
    s.scale.set(0.16, 0.06, 1);
    return s;
  }
  const marker = new THREE.Group();
  const markerFrame = new THREE.Mesh(new THREE.RingGeometry(0.33, 0.345, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: '#7fe0ff', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  markerFrame.rotation.x = -Math.PI / 2; markerFrame.scale.set(1.3, 1.3, 1);
  const markerLabel = labelSprite('0 cm', '#bff0ff'); markerLabel.position.set(0.42, 0.03, 0);
  marker.add(markerFrame, markerLabel); marker.position.set(PED.x, PED.top, PED.z); marker.visible = false; scene.add(marker);
  let markerY = PED.top;
  function moveMarker() { markerY = PED.top + state.height / 100; marker.visible = state.height > 0; markerLabel.userData.draw(`${state.height} cm`); }

  const bestFlag = new THREE.Group();
  const bestLine = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.008, 0.008), new THREE.MeshBasicMaterial({ color: '#ffcf3f' }));
  const bestLabel = labelSprite('BEST', '#ffd36b'); bestLabel.position.set(-0.36, 0, 0); bestLabel.scale.set(0.2, 0.075, 1);
  bestFlag.add(bestLine, bestLabel); scene.add(bestFlag);
  function placeBestFlag() {
    bestFlag.visible = state.best > 0;
    bestFlag.position.set(PED.x - 0.3, PED.top + state.best / 100, PED.z - 0.34);
    bestLabel.userData.draw(`BEST ${state.best}`);
  }
  placeBestFlag();

  // the star heights for this level, marked beside the ruler
  const starLines = [0, 1, 2].map((i) => {
    const g = new THREE.Group();
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.006, 0.006), new THREE.MeshBasicMaterial({ color: ['#9fe0a8', '#7fd0ff', '#d9a8ff'][i], transparent: true, opacity: 0.8 }));
    line.position.x = 0.15;
    const lbl = labelSprite('', ['#9fe0a8', '#7fd0ff', '#d9a8ff'][i]); lbl.position.set(0.38, 0, 0); lbl.scale.set(0.15, 0.056, 1);
    g.add(line, lbl); g.userData.lbl = lbl; scene.add(g);
    return g;
  });
  function placeStarLines() {
    L().stars.forEach((cm, i) => {
      const g = starLines[i];
      g.position.set(PED.x - 0.38, PED.top + cm / 100, PED.z - 0.34);
      g.userData.lbl.userData.draw(`${'★'.repeat(i + 1)} ${cm}`);
    });
  }
  placeStarLines();

  // -------------------------------------------------------------- wind streaks
  const STREAKS = 26;
  const streakMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.005, 0.005), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }), STREAKS);
  streakMesh.frustumCulled = false; scene.add(streakMesh);
  const streaks = Array.from({ length: STREAKS }, () => ({ p: new THREE.Vector3((Math.random() - 0.5) * 6, 0.5 + Math.random() * 2.5, -0.5 + (Math.random() - 0.5) * 6), s: 0.6 + Math.random() * 0.8 }));
  const _sm = new THREE.Matrix4(), _sq = new THREE.Quaternion(), _ss = new THREE.Vector3();
  function updateStreaks(dt) {
    const ws = wind.length();
    streakMesh.visible = ws > 0.05;
    if (!streakMesh.visible) return;
    streakMesh.material.opacity = clamp(ws * 0.5, 0, 0.55);
    const dir = wind.clone().normalize();
    _sq.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
    streaks.forEach((s, i) => {
      s.p.addScaledVector(dir, dt * (2 + ws * 6) * s.s);
      if (s.p.x - PED.x > 3.5 || s.p.x - PED.x < -3.5 || Math.abs(s.p.z - PED.z) > 3.5) { s.p.set(PED.x - dir.x * 3.4 + (Math.random() - 0.5) * dir.z * 6, 0.5 + Math.random() * 2.5, PED.z - dir.z * 3.4 + (Math.random() - 0.5) * 6 * Math.abs(dir.x)); }
      _sm.compose(s.p, _sq, _ss.set(s.s, 1, 1)); streakMesh.setMatrixAt(i, _sm);
    });
    streakMesh.instanceMatrix.needsUpdate = true;
  }

  // -------------------------------------------------------------- physics step
  const _target = new THREE.Vector3(), _tq = new THREE.Quaternion(), _cur = new THREE.Vector3(), _curQ = new THREE.Quaternion();
  let acc = 0;
  function physicsStep(dt, t) {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 6) {
      acc -= STEP; n++;
      slab.setNextKinematicTranslation({ x: PED.x + quakeOffset.x, y: slabY, z: PED.z + quakeOffset.z });
      for (const b of blocks) {
        if (b.state === 'dispenser') {
          b.spin = (b.spin || 0) + STEP * 0.8;
          _tq.setFromEuler(new THREE.Euler(0, b.spin, 0));
          b.body.setNextKinematicTranslation({ x: DISPENSER.x, y: DISPENSER.y + Math.sin(t * 2) * 0.01, z: DISPENSER.z });
          b.body.setNextKinematicRotation(_tq);
        } else if (b.state === 'held') {
          holdTarget(b, _target, _tq);
          const tr = b.body.translation(); _cur.set(tr.x, tr.y, tr.z);
          const maxMove = (b.hand && b.hand.vr ? 6 : 2.0) * STEP;
          const d = _target.clone().sub(_cur); if (d.length() > maxMove) d.setLength(maxMove);
          _cur.add(d);
          const r = b.body.rotation(); _curQ.set(r.x, r.y, r.z, r.w).slerp(_tq, b.hand && b.hand.vr ? 0.5 : 0.15);
          b.body.setNextKinematicTranslation(_cur); b.body.setNextKinematicRotation(_curQ);
        } else if (b.state === 'free' || b.state === 'lost') {
          b.body.resetForces(false);
          if (windStrength > 0.02 && b.state === 'free') {
            const y = b.body.translation().y;
            const k = clamp((y - PED.top) / 0.8, 0.1, 1.6) * b.size * 2.2;
            b.body.addForce({ x: wind.x * k, y: 0, z: wind.z * k }, true);
          }
        }
      }
      phys.step(events);
      events.drainCollisionEvents((h1, h2, started) => {
        if (!started) return;
        const b = byCollider.get(h1) || byCollider.get(h2);
        if (!b || b.state === 'dispenser') return;
        const v = b.body.linvel();
        const sp = Math.hypot(v.x, v.y, v.z);
        if (sp > 0.08) sound.clack(b.size, sp);
      });
    }
    if (acc > STEP * 6) acc = 0;
    for (const b of [...blocks]) {
      const tr = b.body.translation(), r = b.body.rotation();
      b.mesh.position.set(tr.x, tr.y, tr.z); b.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      if (tr.y < -4) removeBlock(b);
    }
    const st = slab.translation(); slabMesh.position.set(st.x, st.y, st.z);
  }

  // -------------------------------------------------------------- VR hands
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
  const _hp = new THREE.Vector3(), _hq = new THREE.Quaternion();
  const hands = [0, 1].map((i) => {
    const ctrl = renderer.xr.getController(i);
    const grip = renderer.xr.getControllerGrip(i);
    grip.add(controllerModel());
    scene.add(ctrl, grip);
    const h = { i, ctrl, grip, source: null, block: null, hist: [], vr: true, buttons: 0 };
    ctrl.addEventListener('connected', (e) => { h.source = e.data; });
    ctrl.addEventListener('disconnected', () => { h.source = null; });
    const down = (kind) => { h.buttons++; sound.start(); grabWith(h, kind); };
    const up = () => { h.buttons = Math.max(0, h.buttons - 1); if (h.buttons === 0 && h.block) release(h.block, handVelocity(h)); };
    ctrl.addEventListener('selectstart', () => down('trigger')); ctrl.addEventListener('squeezestart', () => down('grip'));
    ctrl.addEventListener('selectend', up); ctrl.addEventListener('squeezeend', up);
    return h;
  });

  // After a game: trigger = next level if you passed (otherwise try again), grip = try again.
  function afterGameChoice(kind) {
    if (kind === 'trigger' && state.passed && state.lv < LEVELS.length - 1) startGame(state.lv + 1);
    else startGame(state.lv);
  }

  function grabWith(h, kind) {
    if (state.mode === 'over') { afterGameChoice(kind); return; }
    if (state.mode !== 'play' || state.phase !== 'ready' || !current) return;
    const b = current;
    if (b.hand === h) return;
    if (b.hand) b.hand.block = null; // swap hands
    h.grip.getWorldPosition(_hp); h.grip.getWorldQuaternion(_hq);
    const tr = b.body.translation(), r = b.body.rotation();
    const bp = new THREE.Vector3(tr.x, tr.y, tr.z), bq = new THREE.Quaternion(r.x, r.y, r.z, r.w);
    const inv = _hq.clone().invert();
    if (bp.distanceTo(_hp) < 0.2) b.offset.copy(bp).sub(_hp).applyQuaternion(inv);
    else b.offset.set(0, 0, -0.07 - b.size * 0.3); // pulled from the dispenser into your hand
    b.rotOffset.copy(inv).multiply(bq);
    b.hand = h; h.block = b; h.hist.length = 0;
    b.state = 'held';
    sound.grab();
    h.source?.gamepad?.hapticActuators?.[0]?.pulse?.(0.3, 30);
    state.message = state.placed === 0 ? 'Place it on the plinth and let go' : '';
    refresh();
  }

  function holdTarget(b, outP, outQ) {
    const h = b.hand;
    if (h && h.vr) {
      h.grip.getWorldPosition(_hp); h.grip.getWorldQuaternion(_hq);
      outP.copy(b.offset).applyQuaternion(_hq).add(_hp);
      outQ.copy(_hq).multiply(b.rotOffset);
    } else {
      outP.copy(desk.target); outQ.copy(desk.q);
    }
  }

  function handVelocity(h) {
    const hist = h.hist;
    if (hist.length < 2) return new THREE.Vector3();
    const a = hist[0], b = hist[hist.length - 1];
    const dt = b.t - a.t; if (dt < 1e-3) return new THREE.Vector3();
    return b.p.clone().sub(a.p).divideScalar(dt);
  }

  function updateHands(t) {
    for (const h of hands) {
      if (!h.block) continue;
      h.grip.getWorldPosition(_hp);
      h.hist.push({ t, p: _hp.clone() });
      while (h.hist.length > 2 && t - h.hist[0].t > 0.08) h.hist.shift();
    }
  }

  // -------------------------------------------------------------- mouse / touch
  const desk = { target: new THREE.Vector3(), q: new THREE.Quaternion(), yaw: 0, roll: 0, aim: new THREE.Vector2(), hand: { vr: false, block: null } };
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -PED.z);
  const canvas = renderer.domElement;
  function setAim(e) { desk.aim.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); updateDeskTarget(); }
  function updateDeskTarget() {
    ray.setFromCamera(desk.aim, camera);
    const p = new THREE.Vector3();
    if (!ray.ray.intersectPlane(plane, p)) return;
    desk.target.set(clamp(p.x, PED.x - 0.75, PED.x + 0.75), clamp(p.y, PED.top + 0.03, 3), PED.z);
  }
  function updateDeskQ() { desk.q.setFromEuler(new THREE.Euler(0, desk.yaw, desk.roll, 'YXZ')); }
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (isVR() || state.mode === 'title') return;
    sound.start();
    if (e.button === 2) { rotate('roll'); return; }
    if (state.mode === 'over') return;
    if (state.phase !== 'ready' || !current || current.state === 'held') return;
    setAim(e);
    desk.yaw = 0; desk.roll = 0; updateDeskQ();
    current.state = 'held'; current.hand = desk.hand; desk.hand.block = current;
    sound.grab();
    state.message = state.placed === 0 ? 'Move it over the plinth, let go to drop. Scroll or Q/E to turn' : '';
    refresh();
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => { if (!isVR()) setAim(e); });
  canvas.addEventListener('pointerup', (e) => { if (e.button === 2) return; if (desk.hand.block) release(desk.hand.block, null); });
  canvas.addEventListener('wheel', (e) => { if (desk.hand.block) { rotate(e.deltaY > 0 ? 'yaw+' : 'yaw-'); e.preventDefault(); } }, { passive: false });
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'q') rotate('yaw-'); else if (k === 'e') rotate('yaw+'); else if (k === 'r') rotate('roll');
  });
  function rotate(kind) {
    if (kind === 'yaw+') desk.yaw += Math.PI / 4; else if (kind === 'yaw-') desk.yaw -= Math.PI / 4; else desk.roll += Math.PI / 2;
    updateDeskQ();
  }

  function updateDesktop(dt) {
    if (isVR()) return;
    let top = PED.top;
    for (const b of blocks) if (b.state === 'free') top = Math.max(top, b.mesh.position.y + 0.1);
    if (current && current.state === 'held') top = Math.max(top, current.mesh.position.y);
    const lookY = 1.0 + Math.max(0, top - 1.1) * 0.85;
    const camY = 1.5 + Math.max(0, top - 1.2) * 0.85;
    camera.position.y += (camY - camera.position.y) * clamp(dt * 2, 0, 1);
    camLook.y += (lookY - camLook.y) * clamp(dt * 2, 0, 1);
    camera.lookAt(camLook);
    if (desk.hand.block) updateDeskTarget();
  }
  const camLook = new THREE.Vector3(0.12, 1.0, PED.z);

  // -------------------------------------------------------------- HTML overlay
  const $ = (id) => document.getElementById(id);
  const hud = { level: $('level'), height: $('height'), best: $('best'), left: $('left'), leftLabel: $('leftLabel'), target: $('target'), next: $('next'), msg: $('msg') };
  const overlay = $('overlay');
  // level picker on the menu
  function drawLevels() {
    const p = state.progress, open = unlockedUpTo(p);
    if (state.lv > open) state.lv = open;
    const box = $('levels'); box.innerHTML = '';
    LEVELS.forEach((lvl, i) => {
      const b = document.createElement('button');
      const st = p.stars[i] || 0;
      b.className = `lv${i === state.lv ? ' sel' : ''}`;
      b.disabled = i > open;
      b.innerHTML = `<b>${i + 1}</b><span>${i > open ? '🔒' : lvl.name}</span><em>${i > open ? '' : '★'.repeat(st) + '☆'.repeat(3 - st)}</em>`;
      b.title = lvl.tip;
      b.addEventListener('click', () => { state.lv = i; drawLevels(); });
      box.appendChild(b);
    });
    const sel = LEVELS[state.lv];
    $('lvTip').textContent = `${state.lv + 1}. ${sel.name}: ${sel.tip.replace(/[.!]$/, '')}. Reach ${sel.stars[0]} cm to pass.`;
  }
  function showMenu() { overlay.classList.remove('hidden'); $('hud').classList.add('hidden'); $('turns').classList.add('hidden'); $('endBtns').classList.add('hidden'); drawLevels(); }
  $('playHere').addEventListener('click', () => { sound.start(); overlay.classList.add('hidden'); $('hud').classList.remove('hidden'); $('turns').classList.remove('hidden'); startGame(state.lv); });
  $('retry').addEventListener('click', () => startGame(state.lv));
  $('nextLevel').addEventListener('click', () => startGame(state.lv + 1));
  $('allLevels').addEventListener('click', () => { state.mode = 'title'; showMenu(); });
  for (const [id, kind] of [['turnL', 'yaw-'], ['turnR', 'yaw+'], ['tip', 'roll']]) $(id).addEventListener('pointerdown', (e) => { e.stopPropagation(); rotate(kind); });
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
      const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
      await renderer.xr.setSession(session);
      overlay.classList.add('hidden'); $('hud').classList.add('hidden'); $('turns').classList.add('hidden');
      startGame(state.lv);
      session.addEventListener('end', () => { state.mode = 'title'; showMenu(); refresh(); });
    } catch (err) { vrBtn.textContent = 'Could not start VR'; console.error(err); }
  });
  $('loading')?.remove();
  drawLevels();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // -------------------------------------------------------------- loop
  let lastT = performance.now();
  let elapsed = 0;
  state.bag = makeBag(state.rnd);
  current = makeBlock('arch', DISPENSER, new THREE.Quaternion());
  refresh();

  function frame(dt) {
    elapsed += dt;
    if (isVR()) renderer.xr.getCamera().getWorldPosition(viewer); else camera.getWorldPosition(viewer);
    world.update(elapsed, dt, wind);
    updateFlow(dt, elapsed);
    updateHands(elapsed);
    updateDesktop(dt);
    physicsStep(dt, elapsed);
    marker.position.y += (markerY - marker.position.y) * clamp(dt * 4, 0, 1);
    markerFrame.material.opacity = 0.55 + Math.sin(elapsed * 3) * 0.2;
    updateStreaks(dt);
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
    state, blocks, hands, camera, startGame, wind, LEVELS, afterGameChoice,
    get current() { return current; },
    // Put the current block at a spot on the plinth (yaw in radians) and let go.
    place(x, y, z, yaw = 0, roll = 0) {
      if (!current || state.phase !== 'ready') return false;
      const b = current;
      b.body.setTranslation({ x, y, z }, true);
      b.body.setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, roll, 'YXZ')), true);
      b.state = 'held'; b.hand = null;
      release(b, null);
      return true;
    },
    // Highest point of the tower right now (m above the plinth top).
    top() { let top = PED.top; for (const b of blocks) if (b.state === 'free') top = Math.max(top, extent(b).hi); return top - PED.top; },
    extentOf(i) { return extent(blocks[i]); },
    tick(seconds) { for (let k = 0; k < seconds * 60; k++) frame(1 / 60); },
    seed(n) { state.rnd = mulberry32(n); },
    PED,
  };
}

main();
