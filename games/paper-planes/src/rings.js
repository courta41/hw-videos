// Glowing hoops to fly through.
import * as THREE from 'three';
import { mulberry32, clamp } from './noise.js';
import { FOG_DENSITY } from './world.js';

const ringVS = /* glsl */`
  varying vec3 vN; varying vec3 vW; varying vec2 vUv;
  void main(){ vUv = uv; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const ringFS = /* glsl */`
  uniform vec3 colA; uniform vec3 colB; uniform float time; uniform float glow; uniform float fade; uniform float fogDensity; uniform vec3 fogColor;
  varying vec3 vN; varying vec3 vW; varying vec2 vUv;
  void main(){
    vec3 V = normalize(cameraPosition - vW);
    float rim = pow(1.0 - abs(dot(normalize(vN), V)), 2.0);
    float band = 0.5 + 0.5*sin(vUv.x*6.2831*6.0 - time*5.0);
    vec3 col = mix(colA, colB, band*0.6);
    col += rim*0.5 + glow*0.6;
    float d = length(cameraPosition - vW);
    float f = 1.0 - exp(-fogDensity*fogDensity*d*d*0.35);
    col = mix(col, fogColor, f);
    gl_FragColor = vec4(col, fade);
  }`;

const discFS = /* glsl */`
  uniform vec3 colA; uniform float time; uniform float fade;
  varying vec2 vUv;
  void main(){
    float r = length(vUv - 0.5)*2.0;
    float ring = smoothstep(0.55, 0.98, r) * (1.0 - smoothstep(0.98, 1.0, r));
    float sweep = 0.5 + 0.5*sin(r*18.0 - time*6.0);
    float a = ring*0.28 + (1.0-r)*0.025*sweep;
    gl_FragColor = vec4(colA*a*fade, 1.0);
  }`;

const PALETTES = {
  normal: ['#5fd0ff', '#ffffff'],
  gold: ['#ffcf4a', '#fff3c4'],
};

export class Rings {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.group = new THREE.Group();
    scene.add(this.group);
    this.torus = new THREE.TorusGeometry(1, 0.075, 10, 56);
    this.disc = new THREE.CircleGeometry(1.0, 48);
    this.fogColor = new THREE.Vector3(0.949, 0.812, 0.682);
  }

  clear() { for (const r of this.list) this.group.remove(r.obj); this.list = []; }

  // Lay out a fresh course: rings get further, lower and sometimes move.
  build(seed, wave = 0, heightAt = () => -100) {
    this.clear();
    const rnd = mulberry32(seed);
    const count = 8;
    // Heights follow the path of an average throw, so a decent throw lines up with them.
    const path = [[0, 1.5], [10, 2.0], [20, 1.2], [30, -1.5], [40, -5], [60, -10.5], [80, -15], [100, -19.5], [140, -27]];
    const pathY = (d) => { for (let k = 1; k < path.length; k++) if (d <= path[k][0]) { const [d0, y0] = path[k - 1], [d1, y1] = path[k]; return y0 + ((d - d0) / (d1 - d0)) * (y1 - y0); } return -27; };
    for (let i = 0; i < count; i++) {
      const dist = 11 + i * 9 + rnd() * 5 + wave * 5;
      const side = (i % 2 ? 1 : -1) * (1 + rnd() * (3 + dist * 0.3));
      const x = side, z = -dist;
      const y = pathY(dist) + (rnd() - 0.5) * (2 + wave);
      const gold = (i >= 5 && rnd() < 0.35) || (i === count - 1);
      const r = gold ? 2.2 + dist * 0.015 : 2.8 + dist * 0.02;
      const moving = wave > 0 && rnd() < 0.5;
      this.add(new THREE.Vector3(x, Math.max(y, heightAt(x, z) + r + 5), z), r, gold, moving, rnd);
    }
  }

  // The live hoop the plane is heading for, if it is close to its line of flight.
  ahead(pos, vel, maxAngle = 0.32, maxDist = 70) {
    let best = null, bestA = maxAngle;
    const v = vel.clone().normalize(), d = new THREE.Vector3();
    for (const r of this.list) {
      if (r.state !== 'live') continue;
      d.copy(r.obj.position).sub(pos);
      const len = d.length(); if (len > maxDist || len < 0.5) continue;
      const a = v.angleTo(d.divideScalar(len));
      if (a < bestA) { bestA = a; best = r; }
    }
    return best;
  }

  add(pos, radius, gold, moving, rnd) {
    const [a, b] = gold ? PALETTES.gold : PALETTES.normal;
    const uniforms = {
      colA: { value: new THREE.Color(a) }, colB: { value: new THREE.Color(b) }, time: { value: 0 },
      glow: { value: 0 }, fade: { value: 1 }, fogDensity: { value: FOG_DENSITY }, fogColor: { value: this.fogColor },
    };
    const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: ringVS, fragmentShader: ringFS, transparent: true });
    const obj = new THREE.Group();
    const torus = new THREE.Mesh(this.torus, mat);
    const disc = new THREE.Mesh(this.disc, new THREE.ShaderMaterial({ uniforms, vertexShader: ringVS, fragmentShader: discFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    obj.add(torus, disc);
    obj.position.copy(pos);
    obj.scale.setScalar(radius);
    // face back toward the deck
    obj.lookAt(0, pos.y * 0.6 + 1, 0);
    this.group.add(obj);
    const ring = { obj, uniforms, home: pos.clone(), radius, gold, moving, ph: rnd() * 6.28, state: 'live', t: 0, normal: new THREE.Vector3() };
    this.list.push(ring);
    return ring;
  }

  update(t, dt) {
    for (const r of this.list) {
      r.uniforms.time.value = t + r.ph;
      if (r.moving && r.state === 'live') {
        r.obj.position.x = r.home.x + Math.sin(t * 0.6 + r.ph) * 4;
        r.obj.position.y = r.home.y + Math.sin(t * 0.9 + r.ph) * 1.5;
      }
      if (r.state === 'live') {
        const pulse = 1 + Math.sin(t * 3 + r.ph) * 0.03;
        r.obj.scale.setScalar(r.radius * pulse);
        r.uniforms.glow.value = Math.max(0, r.uniforms.glow.value - dt * 2);
        r.obj.children[0].rotation.z += dt * 0.6;
      } else if (r.state === 'popped') {
        r.t += dt;
        const k = clamp(r.t / 0.6, 0, 1);
        r.obj.scale.setScalar(r.radius * (1 + k * 1.2));
        r.uniforms.fade.value = 1 - k; r.uniforms.glow.value = 1;
        if (k >= 1) { r.state = 'gone'; r.obj.visible = false; }
      }
    }
  }

  // Did the segment a->b pass through a live ring? Returns the ring or null.
  test(a, b) {
    for (const r of this.list) {
      if (r.state !== 'live') continue;
      const c = r.obj.position;
      const n = r.normal.set(0, 0, 1).applyQuaternion(r.obj.quaternion);
      const da = a.clone().sub(c).dot(n), db = b.clone().sub(c).dot(n);
      if ((da > 0) === (db > 0)) continue;
      const t = da / (da - db);
      const hit = a.clone().lerp(b, t);
      if (hit.distanceTo(c) <= r.radius * 1.02) return r;
    }
    return null;
  }

  pop(r) { r.state = 'popped'; r.t = 0; }
  get remaining() { return this.list.filter((r) => r.state === 'live').length; }
}
