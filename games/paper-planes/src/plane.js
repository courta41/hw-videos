// Paper plane: folded geometry, printed paper designs, and a forgiving glider flight model.
import * as THREE from 'three';
import { clamp } from './noise.js';

// ---------------------------------------------------------------- geometry
// Nose along +Z. Classic dart with a centre keel and slightly raised wing tips.
export function planeGeometry() {
  const N = [0, 0, 0.16], T = [0, 0, -0.13], K = [0, -0.04, -0.12];
  const LA = [-0.035, 0.004, -0.13], LT = [-0.105, 0.02, -0.13];
  const RA = [0.035, 0.004, -0.13], RT = [0.105, 0.02, -0.13];
  const tris = [
    N, T, LA, N, LA, LT, // left wing (inner + outer panel)
    N, RA, T, N, RT, RA, // right wing
    N, K, T, // keel
  ];
  const pos = [], uv = [], fold = [];
  for (const v of tris) {
    pos.push(...v);
    uv.push(v[0] / 0.24 + 0.5, (v[2] + 0.13) / 0.29);
    fold.push(Math.abs(v[0]) / 0.105); // 0 at spine, 1 at wing tip: used to flex the wings
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aFold', new THREE.Float32BufferAttribute(fold, 1));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- paper designs
const DESIGNS = [
  { name: 'Classic', bg: '#fbf8f1', a: '#e65c4f', b: '#2f5d8a', kind: 'stripe' },
  { name: 'Sunny', bg: '#fff4cf', a: '#f2b134', b: '#e65c4f', kind: 'dots' },
  { name: 'Sea', bg: '#e9f4f7', a: '#4fa3c7', b: '#2f5d8a', kind: 'waves' },
  { name: 'Mint', bg: '#eef8ee', a: '#7cc47f', b: '#3f7f86', kind: 'chevron' },
  { name: 'Candy', bg: '#fdeef3', a: '#f08fb0', b: '#9a7fd1', kind: 'stripe' },
  { name: 'Graph', bg: '#f7f9fc', a: '#7da2d6', b: '#e65c4f', kind: 'grid' },
  { name: 'Lemon', bg: '#fffbe3', a: '#e9c84a', b: '#7cc47f', kind: 'chevron' },
  { name: 'Night', bg: '#2d3a5c', a: '#f7d14c', b: '#c9d6ef', kind: 'stars' },
  { name: 'Coral', bg: '#fff1ea', a: '#ff7f62', b: '#2f5d8a', kind: 'dots' },
  { name: 'Gold', bg: '#fff7e0', a: '#d9a23a', b: '#b06d2a', kind: 'waves' },
];
export const DESIGN_COUNT = DESIGNS.length;

const texCache = new Map();
export function paperTexture(i) {
  i = ((i % DESIGNS.length) + DESIGNS.length) % DESIGNS.length;
  if (texCache.has(i)) return texCache.get(i);
  const d = DESIGNS[i];
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = d.bg; g.fillRect(0, 0, 256, 256);
  // paper fibre
  for (let k = 0; k < 1800; k++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.05})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1);
  }
  g.lineWidth = 6;
  if (d.kind === 'stripe') {
    for (let k = -2; k < 8; k++) { g.fillStyle = k % 2 ? d.a : d.b; g.globalAlpha = 0.85; g.fillRect(0, k * 40 + 20, 256, 12); }
  } else if (d.kind === 'dots') {
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { g.fillStyle = (x + y) % 3 ? d.a : d.b; g.beginPath(); g.arc(x * 30 + (y % 2) * 15, y * 30, 6, 0, 7); g.fill(); }
  } else if (d.kind === 'waves') {
    g.strokeStyle = d.a;
    for (let y = 0; y < 10; y++) { g.strokeStyle = y % 2 ? d.a : d.b; g.beginPath(); for (let x = 0; x <= 256; x += 4) g.lineTo(x, y * 28 + Math.sin(x / 14) * 7); g.stroke(); }
  } else if (d.kind === 'chevron') {
    for (let y = -1; y < 10; y++) { g.strokeStyle = y % 2 ? d.a : d.b; g.beginPath(); for (let x = 0; x <= 256; x += 32) g.lineTo(x, y * 30 + ((x / 32) % 2) * 14); g.stroke(); }
  } else if (d.kind === 'grid') {
    g.strokeStyle = d.a; g.lineWidth = 1.5;
    for (let k = 0; k < 256; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); }
    g.strokeStyle = d.b; g.lineWidth = 3; g.beginPath(); g.moveTo(34, 0); g.lineTo(34, 256); g.stroke();
  } else if (d.kind === 'stars') {
    g.fillStyle = d.a;
    for (let k = 0; k < 40; k++) { const x = Math.random() * 256, y = Math.random() * 256, r = 2 + Math.random() * 5; g.save(); g.translate(x, y); g.beginPath(); for (let p = 0; p < 10; p++) { const rr = p % 2 ? r * 0.45 : r; g.lineTo(Math.cos((p * Math.PI) / 5) * rr, Math.sin((p * Math.PI) / 5) * rr); } g.fill(); g.restore(); }
  }
  g.globalAlpha = 1;
  // fold creases
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(128, 256); g.lineTo(90, 0); g.moveTo(128, 256); g.lineTo(166, 0); g.stroke();
  // edge band at the trailing edge
  g.fillStyle = d.b; g.fillRect(0, 0, 256, 10);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache.set(i, t);
  return t;
}
export const designName = (i) => DESIGNS[((i % DESIGNS.length) + DESIGNS.length) % DESIGNS.length].name;

