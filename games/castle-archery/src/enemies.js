// Goblins, brutes, balloon bombers, golden crows and powder barrels, all built from simple shapes.
import * as THREE from 'three';
import { heightAt, FIELD_Y, PALISADE_Z, GATE_HALF } from './world.js';
import { clamp } from './noise.js';

const box = (w, h, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = true; return m; };
const lam = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });
const SHARED = {
  eye: lam('#ffffff'), pupil: lam('#1d1d24'), wood: lam('#7a5232'), metal: lam('#b9c0c7'), dark: lam('#3a3a42'),
  rope: new THREE.LineBasicMaterial({ color: '#4a3a2a' }), gold: new THREE.MeshLambertMaterial({ color: '#ffcf3f', emissive: '#7a5200', emissiveIntensity: 0.6, flatShading: true }),
};

export const TYPES = {
  grunt: { skin: '#6fae4a', cloth: '#7a5a3a', scale: 1.0, speed: 2.0, hp: 1, points: 100, damage: 1 },
  runner: { skin: '#d0573e', cloth: '#3f3a5a', scale: 0.82, speed: 4.2, hp: 1, points: 150, damage: 1 },
  shield: { skin: '#5d9a52', cloth: '#5a5f6a', scale: 1.05, speed: 1.7, hp: 1, points: 200, damage: 1 },
  brute: { skin: '#8d7aa8', cloth: '#6a4a3a', scale: 1.75, speed: 1.2, hp: 4, points: 400, damage: 2 },
  bomber: { skin: '#a8b84a', cloth: '#8a3a3a', scale: 0.8, speed: 3.0, hp: 1, points: 250, damage: 2 },
};

function buildGoblin(type) {
  const T = TYPES[type];
  const skin = lam(T.skin), cloth = lam(T.cloth);
  const g = new THREE.Group();
  const rig = new THREE.Group(); g.add(rig);
  const hips = new THREE.Group(); hips.position.y = 0.7; rig.add(hips);
  const torso = box(type === 'brute' ? 0.72 : 0.55, 0.62, type === 'brute' ? 0.5 : 0.36, cloth); torso.position.y = 0.3; hips.add(torso);
  const belt = box(type === 'brute' ? 0.74 : 0.57, 0.08, type === 'brute' ? 0.52 : 0.38, SHARED.wood); belt.position.y = 0.04; hips.add(belt);
  const head = new THREE.Group(); head.position.y = 0.86; hips.add(head);
  const skull = box(0.42, 0.38, 0.38, skin); skull.position.y = 0.04; head.add(skull);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 4), skin); ear.rotation.z = -s * Math.PI / 2.4; ear.position.set(s * 0.31, 0.1, 0); head.add(ear);
    const eye = box(0.1, 0.09, 0.02, SHARED.eye); eye.position.set(s * 0.1, 0.08, 0.195); head.add(eye);
    const pupil = box(0.045, 0.05, 0.02, SHARED.pupil); pupil.position.set(s * 0.1, 0.07, 0.205); head.add(pupil);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), skin); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0, 0.25); head.add(nose);
  if (type === 'shield' || type === 'brute') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), SHARED.metal); helm.position.y = 0.18; helm.scale.set(1.0, 0.8, 1.0); head.add(helm);
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * (type === 'brute' ? 0.44 : 0.35), 0.55, 0); hips.add(sh);
    const arm = box(0.14, 0.52, 0.14, skin); arm.position.y = -0.26; sh.add(arm);
    arms.push(sh);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(s * 0.14, 0.7, 0); rig.add(hp);
    const leg = box(0.17, 0.62, 0.17, cloth); leg.position.y = -0.33; hp.add(leg);
    const foot = box(0.2, 0.1, 0.28, SHARED.wood); foot.position.set(0, -0.66, 0.05); hp.add(foot);
    legs.push(hp);
  }
  // weapons
  if (type === 'grunt' || type === 'brute') {
    const club = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.7, 6), SHARED.wood); stick.position.y = -0.35; club.add(stick);
    const knob = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), SHARED.wood); knob.position.y = -0.72; club.add(knob);
    club.position.set(0, -0.5, 0.05); club.rotation.x = Math.PI - 0.5; arms[1].add(club);
  } else if (type === 'runner') {
    const dag = box(0.04, 0.32, 0.08, SHARED.metal); dag.position.set(0, -0.6, 0.12); dag.rotation.x = 0.8; arms[1].add(dag);
  } else if (type === 'shield') {
    const shield = new THREE.Group();
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12), lam('#8a5a34')); disk.rotation.x = Math.PI / 2; shield.add(disk);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 4, 16), SHARED.metal); shield.add(rim);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), SHARED.metal); boss.position.z = 0.04; shield.add(boss);
    shield.position.set(0, 0.3, 0.33); shield.userData.shield = true; hips.add(shield);
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 5), SHARED.wood); spear.position.set(0, -0.4, 0.1); arms[1].add(spear);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 4), SHARED.metal); tip.position.set(0, 0.4, 0.1); arms[1].add(tip);
  }
  rig.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, rig, hips, head, arms, legs, mats: [skin, cloth], shield: hips.children.find((c) => c.userData.shield) };
}

