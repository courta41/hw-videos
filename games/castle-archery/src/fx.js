// Effects: confetti/splash particles, contrail ribbons and floating score text.
import * as THREE from 'three';
import { clamp } from './noise.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
const C = new THREE.Color();

export class Particles {
  constructor(scene, count = 600) {
    const geo = new THREE.PlaneGeometry(1, 0.62);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: true }), count);
    this.mesh.frustumCulled = false;
    this.p = Array.from({ length: count }, () => ({ life: 0, max: 1, pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Quaternion(), axis: new THREE.Vector3(1, 0, 0), spin: 0, size: 0.1, drag: 1, grav: 1, flutter: 0.3 }));
    this.next = 0;
    for (let i = 0; i < count; i++) { M.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, M); this.mesh.setColorAt(i, C.set('#fff')); }
    scene.add(this.mesh);
  }

  emit(pos, { n = 40, speed = 6, colors = ['#e65c4f', '#f2b134', '#4fa3c7', '#7cc47f', '#f08fb0', '#ffffff'], size = 0.35, life = 2.2, up = 2, drag = 1.6, grav = 3, spread = 1, flutter = 0.3 } = {}) {
    for (let k = 0; k < n; k++) {
      const p = this.p[this.next]; const i = this.next;
      this.next = (this.next + 1) % this.p.length;
      p.pos.copy(pos);
      p.vel.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.35 + Math.random() * 0.65) * spread);
      p.vel.y += up;
      p.rot.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6));
      p.axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      p.spin = 4 + Math.random() * 10; p.size = size * (0.6 + Math.random() * 0.8);
      p.life = p.max = life * (0.6 + Math.random() * 0.6); p.drag = drag; p.grav = grav; p.flutter = flutter;
      this.mesh.setColorAt(i, C.set(colors[k % colors.length]));
    }
    this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt) {
    for (let i = 0; i < this.p.length; i++) {
      const p = this.p[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vel.multiplyScalar(Math.exp(-p.drag * dt));
      p.vel.y -= p.grav * dt;
      p.pos.addScaledVector(p.vel, dt);
      // flutter like paper
      p.pos.x += Math.sin(p.life * 7 + i) * p.flutter * dt;
      Q.setFromAxisAngle(p.axis, p.spin * dt); p.rot.multiply(Q);
      const s = p.life <= 0 ? 0 : p.size * clamp(p.life / (p.max * 0.3), 0, 1);
      M.compose(p.pos, p.rot, S.set(s, s, s));
      this.mesh.setMatrixAt(i, M);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// A soft ribbon that follows a plane and fades out behind it.
export class Trail {
  constructor(scene, color = '#ffffff', n = 48) {
    this.n = n;
    this.pts = Array.from({ length: n }, () => new THREE.Vector3());
    this.side = Array.from({ length: n }, () => new THREE.Vector3(1, 0, 0));
    this.count = 0;
    const g = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(new Float32Array(n * 2 * 4), 4);
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    g.setAttribute('position', this.posAttr);
    g.setAttribute('color', this.colAttr);
    this.color = new THREE.Color(color);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false;
    this.timer = 0;
    scene.add(this.mesh);
  }

  reset(p) { this.count = 0; this.push(p, new THREE.Vector3(1, 0, 0)); }

  push(p, side) {
    for (let i = this.n - 1; i > 0; i--) { this.pts[i].copy(this.pts[i - 1]); this.side[i].copy(this.side[i - 1]); }
    this.pts[0].copy(p); this.side[0].copy(side);
    this.count = Math.min(this.count + 1, this.n);
  }

  update(dt, head, side, active, scale) {
    this.timer += dt;
    if (active && this.timer > 0.035) { this.timer = 0; this.push(head, side); }
    if (active && this.count) { this.pts[0].copy(head); }
    if (!active && this.count > 0) { this.timer += dt; if (this.timer > 0.03) { this.timer = 0; this.count--; } }
    const pa = this.posAttr.array, ca = this.colAttr.array;
    for (let i = 0; i < this.n; i++) {
      const on = i < this.count;
      const f = on ? 1 - i / Math.max(this.count - 1, 1) : 0;
      const w = (0.02 + (1 - f) * 0.16) * scale;
      const p = this.pts[Math.min(i, Math.max(this.count - 1, 0))], s = this.side[Math.min(i, Math.max(this.count - 1, 0))];
      pa[i * 6] = p.x - s.x * w; pa[i * 6 + 1] = p.y - s.y * w; pa[i * 6 + 2] = p.z - s.z * w;
      pa[i * 6 + 3] = p.x + s.x * w; pa[i * 6 + 4] = p.y + s.y * w; pa[i * 6 + 5] = p.z + s.z * w;
      const a = on ? f * f * 0.75 : 0;
      for (const k of [0, 1]) { const o = (i * 2 + k) * 4; ca[o] = this.color.r; ca[o + 1] = this.color.g; ca[o + 2] = this.color.b; ca[o + 3] = a; }
    }
    this.posAttr.needsUpdate = true; this.colAttr.needsUpdate = true;
  }

  dispose(scene) { scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

// Floating "+200" style text that rises and fades.
export class Popups {
  constructor(scene) { this.scene = scene; this.items = []; }

  spawn(text, pos, viewer, { color = '#ffffff', sub = '', big = false } = {}) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    // shrink the font until the text fits the canvas
    const fit = (str, size, weight, maxW) => { for (let sz = size; sz > 20; sz -= 4) { g.font = `${weight} ${sz}px "Trebuchet MS", "Segoe UI", sans-serif`; if (g.measureText(str).width <= maxW) break; } };
    fit(text, big ? 120 : 104, 900, 480);
    g.lineWidth = 18; g.strokeStyle = 'rgba(40,30,60,0.75)'; g.lineJoin = 'round';
    g.strokeText(text, 256, sub ? 104 : 128); g.fillStyle = color; g.fillText(text, 256, sub ? 104 : 128);
    if (sub) {
      fit(sub, 52, 800, 490);
      g.lineWidth = 12; g.strokeText(sub, 256, 200); g.fillStyle = '#fff'; g.fillText(sub, 256, 200);
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, fog: false }));
    sp.renderOrder = 20;
    sp.position.copy(pos);
    const d = Math.max(pos.distanceTo(viewer), 2);
    const base = d * (big ? 0.16 : 0.12);
    sp.scale.set(base * 2, base, 1);
    this.scene.add(sp);
    this.items.push({ sp, t: 0, base, rise: d * 0.05 });
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i]; it.t += dt;
      const pop = it.t < 0.25 ? 0.5 + (it.t / 0.25) * 0.7 : it.t < 0.4 ? 1.2 - ((it.t - 0.25) / 0.15) * 0.2 : 1;
      it.sp.scale.set(it.base * 2 * pop, it.base * pop, 1);
      it.sp.position.y += it.rise * dt;
      it.sp.material.opacity = clamp(2.2 - it.t, 0, 1);
      if (it.t > 2.2) { this.scene.remove(it.sp); it.sp.material.map.dispose(); it.sp.material.dispose(); this.items.splice(i, 1); }
    }
  }
}
