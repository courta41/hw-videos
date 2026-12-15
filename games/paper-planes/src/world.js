// The seaside world: sky, sea, terrain, town, landmarks, wildlife and the player's viewing deck.
// Everything is generated in code: no image, model or sound files.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, mulberry32, clamp, lerp, smoothstep } from './noise.js';

export const WATER_Y = -30;
export const SUN_DIR = new THREE.Vector3(-0.75, 0.3, -0.6).normalize();
export const FOG_COLOR = new THREE.Color('#f2cfae');
export const FOG_DENSITY = 0.0021;

// ---------------------------------------------------------------- terrain shape
export function coastAt(x) {
  const ax = Math.abs(x);
  return 136 + 15 * Math.sin(x * 0.019 + 1.3) + 7 * Math.sin(x * 0.047 + 0.4) + 92 * smoothstep(85, 175, ax);
}

export function heightAt(x, z) {
  const d = -z, ax = Math.abs(x);
  const coast = coastAt(x);
  const n = fbm(x * 0.025 + 11.3, z * 0.025 - 4.1, 4);
  const nearDeck = smoothstep(5, 16, Math.hypot(x, z * 1.3));
  const plateau = -0.45 + clamp(-d, 0, 90) * 0.13 + n * 1.4 * nearDeck;
  let slope;
  if (d <= coast) {
    const t = clamp((d - 17) / (coast - 17), 0, 1);
    slope = -14.5 - 14.9 * Math.pow(t, 1.2) + n * 1.3 * (1 - t * 0.7);
  } else {
    slope = -29.4 - Math.min(14, (d - coast) * 0.32) + n * 0.8;
  }
  let h = lerp(plateau, slope, smoothstep(4.5, 17, d));
  const hill = 21 * smoothstep(55, 155, ax) * (0.8 + 0.35 * fbm(x * 0.012 + 5, z * 0.012, 3));
  const hillFade = 1 - smoothstep(coast - 14, coast + 22, d);
  h += hill * hillFade;
  return h;
}

function slopeAt(x, z) {
  const e = 1.5;
  const dx = heightAt(x + e, z) - heightAt(x - e, z);
  const dz = heightAt(x, z + e) - heightAt(x, z - e);
  return Math.hypot(dx, dz) / (2 * e);
}

// ---------------------------------------------------------------- geometry helpers
const _c = new THREE.Color();
function paint(geom, color, jitter = 0, rnd = Math.random) {
  const g = geom.index ? geom.toNonIndexed() : geom;
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  }
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  _c.set(color);
  for (let i = 0; i < n; i += 3) {
    const j = jitter ? 1 + (rnd() - 0.5) * jitter : 1;
    for (let k = 0; k < 3 && i + k < n; k++) {
      col[(i + k) * 3] = _c.r * j; col[(i + k) * 3 + 1] = _c.g * j; col[(i + k) * 3 + 2] = _c.b * j;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function place(geom, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz));
  geom.applyMatrix4(m);
  return geom;
}

class Batch {
  constructor() { this.parts = []; }
  add(geom, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, jitter = 0) {
    this.parts.push(paint(place(geom, x, y, z, rx, ry, rz, sx, sy, sz), color, jitter));
  }
  addRaw(g) { this.parts.push(g); }
  build(material) {
    const g = mergeGeometries(this.parts, false);
    g.computeBoundingSphere();
    return new THREE.Mesh(g, material);
  }
}

function prismGeometry() {
  // Triangular roof prism: base 1x1 on y=0, ridge along x at y=1.
  const p = [
    // front slope (z+)
    -0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 1, 0, -0.5, 0, 0.5, 0.5, 1, 0, -0.5, 1, 0,
    // back slope (z-)
    0.5, 0, -0.5, -0.5, 0, -0.5, -0.5, 1, 0, 0.5, 0, -0.5, -0.5, 1, 0, 0.5, 1, 0,
    // gable ends
    -0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 1, 0,
    0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 1, 0,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const uv = [];
  for (let i = 0; i < p.length / 3; i++) uv.push(p[i * 3] + 0.5, p[i * 3 + 1]);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- textures
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function windowTextures() {
  const draw = (emissive) => (g, w, h) => {
    g.fillStyle = emissive ? '#000' : '#fff'; g.fillRect(0, 0, w, h);
    // 2 floors x 2 windows
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const x = 18 + c * 62, y = 16 + r * 60;
      if (emissive) {
        const lit = (r * 2 + c) % 3 !== 1;
        g.fillStyle = lit ? '#ffb35c' : '#000';
        g.fillRect(x + 4, y + 4, 28, 32);
      } else {
        g.fillStyle = '#e9e4da'; g.fillRect(x, y, 36, 40);
        g.fillStyle = '#3b4a5e'; g.fillRect(x + 4, y + 4, 28, 32);
        g.fillStyle = '#8ea6c2'; g.fillRect(x + 6, y + 6, 10, 12);
        g.fillStyle = '#e9e4da'; g.fillRect(x + 16, y + 4, 3, 32); g.fillRect(x + 4, y + 19, 28, 3);
      }
    }
    if (!emissive) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, h - 10, w, 10); }
  };
  return { map: canvasTex(128, 128, draw(false)), emissive: canvasTex(128, 128, draw(true)) };
}

