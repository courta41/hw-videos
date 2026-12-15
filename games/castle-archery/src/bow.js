// The bow, its string, and arrows in flight.
import * as THREE from 'three';

export const ARROW_LEN = 0.74;
export const GRAVITY = 9.81;

const limbMat = new THREE.MeshLambertMaterial({ color: '#7a4a2a', flatShading: true });
const gripMat = new THREE.MeshLambertMaterial({ color: '#2f2a35' });
const goldMat = new THREE.MeshLambertMaterial({ color: '#e0b43c', flatShading: true });

// A recurve bow standing upright; the arrow leaves along -Z. The grip is at the origin.
export function makeBow() {
  const g = new THREE.Group();
  const tips = [];
  for (const s of [1, -1]) {
    const pts = [new THREE.Vector3(0, s * 0.06, 0), new THREE.Vector3(0, s * 0.3, 0.06), new THREE.Vector3(0, s * 0.55, 0.12), new THREE.Vector3(0, s * 0.66, 0.1)];
    const curve = new THREE.CatmullRomCurve3(pts);
    const limb = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.016, 6), limbMat);
    g.add(limb);
    const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), goldMat); tipCap.position.copy(pts[3]); g.add(tipCap);
    tips.push(pts[3].clone());
  }
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8), gripMat); g.add(grip);
  const rest = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.015, 0.05), goldMat); rest.position.set(-0.025, 0.07, -0.01); g.add(rest);
  const stringGeo = new THREE.BufferGeometry().setFromPoints([tips[0], new THREE.Vector3(0, 0, 0.1), tips[1]]);
  const string = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: '#f4efe4' }));
  g.add(string);
  g.userData = { tips, string, rest: new THREE.Vector3(0, 0, 0.1) };
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// Pull the string back to a point given in the bow's local space (or rest it when null).
const _n = new THREE.Vector3();
export function setString(bow, localNock) {
  const { tips, string, rest } = bow.userData;
  const p = string.geometry.attributes.position;
  _n.copy(localNock || rest);
  p.setXYZ(0, tips[0].x, tips[0].y, tips[0].z + (localNock ? 0.02 : 0));
  p.setXYZ(1, _n.x, _n.y, _n.z);
  p.setXYZ(2, tips[1].x, tips[1].y, tips[1].z + (localNock ? 0.02 : 0));
  p.needsUpdate = true;
}

// Arrow mesh: tip at the origin, shaft running back along +Z.
export function makeArrow(fire = false) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, ARROW_LEN, 5), new THREE.MeshLambertMaterial({ color: fire ? '#3a2a20' : '#c8a070' }));
  shaft.rotation.x = Math.PI / 2; shaft.position.z = ARROW_LEN / 2; g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.06, 4), new THREE.MeshLambertMaterial({ color: fire ? '#ff8a2a' : '#9aa3ad', emissive: fire ? '#ff5a00' : '#000000' }));
  head.rotation.x = -Math.PI / 2; head.position.z = 0.01; g.add(head);
  const fl = new THREE.MeshLambertMaterial({ color: fire ? '#ffcf3f' : '#e65c4f', side: THREE.DoubleSide });
  for (let k = 0; k < 3; k++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.1), fl);
    f.position.set(0, 0, ARROW_LEN - 0.07);
    f.rotation.set(Math.PI / 2, 0, 0);
    const holder = new THREE.Group(); holder.rotation.z = (k / 3) * Math.PI * 2; f.position.y = 0; f.position.x = 0.02;
    holder.add(f); g.add(holder);
  }
  if (fire) {
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.85, fog: false }));
    flame.scale.set(1, 1, 2.2); flame.position.z = 0.06; g.add(flame); g.userData.flame = flame;
  }
  return g;
}

const _m = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0), _t = new THREE.Vector3();
export function aimMesh(mesh, pos, dir) {
  _t.copy(pos).add(dir);
  _m.lookAt(pos, _t, Math.abs(dir.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : _up);
  mesh.quaternion.setFromRotationMatrix(_m);
  mesh.position.copy(pos);
}

export class Arrow {
  constructor(scene, pos, vel, fire) {
    this.mesh = makeArrow(fire);
    this.fire = fire;
    this.pos = pos.clone(); this.prev = pos.clone(); this.vel = vel.clone();
    this.state = 'flying'; this.t = 0; this.rest = 0;
    this.start = pos.clone();
    aimMesh(this.mesh, this.pos, this.vel.clone().normalize());
    scene.add(this.mesh);
  }

  step(h) {
    this.prev.copy(this.pos);
    this.vel.y -= GRAVITY * h;
    this.vel.multiplyScalar(1 - 0.004 * h);
    this.pos.addScaledVector(this.vel, h);
    this.t += h;
  }

  sync() { if (this.state === 'flying') aimMesh(this.mesh, this.pos, _t.copy(this.vel).normalize()); }
}