function buildBalloon() {
  const g = new THREE.Group();
  const balloon = new THREE.Group(); balloon.position.y = 2.5; g.add(balloon);
  const cols = ['#e65c4f', '#f6efe0'];
  for (let k = 0; k < 8; k++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.75, 6, 10, (k / 8) * Math.PI * 2, Math.PI / 4), lam(cols[k % 2]));
    seg.scale.y = 1.15; balloon.add(seg);
  }
  const pts = [];
  for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]]) pts.push(new THREE.Vector3(x * 0.6, 1.85, z * 0.6), new THREE.Vector3(x * 0.4, 1.05, z * 0.4));
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), SHARED.rope));
  const basket = box(0.45, 0.25, 0.45, SHARED.wood); basket.position.y = 0.95; g.add(basket);
  const bomb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), SHARED.dark); bomb.position.set(0, 0.72, 0); g.add(bomb);
  const fuse = new THREE.Mesh(new THREE.SphereGeometry(0.04, 4, 3), new THREE.MeshBasicMaterial({ color: '#ffb347' })); fuse.position.set(0, 0.9, 0); g.add(fuse);
  return { group: g, balloon, basket, bomb, fuse };
}

function buildCrow() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), SHARED.gold); body.scale.set(0.8, 0.7, 1.4); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), SHARED.gold); head.position.set(0, 0.12, 0.42); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 4), lam('#e07a2a')); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.1, 0.62); g.add(beak);
  const wings = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.18, 0.08, 0); g.add(pivot);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.42), SHARED.gold); w.position.x = s * 0.45; pivot.add(w);
    wings.push(pivot);
  }
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.18, depthWrite: false, fog: false }));
  g.add(glow);
  return { group: g, wings, glow };
}

function buildBarrel() {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 10), lam('#b0402e')); b.position.y = 0.5; b.castShadow = true; g.add(b);
  for (const y of [0.15, 0.85]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.07, 10), SHARED.dark); band.position.y = y; g.add(band); }
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const x = c.getContext('2d'); x.fillStyle = '#f4e3b0'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#2a1a10'; x.font = '900 40px sans-serif'; x.textAlign = 'center'; x.fillText('TNT', 64, 46);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshLambertMaterial({ map: tex })); label.position.set(0, 0.5, 0.425); g.add(label);
  return g;
}

const _d = new THREE.Vector3(), _f = new THREE.Vector3();
// Segment a->b against a sphere. Returns t in [0,1] or -1.
function segSphere(a, b, c, r) {
  _d.subVectors(b, a); _f.subVectors(a, c);
  const A = _d.dot(_d), B = 2 * _f.dot(_d), C = _f.dot(_f) - r * r;
  const disc = B * B - 4 * A * C;
  if (disc < 0 || A < 1e-9) return C <= 0 ? 0 : -1;
  const s = Math.sqrt(disc);
  const t1 = (-B - s) / (2 * A);
  if (t1 >= 0 && t1 <= 1) return t1;
  const t2 = (-B + s) / (2 * A);
  if (C <= 0 && t2 >= 0) return 0;
  return -1;
}