const sharedGeo = planeGeometry();
export function planeMaterial(design, uniforms) {
  const m = new THREE.MeshLambertMaterial({ map: paperTexture(design), side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.08 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.flex = uniforms.flex;
    sh.vertexShader = 'uniform float flex;\nattribute float aFold;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y += flex * aFold * aFold * 0.03;`);
  };
  return m;
}

export function makePlaneMesh(design) {
  const uniforms = { flex: { value: 0 } };
  const mesh = new THREE.Mesh(sharedGeo, planeMaterial(design, uniforms));
  mesh.castShadow = true;
  mesh.userData.flex = uniforms.flex;
  return mesh;
}

// ---------------------------------------------------------------- flight
const G = 9.81;
const CRUISE = 9.0;
const CL = G / (CRUISE * CRUISE);
const TRIM = 0.07; // radians nose-up relative to airflow when trimmed

const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _va = new THREE.Vector3(), _ld = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _r = new THREE.Vector3(), _d = new THREE.Vector3();
const _wup = new THREE.Vector3(0, 1, 0);

export class PaperPlane {
  constructor(design) {
    this.design = design;
    this.mesh = makePlaneMesh(design);
    this.pos = this.mesh.position;
    this.quat = this.mesh.quaternion;
    this.vel = new THREE.Vector3();
    this.state = 'held'; // held | flying | landed | gone
    this.age = 0; this.flightTime = 0; this.restTime = 0;
    this.start = new THREE.Vector3();
    this.prev = new THREE.Vector3();
    this.rings = 0; this.score = 0; this.maxDist = 0;
    this.turb = Math.random() * 100;
  }

  launch(pos, quat, vel) {
    this.state = 'flying';
    this.pos.copy(pos); this.prev.copy(pos); this.start.copy(pos);
    this.vel.copy(vel);
    // Throw assist: point the nose mostly along the throw, keep some of the hand's roll.
    _f.set(0, 0, 1).applyQuaternion(quat);
    const vd = _d.copy(vel).normalize();
    const aligned = _q.setFromUnitVectors(_f, vd).multiply(quat);
    this.quat.copy(quat).slerp(aligned, 0.8);
    // Cap the bank so wild wrist angles still fly
    this.limitBank(0.7);
    this.mesh.scale.setScalar(1);
  }

  limitBank(maxBank) {
    _f.set(0, 0, 1).applyQuaternion(this.quat);
    _u.set(0, 1, 0).applyQuaternion(this.quat);
    const ref = _r.copy(_wup).addScaledVector(_f, -_wup.dot(_f));
    if (ref.lengthSq() < 1e-4) return;
    ref.normalize();
    const bank = Math.atan2(_d.crossVectors(ref, _u).dot(_f), ref.dot(_u));
    if (Math.abs(bank) > maxBank) {
      _q.setFromAxisAngle(_f, -(bank - Math.sign(bank) * maxBank));
      this.quat.premultiply(_q);
    }
  }

  step(dt, wind, t) {
    this.prev.copy(this.pos);
    _va.copy(this.vel).sub(wind);
    // light turbulence
    _va.x += Math.sin(t * 1.7 + this.turb) * 0.25; _va.y += Math.sin(t * 2.3 + this.turb * 2) * 0.2;
    const s = Math.max(_va.length(), 0.001);
    const vd = _d.copy(_va).divideScalar(s);
    _f.set(0, 0, 1).applyQuaternion(this.quat);
    _u.set(0, 1, 0).applyQuaternion(this.quat);
    // angle of attack: air hitting the underside is positive
    const aoa = Math.asin(clamp(-vd.dot(_u), -1, 1));
    const clf = clamp(0.62 + aoa * 5.5, -0.5, 1.5);
    _ld.copy(_u).addScaledVector(vd, -_u.dot(vd));
    if (_ld.lengthSq() > 1e-6) _ld.normalize();
    // Lift grows only gently with speed, so hard throws don't balloon up and loop.
    const lift = G * clf * Math.pow(s / CRUISE, 0.9);
    const drag = (0.014 + 0.017 * clf * clf) * s * s;
    this.vel.addScaledVector(_ld, lift * dt);
    this.vel.addScaledVector(vd, -drag * dt);
    this.vel.y -= G * dt;
    if (this.vel.length() > 38) this.vel.setLength(38);

    // Nose follows the airflow (weather-vane), trimmed slightly nose-up.
    _r.crossVectors(vd, _u); // right-ish axis
    if (_r.lengthSq() > 1e-6) {
      _r.normalize();
      const desired = _ld.copy(vd).applyAxisAngle(_r, TRIM);
      const rate = clamp(5 * (s / CRUISE), 1.5, 12) * dt;
      _q.setFromUnitVectors(_f, desired);
      _q2.identity().slerp(_q, clamp(rate, 0, 1));
      this.quat.premultiply(_q2);
    }
    // Dihedral: slowly roll back toward wings-level.
    _f.set(0, 0, 1).applyQuaternion(this.quat);
    _u.set(0, 1, 0).applyQuaternion(this.quat);
    const ref = _r.copy(_wup).addScaledVector(_f, -_wup.dot(_f));
    if (ref.lengthSq() > 1e-4) {
      ref.normalize();
      const bank = Math.atan2(_d.crossVectors(ref, _u).dot(_f), ref.dot(_u));
      _q.setFromAxisAngle(_f, -bank * clamp(0.55 * dt, 0, 1));
      this.quat.premultiply(_q);
    }
    this.quat.normalize();
    this.pos.addScaledVector(this.vel, dt);
    this.flightTime += dt;
  }

  // Wing flutter + "stay visible" scaling as the plane flies away from the viewer.
  animate(t, viewer) {
    const sp = this.vel.length();
    this.mesh.userData.flex.value = this.state === 'flying' ? Math.sin(t * 38 + this.turb) * clamp(sp / 18, 0.1, 1) : 0;
    if (this.state === 'flying' || this.state === 'landed') {
      const dist = this.pos.distanceTo(viewer);
      this.mesh.scale.setScalar(clamp(1 + (dist - 2) * 0.09, 1, 7));
    }
  }
}

export function bankOf(quat) {
  _f.set(0, 0, 1).applyQuaternion(quat);
  _u.set(0, 1, 0).applyQuaternion(quat);
  const ref = _r.copy(_wup).addScaledVector(_f, -_wup.dot(_f)).normalize();
  return Math.atan2(_d.crossVectors(ref, _u).dot(_f), ref.dot(_u));
}
