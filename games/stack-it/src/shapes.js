// Toy block shapes: how each one looks, its physics colliders, and points used to measure height.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const COLORS = ['#e65c4f', '#f2b134', '#4fa3c7', '#7cc47f', '#f08fb0', '#9b7ad8', '#ff9a3a', '#3fbfa8'];

// Parts: box [w,h,d] at [x,y,z]; cyl r,h (upright) at [x,y,z]; prism (triangle roof) w,h,d; hex r,h.
export const SHAPES = {
  slab: { name: 'Slab', parts: [{ box: [0.26, 0.06, 0.26] }] },
  cube: { name: 'Cube', parts: [{ box: [0.12, 0.12, 0.12] }] },
  tiny: { name: 'Little cube', parts: [{ box: [0.08, 0.08, 0.08] }] },
  brick: { name: 'Brick', parts: [{ box: [0.24, 0.08, 0.12] }] },
  plank: { name: 'Plank', parts: [{ box: [0.38, 0.035, 0.13] }] },
  pillar: { name: 'Pillar', parts: [{ box: [0.07, 0.24, 0.07] }] },
  drum: { name: 'Drum', parts: [{ cyl: [0.06, 0.18] }] },
  hex: { name: 'Hexagon', parts: [{ hex: [0.08, 0.08] }] },
  roof: { name: 'Roof', parts: [{ prism: [0.22, 0.11, 0.12] }] },
  ell: { name: 'L block', parts: [{ box: [0.24, 0.08, 0.1], at: [0.02, -0.04, 0] }, { box: [0.08, 0.12, 0.1], at: [-0.06, 0.06, 0] }] },
  tee: { name: 'T block', parts: [{ box: [0.3, 0.06, 0.1], at: [0, 0.06, 0] }, { box: [0.08, 0.14, 0.1], at: [0, -0.04, 0] }] },
  arch: { name: 'Arch', parts: [{ box: [0.27, 0.06, 0.1], at: [0, 0.05, 0] }, { box: [0.07, 0.1, 0.1], at: [-0.1, -0.03, 0] }, { box: [0.07, 0.1, 0.1], at: [0.1, -0.03, 0] }] },
  plus: { name: 'Cross', parts: [{ box: [0.26, 0.06, 0.08] }, { box: [0.08, 0.06, 0.26] }] },
};

// The order blocks come in: easy ones first, then shuffled bags of the pool, as many as needed.
const ALL = ['cube', 'brick', 'plank', 'pillar', 'drum', 'hex', 'roof', 'ell', 'tee', 'arch', 'plus', 'tiny', 'slab', 'brick', 'cube', 'roof', 'drum', 'plank', 'arch', 'ell'];
export function makeBag(rnd, pool, count = 30) {
  const out = pool ? ['slab'] : ['slab', 'cube', 'brick'];
  const src = pool || ALL;
  while (out.length < count) {
    const bag = src.slice();
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    out.push(...bag);
  }
  return out;
}

function prismGeo(w, h, d) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(0, h / 2); s.lineTo(-w / 2, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 1 });
  g.translate(0, 0, -d / 2);
  return g;
}
function prismPoints(w, h, d) {
  const pts = [];
  for (const z of [-d / 2, d / 2]) pts.push([-w / 2, -h / 2, z], [w / 2, -h / 2, z], [0, h / 2, z]);
  return pts;
}
function hexPoints(r, h) {
  const pts = [];
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; for (const y of [-h / 2, h / 2]) pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  return pts;
}

export function buildMesh(key, color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color });
  const dark = new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(0.8) });
  for (const p of SHAPES[key].parts) {
    let m;
    if (p.box) m = new THREE.Mesh(new RoundedBoxGeometry(p.box[0], p.box[1], p.box[2], 2, Math.min(0.01, Math.min(...p.box) * 0.2)), mat);
    else if (p.cyl) m = new THREE.Mesh(new THREE.CylinderGeometry(p.cyl[0], p.cyl[0], p.cyl[1], 18), [mat, dark, dark]);
    else if (p.hex) m = new THREE.Mesh(new THREE.CylinderGeometry(p.hex[0], p.hex[0], p.hex[1], 6), [mat, dark, dark]);
    else if (p.prism) m = new THREE.Mesh(prismGeo(...p.prism), mat);
    if (p.at) m.position.set(...p.at);
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

export function buildColliders(key, friction = 0.9) {
  const out = [];
  for (const p of SHAPES[key].parts) {
    let c;
    if (p.box) c = RAPIER.ColliderDesc.cuboid(p.box[0] / 2, p.box[1] / 2, p.box[2] / 2);
    else if (p.cyl) c = RAPIER.ColliderDesc.cylinder(p.cyl[1] / 2, p.cyl[0]);
    else if (p.hex) c = RAPIER.ColliderDesc.convexHull(new Float32Array(hexPoints(...p.hex).flat()));
    else if (p.prism) c = RAPIER.ColliderDesc.convexHull(new Float32Array(prismPoints(...p.prism).flat()));
    if (p.at) c.setTranslation(...p.at);
    c.setFriction(friction).setRestitution(0.02).setDensity(600);
    out.push(c);
  }
  return out;
}

// Points on the outside of the shape, in its own space, for measuring how high it reaches.
export function hullPoints(key) {
  const pts = [];
  for (const p of SHAPES[key].parts) {
    const at = p.at || [0, 0, 0];
    let local = [];
    if (p.box) { const [w, h, d] = p.box; for (const x of [-w / 2, w / 2]) for (const y of [-h / 2, h / 2]) for (const z of [-d / 2, d / 2]) local.push([x, y, z]); }
    else if (p.cyl) { const [r, h] = p.cyl; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; for (const y of [-h / 2, h / 2]) local.push([Math.cos(a) * r, y, Math.sin(a) * r]); } }
    else if (p.hex) local = hexPoints(...p.hex);
    else if (p.prism) local = prismPoints(...p.prism);
    for (const q of local) pts.push(new THREE.Vector3(q[0] + at[0], q[1] + at[1], q[2] + at[2]));
  }
  return pts;
}