export class Horde {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.crows = [];
    this.barrels = [];
    this.time = 0;
  }

  spawn(type, rnd = Math.random) {
    const T = TYPES[type];
    const sx = (rnd() - 0.5) * 56, sz = -98 - rnd() * 10;
    const e = { type, T, hp: T.hp, speed: T.speed * (0.9 + rnd() * 0.2), scale: T.scale, state: 'walk', t: 0, phase: rnd() * 6, flash: 0, attackT: 0.8 + rnd(), stuck: [], shieldHp: type === 'shield' ? 2 : 0 };
    e.pos = new THREE.Vector3(sx, heightAt(sx, sz), sz);
    e.target = new THREE.Vector3((rnd() - 0.5) * GATE_HALF * 1.7, FIELD_Y, PALISADE_Z - 0.75 - rnd() * 0.4 - (type === 'brute' ? 0.4 : 0));
    e.sway = (rnd() - 0.5) * 2;
    if (type === 'bomber') {
      const gob = buildGoblin('bomber');
      const bal = buildBalloon();
      const root = new THREE.Group(); root.add(gob.group); gob.group.position.y = 0.65; gob.group.scale.setScalar(T.scale * 0.7);
      root.add(bal.group);
      e.parts = gob; e.bal = bal; e.group = root;
      e.alt = 5.5 + rnd() * 2.5;
      e.pos.y = FIELD_Y + e.alt + 4;
      e.target.set((rnd() - 0.5) * 10, 0.5, -2.2);
      gob.legs.forEach((l) => (l.rotation.x = 0.4));
    } else {
      const gob = buildGoblin(type);
      e.parts = gob; e.group = gob.group; e.group.scale.setScalar(T.scale);
    }
    e.group.position.copy(e.pos);
    this.scene.add(e.group);
    this.list.push(e);
    return e;
  }

  spawnCrow(rnd = Math.random) {
    const c = buildCrow();
    const dir = rnd() < 0.5 ? 1 : -1;
    const cr = { ...c, dir, pos: new THREE.Vector3(-dir * 75, 2 + rnd() * 6, -26 - rnd() * 22), speed: 8 + rnd() * 2, t: 0, state: 'fly', vy: 0 };
    cr.group.position.copy(cr.pos); cr.group.rotation.y = dir * Math.PI / 2;
    this.scene.add(cr.group); this.crows.push(cr);
  }

  placeBarrels(n, rnd = Math.random) {
    for (const b of this.barrels) this.scene.remove(b.group);
    this.barrels.length = 0;
    for (let i = 0; i < n; i++) {
      const x = (rnd() - 0.5) * 30, z = -22 - rnd() * 40;
      const g = buildBarrel(); g.position.set(x, heightAt(x, z) - 0.05, z); g.rotation.y = rnd() * 6;
      this.scene.add(g); this.barrels.push({ group: g, pos: g.position.clone(), alive: true });
    }
  }

  // Hit spheres in world space for an enemy.
  spheres(e) {
    const s = e.scale, p = e.pos, out = [];
    if (e.type === 'bomber') {
      out.push({ c: new THREE.Vector3(p.x, p.y + 2.5, p.z), r: 0.95, part: 'balloon' });
      out.push({ c: new THREE.Vector3(p.x, p.y + 1.05, p.z), r: 0.42, part: 'body' });
      return out;
    }
    const yaw = e.group.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
    const lean = e.state === 'dying' ? 1 : 0;
    if (lean) return out;
    out.push({ c: new THREE.Vector3(p.x, p.y + 1.62 * s, p.z), r: 0.27 * s, part: 'head' });
    out.push({ c: new THREE.Vector3(p.x, p.y + 1.05 * s, p.z), r: 0.38 * s, part: 'body' });
    out.push({ c: new THREE.Vector3(p.x, p.y + 0.45 * s, p.z), r: 0.3 * s, part: 'body' });
    if (e.type === 'shield' && e.shieldHp > 0) out.push({ c: new THREE.Vector3(p.x + fx * 0.36 * s, p.y + 1.0 * s, p.z + fz * 0.36 * s), r: 0.44 * s, part: 'shield' });
    return out;
  }

  // Nearest thing an arrow segment hits: enemies, crows, barrels.
  hitTest(a, b) {
    let best = null;
    const consider = (t, obj) => { if (t >= 0 && (!best || t < best.t)) best = { t, ...obj }; };
    for (const e of this.list) {
      if (e.state === 'dying' || e.state === 'gone') continue;
      if (Math.abs(e.pos.x - (a.x + b.x) / 2) > 8 + Math.abs(b.x - a.x) || Math.abs(e.pos.z - (a.z + b.z) / 2) > 8 + Math.abs(b.z - a.z)) continue;
      for (const s of this.spheres(e)) consider(segSphere(a, b, s.c, s.r), { kind: 'enemy', e, part: s.part });
    }
    for (const c of this.crows) if (c.state === 'fly') consider(segSphere(a, b, c.pos, 1.1), { kind: 'crow', c });
    for (const br of this.barrels) if (br.alive) consider(segSphere(a, b, _f.set(br.pos.x, br.pos.y + 0.5, br.pos.z).clone(), 0.65), { kind: 'barrel', br });
    if (best) best.point = new THREE.Vector3().lerpVectors(a, b, best.t);
    return best;
  }

  // Nearest live enemy close to the line of flight (for gentle aim assist).
  ahead(pos, vel, cone = 0.07) {
    let best = null, bestAng = cone;
    const dir = vel.clone().normalize();
    for (const e of this.list) {
      if (e.state === 'dying' || e.state === 'gone') continue;
      const c = new THREE.Vector3(e.pos.x, e.pos.y + (e.type === 'bomber' ? 2.5 : 1.05 * e.scale), e.pos.z);
      const to = c.sub(pos); const d = to.length(); if (d < 2 || d > 120) continue;
      const ang = to.divideScalar(d).angleTo(dir);
      if (ang < bestAng) { bestAng = ang; best = { e, c: to.multiplyScalar(d).add(pos) }; }
    }
    return best;
  }

  damage(e, amount) {
    e.hp -= amount; e.flash = 0.25;
    if (e.hp <= 0) this.kill(e);
    return e.hp <= 0;
  }

  kill(e) {
    if (e.state === 'dying' || e.state === 'gone') return;
    e.state = 'dying'; e.t = 0;
    e.fallDir = Math.random() < 0.5 ? -1 : 1;
  }

  update(dt, t, cb) {
    this.time = t;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      e.t += dt;
      if (e.flash > 0) { e.flash -= dt; const k = Math.max(e.flash, 0) * 4; for (const m of e.parts.mats) m.emissive.setRGB(k, k * 0.2, k * 0.1); }
      if (e.type === 'bomber') { this.updateBomber(e, dt, t, cb); if (e.state === 'gone') { this.remove(i); } continue; }
      const P = e.parts;
      if (e.state === 'walk') {
        const to = _d.subVectors(e.target, e.pos); to.y = 0;
        const dist = to.length();
        if (dist < 0.25) { e.state = 'attack'; e.t = 0; }
        else {
          to.divideScalar(dist);
          const side = Math.sin(t * 0.6 + e.sway * 3) * 0.25 * clamp(dist / 30, 0, 1);
          e.pos.x += (to.x + to.z * side) * e.speed * dt; e.pos.z += (to.z - to.x * side) * e.speed * dt;
          e.pos.y = heightAt(e.pos.x, e.pos.z);
          const yaw = Math.atan2(to.x, to.z);
          e.group.rotation.y += (yaw - e.group.rotation.y) * clamp(dt * 5, 0, 1);
          e.phase += dt * e.speed * 3.0 / e.scale;
          const sw = Math.sin(e.phase);
          P.legs[0].rotation.x = sw * 0.7; P.legs[1].rotation.x = -sw * 0.7;
          P.arms[0].rotation.x = -sw * 0.6; P.arms[1].rotation.x = sw * 0.6 - (e.type === 'shield' ? 0.4 : 0);
          P.rig.position.y = Math.abs(Math.cos(e.phase)) * 0.06;
          P.head.rotation.z = Math.sin(e.phase * 0.5) * 0.08;
        }
      } else if (e.state === 'attack') {
        e.group.rotation.y += (0 - e.group.rotation.y) * clamp(dt * 5, 0, 1);
        P.legs[0].rotation.x *= 0.9; P.legs[1].rotation.x *= 0.9;
        e.attackT -= dt;
        const k = clamp(1 - e.attackT / 0.45, 0, 1);
        P.arms[1].rotation.x = e.attackT < 0.45 ? -2.6 + k * 3.2 : -2.6 * clamp((1.6 - e.attackT) / 0.4, 0, 1);
        P.arms[0].rotation.x = -0.4;
        if (e.attackT <= 0) { e.attackT = 1.6 + Math.random() * 0.3; cb.onGateHit(e); }
      } else if (e.state === 'dying') {
        const k = clamp(e.t / 0.45, 0, 1);
        P.rig.rotation.x = -k * k * Math.PI / 2 * 0.95;
        P.rig.position.y = 0.1 * Math.sin(k * Math.PI);
        if (e.t > 1.1) e.group.position.y = e.pos.y - (e.t - 1.1) * 0.8;
        if (e.t > 2.0) { this.remove(i); continue; }
      }
      e.group.position.x = e.pos.x; e.group.position.z = e.pos.z;
      if (e.state !== 'dying') e.group.position.y = e.pos.y;
    }
    for (let i = this.crows.length - 1; i >= 0; i--) {
      const c = this.crows[i]; c.t += dt;
      if (c.state === 'fly') {
        c.pos.x += c.dir * c.speed * dt; c.pos.y += Math.sin(c.t * 1.3) * 0.6 * dt;
        const f = Math.sin(c.t * 12); c.wings[0].rotation.z = f * 0.7; c.wings[1].rotation.z = -f * 0.7;
        c.glow.scale.setScalar(1 + Math.sin(c.t * 6) * 0.1);
        if (Math.abs(c.pos.x) > 80) c.state = 'gone';
      } else if (c.state === 'fall') {
        c.vy -= 9.8 * dt; c.pos.y += c.vy * dt; c.group.rotation.z += dt * 6;
        if (c.pos.y < heightAt(c.pos.x, c.pos.z)) c.state = 'gone';
      }
      c.group.position.copy(c.pos);
      if (c.state === 'gone') { this.scene.remove(c.group); this.crows.splice(i, 1); }
    }
  }

  updateBomber(e, dt, t, cb) {
    const P = e.parts;
    if (e.state === 'walk') {
      const to = _d.subVectors(e.target, e.pos);
      const dist = to.length();
      const yGoal = Math.max(FIELD_Y + e.alt, heightAt(e.pos.x, e.pos.z) + 4);
      e.pos.y += (yGoal + Math.sin(t * 1.4 + e.sway) * 0.4 - e.pos.y) * clamp(dt * 0.6, 0, 1);
      if (dist < 1.2 || e.pos.z > -2.6) { cb.onBomb(e); e.state = 'gone'; this.scene.remove(e.group); return; }
      _f.copy(to); _f.y = 0; _f.normalize();
      e.pos.x += _f.x * e.speed * dt; e.pos.z += _f.z * e.speed * dt;
      e.group.rotation.y = Math.atan2(_f.x, _f.z);
      e.group.rotation.z = Math.sin(t * 1.1 + e.sway) * 0.06;
      P.arms[0].rotation.x = -2.8; P.arms[1].rotation.x = -2.8;
      e.bal.fuse.material.color.setHSL(0.08, 1, 0.5 + Math.sin(t * 20) * 0.2);
    } else if (e.state === 'dying') {
      e.vy = (e.vy || 0) - 9.8 * dt;
      e.pos.y += e.vy * dt;
      e.group.rotation.x += dt * 2; e.group.rotation.z += dt * 1.5;
      e.bal.balloon.visible = false;
      if (e.pos.y < heightAt(e.pos.x, e.pos.z)) { cb.onBomberLanded(e); e.state = 'gone'; this.scene.remove(e.group); return; }
    }
    e.group.position.copy(e.pos);
  }

  remove(i) { const e = this.list[i]; this.scene.remove(e.group); for (const m of e.parts.mats) m.dispose(); this.list.splice(i, 1); }

  clear() {
    for (let i = this.list.length - 1; i >= 0; i--) this.remove(i);
    for (const c of this.crows) this.scene.remove(c.group);
    this.crows.length = 0;
  }

  get alive() { return this.list.filter((e) => e.state !== 'dying' && e.state !== 'gone').length; }
}
