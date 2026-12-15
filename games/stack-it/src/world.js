// The scene: a small floating island above a sea of clouds, with the stone plinth you build on.
import * as THREE from 'three';
import { fbm, mulberry32, clamp } from './noise.js';

export const PED = { x: 0, z: -0.5, top: 0.85, half: 0.3 };
export const DISPENSER = new THREE.Vector3(0.42, 1.08, -0.3);
export const ISLAND_R = 6;

const SUN_DIR = new THREE.Vector3(0.5, 0.75, 0.35).normalize();

function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: SUN_DIR } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vDir; uniform vec3 sunDir;
      void main(){
        float h = vDir.y;
        vec3 top = vec3(0.25,0.52,0.9); vec3 hor = vec3(0.78,0.9,0.98); vec3 below = vec3(0.92,0.95,0.98);
        vec3 c = mix(hor, top, smoothstep(0.0, 0.55, h));
        c = mix(c, below, smoothstep(0.0, -0.25, h));
        float s = max(dot(vDir, sunDir), 0.0);
        c += vec3(1.0,0.95,0.8) * pow(s, 12.0) * 0.35 + vec3(1.0,1.0,0.9) * pow(s, 600.0) * 2.0;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), mat);
}

function cloudPuffs(scene, rnd, n, yMin, yMax, rMin, rMax, size) {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true, emissive: '#b8cce0', emissiveIntensity: 0.55 }), n);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const data = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, r = rMin + rnd() * (rMax - rMin);
    const s = size * (0.6 + rnd() * 0.8);
    data.push({ x: Math.cos(a) * r, y: yMin + rnd() * (yMax - yMin), z: Math.sin(a) * r, s, sy: s * (0.45 + rnd() * 0.25) });
  }
  const write = (dx) => {
    data.forEach((d, i) => {
      let x = d.x + dx; if (x > 400) x -= 800; if (x < -400) x += 800;
      M.compose(P.set(x, d.y, d.z), Q, S.set(d.s, d.sy, d.s)); mesh.setMatrixAt(i, M);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  write(0);
  scene.add(mesh);
  return write;
}

// A floating island: grassy top, rocky underside that tapers to a point.
function makeIsland(r, rnd, { trees = 4, flowers = 30 } = {}) {
  const g = new THREE.Group();
  const topGeo = new THREE.CylinderGeometry(r, r * 0.96, 0.5, 28, 1);
  topGeo.translate(0, -0.25, 0);
  const grass = new THREE.Mesh(topGeo, new THREE.MeshLambertMaterial({ color: '#7cc45a' }));
  grass.receiveShadow = true; g.add(grass);
  const rockGeo = new THREE.ConeGeometry(r * 0.98, r * 1.5, 14, 4);
  rockGeo.rotateX(Math.PI); rockGeo.translate(0, -0.5 - r * 0.75, 0);
  const p = rockGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < -0.6) { const n = fbm(x * 0.6 + r, z * 0.6 + y * 0.3, 2) * 0.35 * r; const d = Math.hypot(x, z) || 1; p.setX(i, x + (x / d) * n); p.setZ(i, z + (z / d) * n); }
  }
  rockGeo.computeVertexNormals();
  const cols = new Float32Array(p.count * 3); const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.set(p.getY(i) > -0.9 ? '#8a6446' : '#a89c90').offsetHSL(0, 0, (rnd() - 0.5) * 0.08); cols.set([c.r, c.g, c.b], i * 3); }
  rockGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.add(new THREE.Mesh(rockGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#7a5232', flatShading: true });
  const leafCols = ['#4f9a48', '#5fae4f', '#3f8a44'];
  for (let k = 0; k < trees; k++) {
    const a = rnd() * Math.PI * 2, d = r * (0.45 + rnd() * 0.45);
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.2, 6), trunkMat); trunk.position.y = 0.6; t.add(trunk);
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), new THREE.MeshLambertMaterial({ color: leafCols[k % 3], flatShading: true })); leaf.position.y = 1.5; t.add(leaf);
    const leaf2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), leaf.material); leaf2.position.set(0.3, 1.9, 0.1); t.add(leaf2);
    t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); t.scale.setScalar(0.8 + rnd() * 0.6);
    t.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.add(t);
  }
  if (flowers) {
    const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.03, 0), new THREE.MeshLambertMaterial(), flowers);
    const M = new THREE.Matrix4(); const fc = ['#ffffff', '#f2b134', '#f08fb0', '#e65c4f', '#9b7ad8'];
    for (let i = 0; i < flowers; i++) {
      const a = rnd() * Math.PI * 2, d = 1.0 + rnd() * (r - 1.3);
      M.makeTranslation(Math.cos(a) * d, 0.03, Math.sin(a) * d); fl.setMatrixAt(i, M); fl.setColorAt(i, new THREE.Color(fc[i % fc.length]));
    }
    g.add(fl);
  }
  return g;
}