// ---------------------------------------------------------------- the world
export function createWorld(scene, renderer) {
  const rnd = mulberry32(20261215);
  const updaters = [];
  const colliders = []; // houses: {x,z,c,s,hw,hd,top}
  const uniforms = { time: { value: 0 } };

  // Lights
  const hemi = new THREE.HemisphereLight('#c7dcff', '#d0a072', 1.35);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffd8ae', 2.4);
  sun.position.copy(SUN_DIR).multiplyScalar(30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera; sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; sc.near = 1; sc.far = 70;
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  scene.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY);

  // ---------------- sky dome
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { sunDir: { value: SUN_DIR }, time: uniforms.time },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){ vDir = position; vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
    fragmentShader: /* glsl */`
      uniform vec3 sunDir; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        float sa = dot(normalize(vec3(d.x,0.,d.z)), normalize(vec3(sunDir.x,0.,sunDir.z)))*0.5+0.5;
        vec3 horizon = mix(vec3(0.95,0.80,0.72), vec3(1.0,0.74,0.52), sa);
        vec3 mid = vec3(0.55,0.70,0.90);
        vec3 zen = vec3(0.20,0.39,0.72);
        vec3 col = mix(horizon, mid, smoothstep(0.0,0.22,h));
        col = mix(col, zen, smoothstep(0.22,0.85,h));
        col = mix(col, vec3(0.949,0.812,0.682), smoothstep(0.02,-0.06,h));
        float s = max(dot(d, sunDir), 0.0);
        col += vec3(1.0,0.62,0.32)*pow(s,4.0)*0.28*(1.0-smoothstep(0.0,0.5,h));
        col += vec3(1.0,0.82,0.55)*pow(s,24.0)*0.45;
        col += vec3(1.0,0.95,0.8)*pow(s,300.0)*0.9;
        col = mix(col, vec3(1.0,0.97,0.88), smoothstep(0.9990,0.9994,s));
        gl_FragColor = vec4(col,1.0);
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 40, 20), skyMat);
  sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);

  // ---------------- terrain
  const TW = 1000, TD = 720, TCX = 0, TCZ = -190;
  const tg = new THREE.PlaneGeometry(TW, TD, 230, 170);
  tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position;
  const tcol = new Float32Array(tp.count * 3);
  const sand = new THREE.Color('#ead7a4'), wetSand = new THREE.Color('#bfae86');
  const grassA = new THREE.Color('#6f9a45'), grassB = new THREE.Color('#9cb156'), grassC = new THREE.Color('#5a8240');
  const rock = new THREE.Color('#9a8c7e'), road = new THREE.Color('#b9ab98'), seabed = new THREE.Color('#8f9e86');
  const tmp = new THREE.Color();
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i) + TCX, z = tp.getZ(i) + TCZ;
    const h = heightAt(x, z);
    tp.setXYZ(i, x, h, z);
    const sl = slopeAt(x, z);
    const n = fbm(x * 0.06, z * 0.06, 3);
    tmp.copy(grassA).lerp(grassB, clamp(n * 1.2 + 0.5, 0, 1));
    if (h > -3) tmp.lerp(grassC, 0.35);
    const d = -z, coast = coastAt(x);
    // streets between rows of houses
    if (d > 22 && d < coast - 8 && Math.abs(x) < 105) {
      const rowPos = ((d - 26 + 6.5) % 13 + 13) % 13;
      if (rowPos > 11.2 || rowPos < 0.6) tmp.lerp(road, 0.85);
    }
    tmp.lerp(rock, smoothstep(0.75, 1.25, sl));
    if (h < WATER_Y + 1.4) tmp.copy(sand).lerp(wetSand, smoothstep(WATER_Y + 0.6, WATER_Y - 0.4, h));
    if (h < WATER_Y - 1.5) tmp.copy(seabed);
    tcol[i * 3] = tmp.r; tcol[i * 3 + 1] = tmp.g; tcol[i * 3 + 2] = tmp.b;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
  tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  scene.add(terrain);

  // Height texture for shoreline foam on the sea
  const HT = 256;
  const hdata = new Uint8Array(HT * HT * 4);
  for (let j = 0; j < HT; j++) for (let i = 0; i < HT; i++) {
    const x = TCX - TW / 2 + (i + 0.5) / HT * TW, z = TCZ - TD / 2 + (j + 0.5) / HT * TD;
    const h = heightAt(x, z) - WATER_Y; // metres above water
    const v = clamp((h + 8) / 10, 0, 1);
    const k = (j * HT + i) * 4;
    hdata[k] = v * 255; hdata[k + 1] = 0; hdata[k + 2] = 0; hdata[k + 3] = 255;
  }
  const heightTex = new THREE.DataTexture(hdata, HT, HT);
  heightTex.magFilter = THREE.LinearFilter; heightTex.minFilter = THREE.LinearFilter;
  heightTex.needsUpdate = true;

  // ---------------- sea
  const seaMat = new THREE.ShaderMaterial({
    uniforms: {
      time: uniforms.time, sunDir: { value: SUN_DIR }, heightTex: { value: heightTex },
      tBounds: { value: new THREE.Vector4(TCX - TW / 2, TCZ - TD / 2, TW, TD) },
      fogColor: { value: new THREE.Vector3(0.949, 0.812, 0.682) }, fogDensity: { value: FOG_DENSITY },
    },
    vertexShader: /* glsl */`
      uniform float time; varying vec3 vWorld; varying vec3 vN;
      vec3 gw(vec2 p, vec2 dir, float k, float a, float sp, inout vec3 tan, inout vec3 bin){
        float f = k*dot(dir,p) - sp*time; float c = cos(f), s = sin(f);
        tan += vec3(-dir.x*dir.x*a*k*s*0.6, dir.x*a*k*c, -dir.x*dir.y*a*k*s*0.6);
        bin += vec3(-dir.x*dir.y*a*k*s*0.6, dir.y*a*k*c, -dir.y*dir.y*a*k*s*0.6);
        return vec3(dir.x*a*c*0.6, a*s, dir.y*a*c*0.6);
      }
      void main(){
        vec4 w = modelMatrix*vec4(position,1.0);
        vec3 tan = vec3(1,0,0), bin = vec3(0,0,1);
        vec3 o = vec3(0);
        o += gw(w.xz, normalize(vec2(0.3,1.0)), 0.16, 0.22, 1.3, tan, bin);
        o += gw(w.xz, normalize(vec2(-0.6,0.8)), 0.27, 0.12, 1.8, tan, bin);
        o += gw(w.xz, normalize(vec2(0.9,0.4)), 0.45, 0.06, 2.4, tan, bin);
        o += gw(w.xz, normalize(vec2(-0.2,1.0)), 0.07, 0.35, 0.8, tan, bin);
        w.xyz += o;
        vN = normalize(cross(bin, tan));
        vWorld = w.xyz;
        gl_Position = projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: /* glsl */`
      uniform float time; uniform vec3 sunDir; uniform sampler2D heightTex; uniform vec4 tBounds;
      uniform vec3 fogColor; uniform float fogDensity;
      varying vec3 vWorld; varying vec3 vN;
      float hsh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){
        vec3 V = normalize(cameraPosition - vWorld);
        float dist = length(cameraPosition - vWorld);
        vec3 N = vN;
        // fine ripples
        vec2 q = vWorld.xz;
        float r1 = sin(q.x*1.7 + time*2.1 + sin(q.y*1.3))*0.5 + sin(q.y*2.3 - time*1.7 + sin(q.x*0.9))*0.5;
        float r2 = sin((q.x+q.y)*3.1 + time*3.3)*0.5 + sin((q.x-q.y)*2.7 - time*2.6)*0.5;
        float fine = 1.0 - smoothstep(20.0, 160.0, dist);
        N = normalize(N + vec3(r1*0.09 + r2*0.05, 0.0, r2*0.08 - r1*0.04)*fine);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 R = reflect(-V, N);
        float ry = max(R.y, 0.0);
        vec3 skyRef = mix(vec3(1.0,0.78,0.6), vec3(0.45,0.62,0.86), smoothstep(0.0,0.4,ry));
        vec3 deep = vec3(0.07,0.30,0.42), shallow = vec3(0.16,0.58,0.60);
        vec2 uv = (vWorld.xz - tBounds.xy)/tBounds.zw;
        float th = 0.0;
        if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) th = texture2D(heightTex, uv).r*10.0 - 8.0; else th = -10.0;
        float depthF = smoothstep(-6.0, -0.5, th);
        vec3 col = mix(deep, shallow, depthF);
        col = mix(col, skyRef, clamp(fres*0.85 + 0.12, 0.0, 1.0));
        float s = max(dot(R, sunDir), 0.0);
        col += vec3(1.0,0.86,0.62)*(pow(s, 220.0)*3.0 + pow(s, 30.0)*0.25);
        // glitter
        float g = hsh(floor(q*2.2) + floor(time*6.0));
        col += vec3(1.0,0.9,0.7)*step(0.985, g)*pow(s,6.0)*1.6*fine;
        // shoreline foam bands
        float shore = smoothstep(-2.6, -0.05, th);
        float band = 0.5 + 0.5*sin(th*5.0 + time*1.8 + hsh(floor(q*0.5))*0.6);
        float foam = shore * smoothstep(0.45, 0.95, band) + smoothstep(-0.5, -0.02, th);
        foam *= 0.8 + 0.2*sin(q.x*3.0+time*2.0);
        col = mix(col, vec3(0.97,0.97,0.94), clamp(foam, 0.0, 0.85));
        float fogF = 1.0 - exp(-fogDensity*fogDensity*dist*dist);
        col = mix(col, fogColor, fogF);
        gl_FragColor = vec4(col, 1.0);
      }`,
    fog: false, toneMapped: false,
  });
  const seaGeom = new THREE.PlaneGeometry(2600, 2000, 220, 170);
  seaGeom.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(seaGeom, seaMat);
  sea.position.set(0, WATER_Y, -800);
  sea.frustumCulled = false;
  scene.add(sea);

  // ---------------- town
  const lambert = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const wins = windowTextures();
  const wallMat = new THREE.MeshLambertMaterial({ map: wins.map, emissiveMap: wins.emissive, emissive: new THREE.Color('#ffae55'), emissiveIntensity: 0.45 });
  const roofMat = new THREE.MeshLambertMaterial({ flatShading: true });
  const wallPal = ['#f6efe0', '#f3d9c4', '#cfe3ea', '#f2e3b3', '#e9c7c9', '#d6e6cf', '#fbf6ee', '#e7d2b3', '#c9d6ef'];
  const roofPal = ['#5b6470', '#a0533f', '#7a4b3a', '#4d5a66', '#b9694d', '#6c6f75'];
  const houses = [];
  for (let row = 0; row < 9; row++) {
    const d0 = 26 + row * 13;
    let x = -108 + rnd() * 6;
    while (x < 108) {
      const w = 4 + rnd() * 3.5, dep = 5 + rnd() * 2.5;
      const cx = x + w / 2, cz = -(d0 + (rnd() - 0.5) * 1.5);
      x += w + (rnd() < 0.18 ? 4 + rnd() * 6 : 0.4 + rnd() * 1.2);
      const coast = coastAt(cx);
      if (-cz > coast - 11) continue;
      if (cx > 26 && cx < 54 && -cz > coast - 32) continue; // pier plaza
      if (cx > -6 && cx < 22 && -cz > coast - 34) continue; // fair
      if (Math.abs(cx) > 70 && rnd() < smoothstep(70, 105, Math.abs(cx))) continue;
      if (slopeAt(cx, cz) > 0.75) continue;
      const rot = (rnd() - 0.5) * 0.12;
      const c = Math.cos(rot), s = Math.sin(rot);
      let base = Infinity, topG = -Infinity;
      for (const [ox, oz] of [[-w / 2, -dep / 2], [w / 2, -dep / 2], [-w / 2, dep / 2], [w / 2, dep / 2]]) {
        const hx = cx + ox * c + oz * s, hz = cz - ox * s + oz * c;
        const hh = heightAt(hx, hz); base = Math.min(base, hh); topG = Math.max(topG, hh);
      }
      const wallH = (rnd() < 0.55 ? 5.2 : 3.4) + rnd() * 0.8;
      const top = topG + wallH;
      const roofH = 1.4 + rnd() * 1.3;
      houses.push({ cx, cz, w, dep, rot, base: base - 0.5, top, roofH,
        wall: wallPal[Math.floor(rnd() * wallPal.length)], roof: roofPal[Math.floor(rnd() * roofPal.length)],
        chimney: rnd() < 0.55 });
      colliders.push({ x: cx, z: cz, c, s, hw: w / 2 + 0.2, hd: dep / 2 + 0.2, top: top + roofH * 0.6 });
    }
  }
  const nH = houses.length;
  const wallGeo = new THREE.BoxGeometry(1, 1, 1); wallGeo.translate(0, 0.5, 0);
  const walls = new THREE.InstancedMesh(wallGeo, wallMat, nH);
  const roofs = new THREE.InstancedMesh(prismGeometry(), roofMat, nH);
  const chimGeo = new THREE.BoxGeometry(0.7, 1.6, 0.7); chimGeo.translate(0, 0.8, 0);
  const chims = new THREE.InstancedMesh(chimGeo, new THREE.MeshLambertMaterial({ color: '#9b6b56' }), nH);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
  houses.forEach((h, i) => {
    Q.setFromEuler(E.set(0, h.rot, 0));
    M.compose(P.set(h.cx, h.base, h.cz), Q, S.set(h.w, h.top - h.base, h.dep)); walls.setMatrixAt(i, M);
    walls.setColorAt(i, _c.set(h.wall));
    M.compose(P.set(h.cx, h.top, h.cz), Q, S.set(h.w + 0.6, h.roofH, h.dep + 0.6)); roofs.setMatrixAt(i, M);
    roofs.setColorAt(i, _c.set(h.roof).multiplyScalar(0.9 + rnd() * 0.2));
    const ox = (rnd() - 0.5) * h.w * 0.6;
    M.compose(P.set(h.cx + ox * Math.cos(h.rot), h.top + h.roofH * 0.35, h.cz - ox * Math.sin(h.rot) + h.dep * 0.18), Q, h.chimney ? S.set(1, 1, 1) : S.set(0, 0, 0));
    chims.setMatrixAt(i, M); chims.setColorAt(i, _c.set('#a8735c'));
  });
  scene.add(walls, roofs, chims);

  // ---------------- trees (with wind sway)
  const trees = [];
  for (let i = 0; i < 1400 && trees.length < 420; i++) {
    const x = (rnd() - 0.5) * 420, z = 30 - rnd() * 290;
    const d = -z, h = heightAt(x, z);
    if (h < WATER_Y + 1.6) continue;
    if (Math.hypot(x, z) < 9) continue;
    if (d > -3 && d < 16 && Math.abs(x) < 14) continue; // keep the view clear from the deck
    if (slopeAt(x, z) > 0.9) continue;
    let blocked = false;
    for (const hs of houses) if (Math.abs(hs.cx - x) < hs.w / 2 + 2 && Math.abs(hs.cz - z) < hs.dep / 2 + 2) { blocked = true; break; }
    if (blocked) continue;
    trees.push({ x, z, h, s: 0.8 + rnd() * 1.1, kind: rnd() < 0.35 ? 1 : 0 });
  }
  const swayPatch = (mat) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.time = uniforms.time;
      sh.vertexShader = 'uniform float time;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          float sw = sin(time*1.6 + ip.x*0.31 + ip.z*0.17) * 0.06 * max(position.y, 0.0);
          transformed.x += sw; transformed.z += sw*0.5; }`);
    };
    return mat;
  };
  const foliageGeo = new THREE.IcosahedronGeometry(1, 0);
  const pineGeo = new THREE.ConeGeometry(1, 2.6, 6); pineGeo.translate(0, 1.0, 0);
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.6, 5); trunkGeo.translate(0, 0.8, 0);
  const leafMat = swayPatch(new THREE.MeshLambertMaterial({ flatShading: true }));
  const pineMat = swayPatch(new THREE.MeshLambertMaterial({ flatShading: true }));
  const broad = trees.filter((t) => t.kind === 0), pines = trees.filter((t) => t.kind === 1);
  const leaves = new THREE.InstancedMesh(foliageGeo, leafMat, broad.length);
  const pineM = new THREE.InstancedMesh(pineGeo, pineMat, pines.length);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: '#7a5a43', flatShading: true }), trees.length);
  const leafCols = ['#5f9a3e', '#7fae47', '#4f8a3a', '#93b44f', '#6aa346'];
  broad.forEach((t, i) => {
    M.compose(P.set(t.x, t.h + 1.4 * t.s + 0.6 * t.s, t.z), Q.setFromEuler(E.set(rnd(), rnd() * 6, rnd())), S.set(1.3 * t.s, 1.1 * t.s, 1.3 * t.s));
    leaves.setMatrixAt(i, M); leaves.setColorAt(i, _c.set(leafCols[i % 5]));
  });
  pines.forEach((t, i) => {
    M.compose(P.set(t.x, t.h + 1.0 * t.s, t.z), Q.identity(), S.set(0.9 * t.s, 1.2 * t.s, 0.9 * t.s));
    pineM.setMatrixAt(i, M); pineM.setColorAt(i, _c.set(i % 2 ? '#3f6f3a' : '#4d7d40'));
  });
  trees.forEach((t, i) => { M.compose(P.set(t.x, t.h - 0.2, t.z), Q.identity(), S.set(t.s, t.s, t.s)); trunks.setMatrixAt(i, M); });
  scene.add(leaves, pineM, trunks);

  // ---------------- static landmarks (merged into one mesh)
  const B = new Batch();
  // Pier
  const pierX = 40, pierCoast = coastAt(pierX);
  const pierY = WATER_Y + 3.2;
  B.add(new THREE.BoxGeometry(6, 0.4, 80), '#a07a58', pierX, pierY, -(pierCoast - 6) - 40);
  for (let k = 0; k < 14; k++) {
    for (const sx of [-2.6, 2.6]) B.add(new THREE.CylinderGeometry(0.22, 0.22, 8, 6), '#6d5442', pierX + sx, pierY - 4, -(pierCoast - 6) - 3 - k * 5.6);
    if (k % 2 === 0) for (const sx of [-2.8, 2.8]) {
      B.add(new THREE.CylinderGeometry(0.07, 0.07, 3, 5), '#2f3c48', pierX + sx, pierY + 1.6, -(pierCoast - 6) - 3 - k * 5.6);
    }
  }
  B.add(new THREE.BoxGeometry(6.2, 0.9, 80), '#e6e1d6', pierX, pierY + 0.75, -(pierCoast - 6) - 40, 0, 0, 0, 1, 1, 1);
  // pavilion at the end of the pier
  const pavZ = -(pierCoast - 6) - 84;
  B.add(new THREE.BoxGeometry(16, 0.5, 14), '#a07a58', pierX, pierY, pavZ);
  B.add(new THREE.BoxGeometry(11, 4, 9), '#f4ede1', pierX, pierY + 2.2, pavZ);
  B.add(new THREE.ConeGeometry(8.2, 4, 4), '#3f7f86', pierX, pierY + 6.2, pavZ, 0, Math.PI / 4, 0);
  B.add(new THREE.SphereGeometry(0.6, 8, 6), '#e8c35a', pierX, pierY + 8.4, pavZ);
  for (let k = 0; k < 10; k++) for (const sx of [-6, 6]) B.add(new THREE.CylinderGeometry(0.25, 0.25, 8, 6), '#6d5442', pierX + sx, pierY - 4, pavZ + (k - 4.5) * 1.4);

  // Lighthouse on the right headland
  const lhX = 158, lhZ = -(coastAt(158) - 18), lhY = heightAt(lhX, lhZ);
  for (let k = 0; k < 5; k++) {
    const r0 = 2.7 - k * 0.22, r1 = 2.7 - (k + 1) * 0.22;
    B.add(new THREE.CylinderGeometry(r1, r0, 3.2, 12), k % 2 ? '#c8463b' : '#f7f2ea', lhX, lhY + 1.6 + k * 3.2, lhZ);
  }
  B.add(new THREE.CylinderGeometry(2.4, 2.4, 0.35, 12), '#33363d', lhX, lhY + 16.2, lhZ);
  B.add(new THREE.CylinderGeometry(1.1, 1.1, 0.25, 10), '#33363d', lhX, lhY + 19.0, lhZ);
  B.add(new THREE.ConeGeometry(1.45, 1.8, 10), '#c8463b', lhX, lhY + 20.0, lhZ);
  B.add(new THREE.BoxGeometry(7, 3, 5), '#f7f2ea', lhX - 5, lhY + 1.5, lhZ + 1);
  B.add(prismGeometry(), '#5b6470', lhX - 5, lhY + 3, lhZ + 1, 0, 0, 0, 7.4, 1.6, 5.4);

  // Windmill on the left hill
  const wmX = -128, wmZ = -58, wmY = heightAt(wmX, wmZ);
  B.add(new THREE.CylinderGeometry(1.6, 3.0, 11, 8), '#f1ebdf', wmX, wmY + 5.5, wmZ);
  B.add(new THREE.ConeGeometry(2.0, 2.6, 8), '#4f5c66', wmX, wmY + 12.3, wmZ);

  // Fairground ferris wheel supports
  const fwX = 8, fwZ = -(coastAt(8) - 20), fwY = heightAt(fwX, fwZ), fwR = 10, fwH = fwY + fwR + 2.2;
  for (const sz of [-1.6, 1.6]) {
    B.add(new THREE.BoxGeometry(0.35, fwR + 3, 0.35), '#e9e6e0', fwX - 3.2, fwY + (fwR + 2.2) / 2, fwZ + sz, 0, 0, -0.3);
    B.add(new THREE.BoxGeometry(0.35, fwR + 3, 0.35), '#e9e6e0', fwX + 3.2, fwY + (fwR + 2.2) / 2, fwZ + sz, 0, 0, 0.3);
  }
  B.add(new THREE.BoxGeometry(9, 0.4, 5), '#b9ab98', fwX, fwY + 0.1, fwZ);
  // Beach huts along the promenade
  const hutCols = ['#e65c4f', '#f2b134', '#4fa3c7', '#7cc47f', '#f08fb0', '#ffffff', '#9a7fd1'];
  for (let k = 0; k < 16; k++) {
    const hx = -70 + k * 4.2; if (hx > -8 && hx < 24) continue;
    const hz = -(coastAt(hx) - 7), hy = heightAt(hx, hz);
    B.add(new THREE.BoxGeometry(2.6, 2.4, 2.4), hutCols[k % hutCols.length], hx, hy + 1.1, hz);
    B.add(prismGeometry(), '#f7f2ea', hx, hy + 2.3, hz, 0, 0, 0, 2.9, 0.9, 2.7);
  }

  // ---------------- the viewing deck (where the player stands)
  const wood = ['#b98a5e', '#a77a51', '#c39467', '#ad8058'];
  for (let k = 0; k < 18; k++) B.add(new THREE.BoxGeometry(4.6, 0.07, 0.175), wood[k % 4], 0, -0.035, -1.6 + k * 0.19);
  for (const bx of [-2.0, 0, 2.0]) B.add(new THREE.BoxGeometry(0.16, 0.24, 3.5), '#6e5038', bx, -0.19, 0);
  for (const [px, pz] of [[-2.1, -1.55], [2.1, -1.55], [-2.1, 1.5], [2.1, 1.5]]) B.add(new THREE.BoxGeometry(0.2, 3.2, 0.2), '#6e5038', px, -1.7, pz);
  // railing (front + sides)
  for (let k = 0; k <= 8; k++) B.add(new THREE.BoxGeometry(0.07, 1.0, 0.07), '#f2ede4', -2.15 + k * 0.5375, 0.5, -1.62);
  for (const sx of [-2.18, 2.18]) for (let k = 0; k <= 5; k++) B.add(new THREE.BoxGeometry(0.07, 1.0, 0.07), '#f2ede4', sx, 0.5, -1.62 + k * 0.6);
  B.add(new THREE.BoxGeometry(4.45, 0.07, 0.12), '#f2ede4', 0, 1.02, -1.62);
  B.add(new THREE.BoxGeometry(4.45, 0.04, 0.05), '#f2ede4', 0, 0.55, -1.62);
  for (const sx of [-2.18, 2.18]) { B.add(new THREE.BoxGeometry(0.12, 0.07, 3.1), '#f2ede4', sx, 1.02, -0.07); B.add(new THREE.BoxGeometry(0.05, 0.04, 3.1), '#f2ede4', sx, 0.55, -0.07); }
  // little table (holds the stack of planes)
  B.add(new THREE.BoxGeometry(0.75, 0.05, 0.5), '#8a6446', 1.35, 0.8, -0.75);
  for (const [lx, lz] of [[1.02, -0.95], [1.68, -0.95], [1.02, -0.55], [1.68, -0.55]]) B.add(new THREE.BoxGeometry(0.05, 0.8, 0.05), '#6e5038', lx, 0.4, lz);
  // bench at the back
  B.add(new THREE.BoxGeometry(1.6, 0.06, 0.42), '#a77a51', -0.6, 0.45, 1.35);
  B.add(new THREE.BoxGeometry(1.6, 0.4, 0.05), '#a77a51', -0.6, 0.75, 1.55, -0.15);
  for (const lx of [-1.3, 0.1]) B.add(new THREE.BoxGeometry(0.06, 0.45, 0.4), '#33363d', lx, 0.22, 1.35);
  // lamp post
  B.add(new THREE.CylinderGeometry(0.05, 0.07, 2.6, 8), '#2f3c48', -2.0, 1.3, 1.3);
  B.add(new THREE.CylinderGeometry(0.16, 0.1, 0.28, 8), '#2f3c48', -2.0, 2.68, 1.3);
  // easel for the chalkboard
  B.add(new THREE.BoxGeometry(0.05, 1.7, 0.05), '#6e5038', -1.68, 0.83, -1.05, 0.08, 0, 0.06);
  B.add(new THREE.BoxGeometry(0.05, 1.7, 0.05), '#6e5038', -0.82, 0.83, -1.25, 0.08, 0, -0.06);
  B.add(new THREE.BoxGeometry(0.98, 0.05, 0.08), '#6e5038', -1.26, 0.57, -1.12, 0, 0.42, 0);
  // planters
  for (const [px, pz, c] of [[1.95, 1.3, '#c96f4a'], [-1.95, -0.4, '#c96f4a']]) {
    B.add(new THREE.CylinderGeometry(0.24, 0.18, 0.4, 8), c, px, 0.2, pz);
    B.add(new THREE.IcosahedronGeometry(0.32, 0), '#5f9a3e', px, 0.62, pz);
    B.add(new THREE.IcosahedronGeometry(0.1, 0), '#f2a7c3', px + 0.15, 0.82, pz + 0.12);
    B.add(new THREE.IcosahedronGeometry(0.09, 0), '#f7e07a', px - 0.18, 0.78, pz - 0.05);
  }
  // windsock pole
  B.add(new THREE.CylinderGeometry(0.03, 0.04, 2.5, 6), '#d9d5cc', 2.08, 1.25, 0.35);
  const statics = B.build(lambert);
  statics.castShadow = true; statics.receiveShadow = true;
  scene.add(statics);

  // lamp glow
  const glowTex = canvasTex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.3, 'rgba(255,200,120,0.5)'); gr.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  lampGlow.position.set(-2.0, 2.52, 1.3); lampGlow.scale.setScalar(0.7);
  scene.add(lampGlow);

  // ---------------- animated landmarks
  // Lighthouse lamp + sweeping beam
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.4, 10), new THREE.MeshBasicMaterial({ color: '#fff1c4', fog: false }));
  lamp.position.set(lhX, lhY + 17.6, lhZ); scene.add(lamp);
  const beamGeo = new THREE.ConeGeometry(5, 70, 16, 1, true); beamGeo.translate(0, -35, 0); beamGeo.rotateZ(Math.PI / 2);
  const beamMat = new THREE.ShaderMaterial({
    uniforms: {}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying float vL; void main(){ vL = clamp(position.x/70.0,0.0,1.0); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'varying float vL; void main(){ gl_FragColor = vec4(vec3(1.0,0.9,0.65)*(1.0-vL)*0.16, 1.0); }',
  });
  const beam = new THREE.Group(); beam.position.copy(lamp.position);
  beam.add(new THREE.Mesh(beamGeo, beamMat));
  const beam2 = new THREE.Mesh(beamGeo, beamMat); beam2.rotation.y = Math.PI; beam.add(beam2);
  scene.add(beam);
  const lampFlare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  lampFlare.position.copy(lamp.position); lampFlare.scale.setScalar(10); scene.add(lampFlare);
  updaters.push((t) => {
    beam.rotation.y = t * 0.8;
    const toCam = Math.cos(t * 0.8 - Math.atan2(-lhZ, -lhX) + Math.PI);
    lampFlare.material.opacity = 0.35 + 0.65 * Math.pow(Math.max(0, toCam), 8);
  });

  // Windmill sails
  const sails = new THREE.Group();
  const sailB = new Batch();
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    sailB.add(new THREE.BoxGeometry(0.25, 7.5, 0.12), '#6e5038', Math.sin(a) * 3.75, Math.cos(a) * 3.75, 0, 0, 0, -a);
    sailB.add(new THREE.BoxGeometry(1.5, 6.2, 0.05), '#f3ede1', Math.sin(a) * 4.1 + Math.cos(a) * 0.8, Math.cos(a) * 4.1 - Math.sin(a) * 0.8, 0.05, 0, 0, -a);
  }
  sails.add(sailB.build(lambert));
  sails.position.set(wmX + 1.7, wmY + 11.2, wmZ - 2.4); sails.rotation.y = 0.6;
  scene.add(sails);
  updaters.push((t) => { sails.children[0].rotation.z = -t * 0.9; });

  // Ferris wheel
  const wheel = new THREE.Group(); wheel.position.set(fwX, fwH, fwZ);
  const wb = new Batch();
  wb.add(new THREE.TorusGeometry(fwR, 0.2, 6, 48), '#f7f4ee', 0, 0, 1.1);
  wb.add(new THREE.TorusGeometry(fwR, 0.2, 6, 48), '#f7f4ee', 0, 0, -1.1);
  wb.add(new THREE.TorusGeometry(fwR * 0.55, 0.12, 6, 32), '#f2b134', 0, 0, 1.1);
  wb.add(new THREE.TorusGeometry(fwR * 0.55, 0.12, 6, 32), '#f2b134', 0, 0, -1.1);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    for (const sz of [-1.1, 1.1]) wb.add(new THREE.BoxGeometry(0.1, fwR, 0.1), '#f7f4ee', Math.sin(a) * fwR / 2, Math.cos(a) * fwR / 2, sz, 0, 0, -a);
  }
  wb.add(new THREE.CylinderGeometry(0.5, 0.5, 3.6, 10), '#d64b3f', 0, 0, 0, Math.PI / 2);
  wheel.add(wb.build(lambert)); scene.add(wheel);
  const cabGeo = new THREE.CylinderGeometry(0.75, 0.6, 1.2, 8); cabGeo.translate(0, -1.0, 0);
  const cabins = new THREE.InstancedMesh(cabGeo, new THREE.MeshLambertMaterial({ flatShading: true }), 16);
  for (let k = 0; k < 16; k++) cabins.setColorAt(k, _c.set(hutCols[k % hutCols.length]));
  scene.add(cabins);
  // bulb lights around the rim (twinkle)
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffe7a8' }), 32);
  wheel.add(bulbs);
  for (let k = 0; k < 32; k++) {
    const a = (k / 32) * Math.PI * 2;
    M.compose(P.set(Math.sin(a) * fwR, Math.cos(a) * fwR, k % 2 ? 1.35 : -1.35), Q.identity(), S.set(1, 1, 1)); bulbs.setMatrixAt(k, M);
  }
  updaters.push((t) => {
    const r = t * 0.12;
    wheel.rotation.z = r;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 + r;
      M.compose(P.set(fwX - Math.sin(a) * fwR, fwH + Math.cos(a) * fwR, fwZ), Q.setFromEuler(E.set(0, 0, Math.sin(t * 1.3 + k) * 0.05)), S.set(1, 1, 1));
      cabins.setMatrixAt(k, M);
    }
    cabins.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < 32; k++) bulbs.setColorAt(k, _c.set(((k + Math.floor(t * 4)) % 4) === 0 ? '#ffffff' : '#ffc76b'));
    bulbs.instanceColor.needsUpdate = true;
  });

  // Sailing boats
  const boatB = new Batch();
  const hull = new THREE.BoxGeometry(2.2, 1.0, 6, 1, 1, 2);
  { const p = hull.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getZ(i) < -2.9) p.setX(i, 0); if (p.getY(i) < 0) p.setX(i, p.getX(i) * 0.6); } hull.computeVertexNormals(); }
  boatB.add(hull, '#f7f4ee', 0, 0.4, 0);
  boatB.add(new THREE.BoxGeometry(2.25, 0.25, 6.0), '#2f5d8a', 0, 0.85, 0.02);
  boatB.add(new THREE.CylinderGeometry(0.07, 0.07, 7, 5), '#6e5038', 0, 4.2, -0.3);
  const sail = new THREE.BufferGeometry();
  sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.2, 0.1, 0, 7.4, 0, 0, 1.2, 3.2, 0, 1.2, 0.1, 0, 1.2, 3.2, 0, 7.4, 0], 3));
  sail.computeVertexNormals();
  boatB.add(sail, '#fbf7ef', 0, 0, -0.2);
  const jib = new THREE.BufferGeometry();
  jib.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.3, -0.5, 0, 6.8, -0.35, 0, 1.3, -2.9, 0, 1.3, -0.5, 0, 1.3, -2.9, 0, 6.8, -0.35], 3));
  jib.computeVertexNormals();
  boatB.add(jib, '#e65c4f', 0, 0, 0);
  const boatMesh = boatB.build(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  const boats = [];
  for (let k = 0; k < 6; k++) {
    const b = boatMesh.clone();
    const st = { m: b, r: 230 + k * 55 + rnd() * 30, a: -0.7 + rnd() * 1.4, sp: (0.006 + rnd() * 0.004) * (k % 2 ? 1 : -1), ph: rnd() * 6, s: 1 + rnd() * 0.5 };
    b.scale.setScalar(st.s);
    boats.push(st); scene.add(b);
  }
  updaters.push((t) => {
    for (const b of boats) {
      const a = b.a + t * b.sp;
      const x = Math.sin(a) * b.r, z = -Math.cos(a) * b.r - 60;
      b.m.position.set(x, WATER_Y + Math.sin(t * 1.1 + b.ph) * 0.25, z);
      b.m.rotation.set(Math.sin(t * 0.9 + b.ph) * 0.05, a + (b.sp > 0 ? -Math.PI / 2 : Math.PI / 2), Math.sin(t * 1.3 + b.ph) * 0.07 + 0.12 * Math.sign(b.sp));
    }
  });

  // Hot-air balloons
  const balloonGeo = (() => {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const v = i / 14; const y = -1 + v * 2.2;
      const r = v < 0.15 ? 0.35 + v * 1.6 : Math.sin(Math.min(1, (v - 0.05) / 0.95) * Math.PI * 0.92) * 1.25 + 0.05;
      pts.push(new THREE.Vector2(Math.max(0.01, r), y));
    }
    const g = new THREE.LatheGeometry(pts, 12).toNonIndexed();
    return g;
  })();
  const makeBalloon = (c1, c2) => {
    const g = balloonGeo.clone();
    const p = g.attributes.position; const col = new Float32Array(p.count * 3);
    const a = new THREE.Color(c1), b = new THREE.Color(c2);
    for (let i = 0; i < p.count; i += 3) {
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const seg = Math.floor(((Math.atan2(cz, cx) + Math.PI) / (Math.PI * 2)) * 12 + 0.5) % 2;
      const cc = seg ? a : b;
      for (let k = 0; k < 3; k++) { col[(i + k) * 3] = cc.r; col[(i + k) * 3 + 1] = cc.g; col[(i + k) * 3 + 2] = cc.b; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const bb = new Batch(); bb.addRaw(g);
    bb.add(new THREE.BoxGeometry(0.5, 0.4, 0.5), '#8a6446', 0, -1.75, 0);
    for (const [rx, rz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) bb.add(new THREE.CylinderGeometry(0.015, 0.015, 0.75, 3), '#5b4a3a', rx, -1.25, rz);
    const m = bb.build(lambert); m.scale.setScalar(5); return m;
  };
  const balloons = [
    { m: makeBalloon('#e65c4f', '#f7d14c'), x: -90, y: 45, z: -260, ph: 0 },
    { m: makeBalloon('#4fa3c7', '#f7f4ee'), x: 120, y: 62, z: -330, ph: 2 },
    { m: makeBalloon('#7cc47f', '#9a7fd1'), x: 20, y: 80, z: -480, ph: 4 },
  ];
  balloons.forEach((b) => scene.add(b.m));
  updaters.push((t) => {
    for (const b of balloons) { b.m.position.set(b.x + Math.sin(t * 0.03 + b.ph) * 30, b.y + Math.sin(t * 0.2 + b.ph) * 2, b.z); b.m.rotation.y = t * 0.05 + b.ph; }
  });

  // Clouds
  const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: new THREE.Color('#fff0e6'), emissiveIntensity: 0.5, flatShading: false });
  const clouds = [];
  for (let k = 0; k < 5; k++) {
    const parts = [];
    const n = 6 + Math.floor(rnd() * 5);
    for (let i = 0; i < n; i++) {
      const g = new THREE.IcosahedronGeometry(1, 1);
      const r = 0.6 + rnd() * 0.8;
      g.scale(r * 1.3, r, r);
      g.translate((i / n - 0.5) * 4.5 + (rnd() - 0.5), rnd() * 0.6 + (1 - Math.abs(i / n - 0.5) * 2) * 0.6, (rnd() - 0.5) * 1.6);
      parts.push(g);
    }
    const g = mergeGeometries(parts);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.1) p.setY(i, -0.1 - (p.getY(i) + 0.1) * 0.15);
    g.computeVertexNormals();
    const im = new THREE.InstancedMesh(g, cloudMat, 6);
    for (let i = 0; i < 6; i++) clouds.push({ im, i, x: (rnd() - 0.5) * 1400, y: 55 + rnd() * 90, z: -150 - rnd() * 900, s: 10 + rnd() * 14, ry: rnd() * 6 });
    scene.add(im);
  }
  const wind = new THREE.Vector3();
  updaters.push((t, dt) => {
    for (const c of clouds) {
      c.x += (wind.x * 0.4 + 1.2) * dt; c.z += wind.z * 0.4 * dt;
      if (c.x > 760) c.x = -760; if (c.x < -760) c.x = 760;
      M.compose(P.set(c.x, c.y, c.z), Q.setFromEuler(E.set(0, c.ry, 0)), S.set(c.s, c.s * 0.75, c.s)); c.im.setMatrixAt(c.i, M);
    }
    for (const im of new Set(clouds.map((c) => c.im))) im.instanceMatrix.needsUpdate = true;
  });

  // Seagulls (wing flap in the vertex shader)
  const gullGeo = (() => {
    const v = [ // body + two wings, nose along -z
      0, 0, -0.35, -0.06, 0, 0.3, 0.06, 0, 0.3,
      0, 0, -0.1, -1.0, 0.08, 0.15, 0, 0, 0.18,
      0, 0, -0.1, 0, 0, 0.18, 1.0, 0.08, 0.15,
    ];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  })();
  const gullMat = new THREE.MeshLambertMaterial({ color: '#fbfbf8', side: THREE.DoubleSide, emissive: '#555', emissiveIntensity: 0.4 });
  gullMat.onBeforeCompile = (sh) => {
    sh.uniforms.time = uniforms.time;
    sh.vertexShader = 'uniform float time;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = float(gl_InstanceID)*1.7;
      transformed.y += sin(time*7.0 + ph) * abs(position.x) * 0.55;`);
  };
  const NG = 26;
  const gulls = new THREE.InstancedMesh(gullGeo, gullMat, NG);
  gulls.frustumCulled = false;
  const gullData = Array.from({ length: NG }, (_, k) => ({ cx: (rnd() - 0.5) * 160, cz: -60 - rnd() * 140, y: -12 + rnd() * 30, r: 18 + rnd() * 40, sp: (0.12 + rnd() * 0.12) * (k % 3 ? 1 : -1), ph: rnd() * 6.28, s: 0.9 + rnd() * 0.4 }));
  scene.add(gulls);
  updaters.push((t) => {
    for (let k = 0; k < NG; k++) {
      const g = gullData[k]; const a = g.ph + t * g.sp;
      P.set(g.cx + Math.cos(a) * g.r, g.y + Math.sin(t * 0.5 + g.ph) * 2, g.cz + Math.sin(a) * g.r);
      const heading = Math.atan2(-Math.sin(a) * Math.sign(g.sp), Math.cos(a) * Math.sign(g.sp));
      Q.setFromEuler(E.set(0, -heading + Math.PI / 2, -0.35 * Math.sign(g.sp)));
      M.compose(P, Q, S.set(g.s, g.s, g.s)); gulls.setMatrixAt(k, M);
    }
    gulls.instanceMatrix.needsUpdate = true;
  });

  // Windsock
  const sockGeo = new THREE.CylinderGeometry(0.06, 0.16, 0.75, 10, 4, true);
  sockGeo.rotateX(Math.PI / 2); sockGeo.translate(0, 0, 0.38);
  { const p = sockGeo.attributes.position; const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const band = Math.floor((p.getZ(i) / 0.75) * 4 + 0.001); _c.set(band % 2 ? '#f7f4ee' : '#e65c4f'); col.set([_c.r, _c.g, _c.b], i * 3); }
    sockGeo.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const sock = new THREE.Mesh(sockGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  sock.position.set(2.08, 2.45, 0.35); sock.castShadow = true; scene.add(sock);
  const sockBase = sockGeo.attributes.position.array.slice();
  updaters.push((t) => {
    const ws = Math.hypot(wind.x, wind.z);
    const yaw = Math.atan2(wind.x, wind.z);
    sock.rotation.set(0, 0, 0);
    sock.rotation.y = ws > 0.05 ? yaw : 0;
    sock.rotation.x = lerp(1.25, 0.05, clamp(ws / 6, 0, 1)); // droops when calm
    const p = sockGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = sockBase[i * 3 + 2];
      p.setX(i, sockBase[i * 3] + Math.sin(t * 9 + z * 8) * 0.04 * z * (0.3 + ws * 0.15));
      p.setY(i, sockBase[i * 3 + 1] + Math.cos(t * 7 + z * 6) * 0.03 * z);
    }
    p.needsUpdate = true;
  });

  // Distant wind streaks so the wind is visible in the air
  const streakCount = 60;
  const streakGeo = new THREE.PlaneGeometry(1, 0.025);
  const streaks = new THREE.InstancedMesh(streakGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }), streakCount);
  streaks.frustumCulled = false;
  const streakData = Array.from({ length: streakCount }, () => ({ x: (rnd() - 0.5) * 60, y: -2 + rnd() * 10, z: -4 - rnd() * 50, l: 1 + rnd() * 2.5, ph: rnd() }));
  scene.add(streaks);
  updaters.push((t, dt) => {
    const ws = Math.hypot(wind.x, wind.z);
    const yaw = Math.atan2(wind.z, wind.x);
    for (let k = 0; k < streakCount; k++) {
      const s = streakData[k];
      s.x += wind.x * dt * 1.4; s.z += wind.z * dt * 1.4;
      if (s.x > 30) s.x -= 60; if (s.x < -30) s.x += 60; if (s.z > -4) s.z -= 50; if (s.z < -54) s.z += 50;
      const life = (Math.sin(t * 0.7 + s.ph * 6.28) * 0.5 + 0.5) * clamp(ws / 3, 0, 1);
      M.compose(P.set(s.x, s.y + Math.sin(t + s.ph * 9) * 0.3, s.z), Q.setFromEuler(E.set(0, -yaw, 0)), S.set(s.l * life + 0.0001, 1, 1));
      streaks.setMatrixAt(k, M);
    }
    streaks.instanceMatrix.needsUpdate = true;
  });

  // Beach landing target (bullseye painted on the sand)
  const tgtX = -34, tgtZ = -(coastAt(-34) - 3.5), tgtY = heightAt(tgtX, tgtZ);
  const tgtTex = canvasTex(256, 256, (g, w) => {
    const rings = ['#e65c4f', '#f7f4ee', '#e65c4f', '#f7f4ee', '#f2b134'];
    rings.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(w / 2, w / 2, (w / 2) * (1 - i * 0.2), 0, Math.PI * 2); g.fill(); });
  });
  const target = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.MeshLambertMaterial({ map: tgtTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 }));
  target.rotation.x = -Math.PI / 2; target.position.set(tgtX, tgtY + 0.25, tgtZ);
  scene.add(target);
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 5), new THREE.MeshLambertMaterial({ color: '#f7f4ee' }));
  flagPole.position.set(tgtX + 6.5, tgtY + 3, tgtZ); scene.add(flagPole);
  const flagGeo = new THREE.PlaneGeometry(2.4, 1.4, 8, 2); flagGeo.translate(1.2, 0, 0);
  const flagBase = flagGeo.attributes.position.array.slice();
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshLambertMaterial({ color: '#f2b134', side: THREE.DoubleSide }));
  flag.position.set(tgtX + 6.5, tgtY + 5.3, tgtZ); scene.add(flag);
  updaters.push((t) => {
    const p = flagGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = flagBase[i * 3]; p.setZ(i, Math.sin(t * 6 - x * 2.5) * 0.18 * x); }
    p.needsUpdate = true; flagGeo.computeVertexNormals();
    flag.rotation.y = -Math.atan2(wind.z, wind.x);
  });

  return {
    sun, wind, colliders, uniforms, heightAt,
    landingTarget: { x: tgtX, y: tgtY, z: tgtZ, r: 6 },
    tablePos: new THREE.Vector3(1.35, 0.83, -0.75),
    boardPos: new THREE.Vector3(-1.26, 1.22, -1.12), boardRotY: 0.42,
    update(t, dt) { uniforms.time.value = t; for (const u of updaters) u(t, dt); },
  };
}