function makeBalloon(color) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 10), new THREE.MeshLambertMaterial({ color, flatShading: true })); b.scale.y = 1.2; b.position.y = 3.2; g.add(b);
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.12, 4, 20), new THREE.MeshLambertMaterial({ color: '#ffffff' })); band.rotation.x = Math.PI / 2; band.position.y = 3.2; g.add(band);
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.8), new THREE.MeshLambertMaterial({ color: '#8a6446' })); g.add(basket);
  return g;
}

export function createWorld(scene) {
  scene.background = new THREE.Color('#bfe6ff');
  scene.fog = new THREE.Fog('#d6eefc', 60, 420);
  scene.add(makeSky());
  const hemi = new THREE.HemisphereLight('#e8f4ff', '#7a8a6a', 1.3); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff4e0', 2.0);
  sun.position.copy(SUN_DIR).multiplyScalar(20); sun.target.position.set(0, 0.8, -0.5);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 50 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.01;
  scene.add(sun, sun.target);

  const rnd = mulberry32(11);
  const cloudFar = cloudPuffs(scene, rnd, 160, -40, -26, 30, 380, 26);
  const cloudNear = cloudPuffs(scene, rnd, 40, -22, -6, 50, 200, 9);

  // your island
  const island = makeIsland(6, rnd, { trees: 0, flowers: 60 });
  scene.add(island);
  // trees behind and to the sides (not in your way)
  for (const [x, z, s] of [[-3.6, 1.6, 1.1], [3.8, 2.4, 1.3], [-4.2, -2.8, 1.0], [4.4, -1.8, 0.9], [0.6, 4.4, 1.2]]) {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.4, 6), new THREE.MeshLambertMaterial({ color: '#7a5232', flatShading: true })); trunk.position.y = 0.7;
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), new THREE.MeshLambertMaterial({ color: '#5fae4f', flatShading: true })); leaf.position.y = 1.8;
    t.add(trunk, leaf); t.position.set(x, 0, z); t.scale.setScalar(s);
    t.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(t);
  }
  // little picket fence around the edge
  const postGeo = new THREE.BoxGeometry(0.06, 0.45, 0.04); postGeo.translate(0, 0.22, 0);
  const fence = new THREE.InstancedMesh(postGeo, new THREE.MeshLambertMaterial({ color: '#fbf3e4' }), 120);
  const M = new THREE.Matrix4();
  for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2; M.makeRotationY(-a).setPosition(Math.cos(a) * 5.6, 0, Math.sin(a) * 5.6); fence.setMatrixAt(i, M); }
  scene.add(fence);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.02, 4, 96), new THREE.MeshLambertMaterial({ color: '#fbf3e4' })); rail.rotation.x = Math.PI / 2; rail.position.y = 0.32; scene.add(rail);

  // other islands
  const others = [];
  for (const [x, y, z, r, tr] of [[-38, -6, -46, 5, 3], [44, 4, -70, 7, 4], [-70, 10, 10, 6, 3], [26, -10, 30, 4, 2], [8, 14, -120, 9, 5], [80, -4, 18, 5, 3]]) {
    const isl = makeIsland(r, rnd, { trees: tr, flowers: 20 });
    isl.position.set(x, y, z);
    // waterfall
    const wf = new THREE.Mesh(new THREE.PlaneGeometry(1.2, r * 2.4), new THREE.MeshBasicMaterial({ color: '#cfefff', transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
    wf.position.set(r * 0.9, -r * 1.2, 0); wf.rotation.y = Math.PI / 2; isl.add(wf);
    scene.add(isl); others.push({ g: isl, y, ph: rnd() * 6 });
  }
  const balloons = [];
  for (const [x, y, z, c] of [[-20, 6, -30, '#e65c4f'], [30, 12, -45, '#f2b134'], [-45, 2, 25, '#4fa3c7']]) {
    const b = makeBalloon(c); b.position.set(x, y, z); scene.add(b); balloons.push({ b, y, ph: rnd() * 6 });
  }

  // the plinth (the top slab is a moving physics body, so main.js owns it)
  const stone = new THREE.MeshLambertMaterial({ color: '#c9c0b4', flatShading: true });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, PED.top - 0.12, 10), stone);
  col.position.set(PED.x, (PED.top - 0.12) / 2, PED.z); col.castShadow = true; col.receiveShadow = true; scene.add(col);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.1, 10), stone); foot.position.set(PED.x, 0.05, PED.z); scene.add(foot);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.06, 10), stone); neck.position.set(PED.x, PED.top - 0.12, PED.z); scene.add(neck);

  // height ruler beside the plinth: a mark every 10 cm
  const ruler = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.6), new THREE.MeshLambertMaterial({ color: '#fbf3e4' }));
  pole.position.y = 1.3; ruler.add(pole);
  for (let k = 1; k <= 18; k++) {
    const big = k % 5 === 0;
    const mark = new THREE.Mesh(new THREE.BoxGeometry(big ? 0.07 : 0.04, 0.006, 0.006), new THREE.MeshBasicMaterial({ color: big ? '#e65c4f' : '#5a5a6a' }));
    mark.position.set(0.02, PED.top + k * 0.1, 0); ruler.add(mark);
    if (big) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 64;
      const x = c.getContext('2d'); x.font = '800 40px "Trebuchet MS", sans-serif'; x.fillStyle = '#3a3a4a'; x.textAlign = 'center'; x.fillText(`${k * 10}`, 64, 46);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const lbl = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex })); lbl.scale.set(0.1, 0.05, 1); lbl.position.set(0.1, PED.top + k * 0.1, 0); ruler.add(lbl);
    }
  }
  ruler.position.set(PED.x - 0.38, 0, PED.z - 0.34);
  scene.add(ruler);

  // dispenser: a glowing ring where the next block floats
  const disp = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 40), new THREE.MeshBasicMaterial({ color: '#7fe0ff' }));
  ring.rotation.x = Math.PI / 2; disp.add(ring);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.13, 32), new THREE.MeshBasicMaterial({ color: '#bff0ff', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; disp.add(glow);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, DISPENSER.y - 0.12), new THREE.MeshLambertMaterial({ color: '#fbf3e4' })); stand.position.y = -(DISPENSER.y - 0.12) / 2 - 0.12; disp.add(stand);
  disp.position.copy(DISPENSER).add(new THREE.Vector3(0, -0.12, 0));
  scene.add(disp);

  // windsock
  const sock = new THREE.Group();
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 2.2), new THREE.MeshLambertMaterial({ color: '#8a8a95' })); sp.position.y = 1.1; sock.add(sp);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.04, 0.5, 10, 1, true), new THREE.MeshLambertMaterial({ color: '#e65c4f', side: THREE.DoubleSide }));
  cone.rotation.z = Math.PI / 2; cone.position.x = 0.25;
  const sockPivot = new THREE.Group(); sockPivot.position.y = 2.15; sockPivot.add(cone); sock.add(sockPivot);
  sock.position.set(-1.2, 0, -1.6); scene.add(sock);

  let drift = 0;
  const update = (t, dt, wind) => {
    drift += dt * 1.2;
    cloudFar(drift); cloudNear(drift * 1.6);
    for (const o of others) o.g.position.y = o.y + Math.sin(t * 0.3 + o.ph) * 0.4;
    for (const b of balloons) { b.b.position.y = b.y + Math.sin(t * 0.2 + b.ph) * 1.5; b.b.position.x += dt * 0.4; }
    ring.material.color.setHSL(0.53, 0.8, 0.6 + Math.sin(t * 4) * 0.1);
    glow.material.opacity = 0.25 + Math.sin(t * 4) * 0.1;
    const ws = Math.hypot(wind.x, wind.z);
    const yaw = Math.atan2(-wind.z, wind.x);
    sockPivot.rotation.y += ((ws > 0.01 ? yaw : sockPivot.rotation.y) - sockPivot.rotation.y) * clamp(dt * 2, 0, 1);
    sockPivot.rotation.z = -clamp(1 - ws * 0.8, 0, 1) * 1.2 + Math.sin(t * 9) * 0.05 * ws;
  };
  return { update, disp, sun };
}
