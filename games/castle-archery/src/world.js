// The scene: castle wall you stand on, the field below, palisade and gate, hills, sky.
import * as THREE from 'three';
import { fbm, mulberry32, smoothstep, clamp } from './noise.js';

export const FIELD_Y = -7;
export const PALISADE_Z = -11.5;
export const GATE_HALF = 2.1;

export function heightAt(x, z) {
  if (z > -12) return FIELD_Y;
  const undul = fbm(x * 0.03 + 7, z * 0.03) * 0.9 * smoothstep(-15, -33, z);
  const sides = smoothstep(45, 115, Math.abs(x)) * 24 * (0.6 + 0.4 * fbm(x * 0.02, z * 0.02 + 3));
  const back = smoothstep(-120, -210, z) * 38 * (0.55 + 0.45 * fbm(x * 0.012 + 11, z * 0.01));
  return FIELD_Y + undul + sides + back;
}

export const pathX = (z) => Math.sin(z * 0.05) * 5 * smoothstep(-12, -33, z);

const SUN_DIR = new THREE.Vector3(-0.85, 0.32, 0.25).normalize();

function makeSky() {
  const geo = new THREE.SphereGeometry(1500, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: SUN_DIR } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vDir; uniform vec3 sunDir;
      void main(){
        float h = vDir.y;
        vec3 top = vec3(0.24,0.33,0.62); vec3 mid = vec3(0.86,0.62,0.66); vec3 hor = vec3(1.0,0.74,0.52); vec3 below = vec3(0.55,0.5,0.5);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, h));
        c = mix(c, top, smoothstep(0.15, 0.7, h));
        c = mix(c, below, smoothstep(0.0, -0.2, h));
        float s = max(dot(vDir, sunDir), 0.0);
        c += vec3(1.0,0.6,0.3) * pow(s, 8.0) * 0.45 + vec3(1.0,0.9,0.7) * pow(s, 400.0) * 2.5;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  return new THREE.Mesh(geo, mat);
}

// Brick texture drawn on a canvas.
function stoneTexture(base = [150, 140, 128]) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6e665d'; g.fillRect(0, 0, 256, 256);
  const rnd = mulberry32(7);
  const rows = 8, rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * 32;
    for (let x = -64 + off; x < 256; x += 64) {
      const v = (rnd() - 0.5) * 30;
      g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v * 0.8})`;
      g.fillRect(x + 3, r * rh + 3, 58, rh - 6);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 3, r * rh + 3, 58, 4);
      g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x + 3, r * rh + rh - 7, 58, 4);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

function plankTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const rnd = mulberry32(3);
  for (let i = 0; i < 8; i++) {
    const v = (rnd() - 0.5) * 24;
    g.fillStyle = `rgb(${128 + v},${88 + v},${56 + v})`; g.fillRect(i * 32, 0, 32, 256);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(i * 32, 0, 2, 256);
    g.strokeStyle = 'rgba(60,35,20,0.25)'; g.lineWidth = 1;
    for (let k = 0; k < 5; k++) { g.beginPath(); const x = i * 32 + 6 + rnd() * 20; g.moveTo(x, 0); g.bezierCurveTo(x + 4, 80, x - 4, 170, x + 2, 256); g.stroke(); }
  }
  g.fillStyle = '#4a3322'; g.fillRect(0, 40, 256, 18); g.fillRect(0, 196, 256, 18);
  g.fillStyle = '#9aa0a6';
  for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(i * 32 + 16, 49, 3, 0, 7); g.fill(); g.beginPath(); g.arc(i * 32 + 16, 205, 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Box with world-scaled UVs, so bricks keep their size on any box.
function stoneBox(w, h, d, mat, tile = 1.6) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (nx > 0.5) uv.setXY(i, z / tile, y / tile);
    else if (ny > 0.5) uv.setXY(i, x / tile, z / tile);
    else uv.setXY(i, x / tile, y / tile);
  }
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function stoneCylinder(r, h, mat, tile = 1.6) {
  const geo = new THREE.CylinderGeometry(r, r * 1.04, h, 20, 1, true);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (Math.PI * 2 * r) / tile, uv.getY(i) * h / tile);
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
  return m;
}

function makeFlag(color) {
  const geo = new THREE.PlaneGeometry(1.4, 0.8, 8, 2);
  geo.translate(0.7, 0, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
  m.userData.base = geo.attributes.position.array.slice();
  return m;
}

export function createWorld(scene, renderer) {
  scene.background = new THREE.Color('#f4b98d');
  scene.fog = new THREE.Fog('#f2b893', 140, 900);
  scene.add(makeSky());

  // lights
  const hemi = new THREE.HemisphereLight('#ffe2c4', '#55603f', 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffc993', 2.0);
  sun.position.copy(SUN_DIR).multiplyScalar(120);
  sun.target.position.set(0, FIELD_Y, -30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 10, far: 300 });
  sun.shadow.bias = -0.0008;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);

  // ground
  const gGeo = new THREE.PlaneGeometry(700, 600, 150, 130);
  gGeo.rotateX(-Math.PI / 2);
  gGeo.translate(0, 0, -200);
  const gp = gGeo.attributes.position;
  const cols = new Float32Array(gp.count * 3);
  const grass = new THREE.Color('#86b153'), grass2 = new THREE.Color('#5f9145'), dirt = new THREE.Color('#b8936a'), hill = new THREE.Color('#6f9a4c'), c = new THREE.Color();
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i);
    const y = heightAt(x, z);
    gp.setY(i, y);
    const n = fbm(x * 0.08, z * 0.08, 3);
    c.copy(grass).lerp(grass2, clamp(0.5 + n * 0.9, 0, 1));
    c.lerp(hill, smoothstep(FIELD_Y + 2, FIELD_Y + 20, y));
    const pd = Math.abs(x - pathX(z));
    const pathW = 2.3 + smoothstep(-23, -12, z) * 4;
    if (z < -11 && z > -200) c.lerp(dirt, (1 - smoothstep(pathW - 0.8, pathW + 0.8, pd)) * 0.85);
    if (z > -16 && z < -11.5) c.lerp(dirt, 0.45 * (1 - smoothstep(10, 28, Math.abs(x))));
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  gGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  gGeo.computeVertexNormals();
  const ground = new THREE.Mesh(gGeo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = true;
  scene.add(ground);

  const rnd = mulberry32(42);

  // trees (instanced trunks + two layers of foliage)
  const treeSpots = [];
  for (let k = 0; k < 900 && treeSpots.length < 320; k++) {
    const x = (rnd() - 0.5) * 340, z = 30 - rnd() * 330;
    if (z > -15 && z < 8) continue;
    const field = Math.abs(x) < 38 && z > -120 && z < -15;
    if (field && rnd() > 0.06) continue;
    if (Math.abs(x - pathX(z)) < 4) continue;
    treeSpots.push([x, z, 0.8 + rnd() * 0.9]);
  }
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 2, 6); trunkGeo.translate(0, 1, 0);
  const leafGeo = new THREE.ConeGeometry(1.5, 3.4, 7); leafGeo.translate(0, 3.3, 0);
  const leafGeo2 = new THREE.ConeGeometry(1.1, 2.6, 7); leafGeo2.translate(0, 4.6, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: '#6b4a34', flatShading: true }), treeSpots.length);
  const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshLambertMaterial({ flatShading: true }), treeSpots.length);
  const leaves2 = new THREE.InstancedMesh(leafGeo2, new THREE.MeshLambertMaterial({ flatShading: true }), treeSpots.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
  const leafCols = ['#3f7a3e', '#4d8a42', '#2f6a3c', '#5b9348', '#6f8f3a'];
  treeSpots.forEach(([x, z, s], i) => {
    Q.setFromEuler(new THREE.Euler(0, rnd() * 6, 0));
    M.compose(P.set(x, heightAt(x, z) - 0.1, z), Q, S.set(s, s * (0.9 + rnd() * 0.3), s));
    trunks.setMatrixAt(i, M); leaves.setMatrixAt(i, M); leaves2.setMatrixAt(i, M);
    const col = new THREE.Color(leafCols[i % leafCols.length]).offsetHSL(0, 0, (rnd() - 0.5) * 0.06);
    leaves.setColorAt(i, col); leaves2.setColorAt(i, col.clone().offsetHSL(0, 0, 0.05));
  });
  for (const m of [trunks, leaves, leaves2]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }

  // rocks
  const rockGeo = new THREE.DodecahedronGeometry(0.6, 0);
  const rocks = new THREE.InstancedMesh(rockGeo, new THREE.MeshLambertMaterial({ color: '#9b958c', flatShading: true }), 70);
  for (let i = 0; i < 70; i++) {
    const x = (rnd() - 0.5) * 120, z = -17 - rnd() * 140;
    if (Math.abs(x - pathX(z)) < 3) { i--; continue; }
    const s = 0.4 + rnd() * 1.4;
    Q.setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3));
    M.compose(P.set(x, heightAt(x, z), z), Q, S.set(s, s * 0.6, s)); rocks.setMatrixAt(i, M);
  }
  rocks.castShadow = true; rocks.receiveShadow = true; scene.add(rocks);

  // distant mountains
  const mtMat = new THREE.MeshLambertMaterial({ color: '#8c7fa6', flatShading: true });
  const snowMat = new THREE.MeshLambertMaterial({ color: '#f6ecf0', flatShading: true });
  for (let i = 0; i < 18; i++) {
    const a = -Math.PI / 2 + (i / 17 - 0.5) * 2.6;
    const d = 480 + rnd() * 150;
    const h = 90 + rnd() * 130, r = 90 + rnd() * 80;
    const mt = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6 + Math.floor(rnd() * 3)), mtMat);
    mt.position.set(Math.cos(a) * d, FIELD_Y + h / 2 - 5, Math.sin(a) * d);
    mt.rotation.y = rnd() * 3;
    const snow = new THREE.Mesh(new THREE.ConeGeometry(r * 0.28, h * 0.28, mt.geometry.parameters.radialSegments), snowMat);
    snow.position.y = h * 0.36; mt.add(snow);
    scene.add(mt);
  }

  // clouds
  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshLambertMaterial({ color: '#fff1ea', flatShading: true, emissive: '#5a3a3a', emissiveIntensity: 0.25 });
  for (let i = 0; i < 16; i++) {
    const cl = new THREE.Group();
    const n = 3 + Math.floor(rnd() * 4);
    for (let k = 0; k < n; k++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(8 + rnd() * 10, 1), cloudMat);
      b.position.set(k * 12 - n * 6, rnd() * 5, (rnd() - 0.5) * 10); b.scale.y = 0.55;
      cl.add(b);
    }
    cl.position.set((rnd() - 0.5) * 900, 90 + rnd() * 80, -100 - rnd() * 500);
    clouds.add(cl);
  }
  scene.add(clouds);

  // ---- castle wall you stand on
  const stoneMat = new THREE.MeshLambertMaterial({ map: stoneTexture() });
  const darkStone = new THREE.MeshLambertMaterial({ map: stoneTexture([128, 120, 112]) });
  const castle = new THREE.Group();
  const body = stoneBox(90, 8.2, 3.3, stoneMat); body.position.set(0, -4.1, 0.75); castle.add(body);
  const walk = new THREE.Mesh(new THREE.BoxGeometry(90, 0.06, 3.2), new THREE.MeshLambertMaterial({ map: stoneTexture([170, 160, 140]) }));
  walk.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? 2 : 56); });
  walk.position.set(0, -0.03, 0.6); walk.receiveShadow = true; castle.add(walk);
  const parapet = stoneBox(90, 0.9, 0.4, stoneMat); parapet.position.set(0, 0.45, -0.7); castle.add(parapet);
  const cap = stoneBox(90, 0.08, 0.5, darkStone); cap.position.set(0, 0.94, -0.7); castle.add(cap);
  for (let x = -44; x <= 44; x += 1.8) {
    if (Math.abs(x) < 1.3) continue;
    const m = stoneBox(0.95, 0.7, 0.42, stoneMat); m.position.set(x, 1.33, -0.7); castle.add(m);
  }
  const back = stoneBox(90, 0.6, 0.3, stoneMat); back.position.set(0, 0.3, 2.3); castle.add(back);
  // towers
  const roofMat = new THREE.MeshLambertMaterial({ color: '#b8453a', flatShading: true });
  const flags = [];
  for (const tx of [-8, 8, -26, 26]) {
    const t = new THREE.Group();
    const cyl = stoneCylinder(2.2, 12, darkStone); cyl.position.y = -2; t.add(cyl);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.2, 20), darkStone); top.position.y = 4; t.add(top);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const m = stoneBox(0.8, 0.8, 0.5, stoneMat); m.position.set(Math.cos(a) * 2.0, 4.5, Math.sin(a) * 2.0); m.rotation.y = -a + Math.PI / 2; t.add(m);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.7, 3.6, 10), roofMat); roof.position.y = 6.6; roof.castShadow = true; t.add(roof);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4), new THREE.MeshLambertMaterial({ color: '#555' })); pole.position.y = 9.4; t.add(pole);
    const flag = makeFlag(tx < 0 ? '#2f5d8a' : '#e0b43c'); flag.position.set(0, 10.1, 0); t.add(flag); flags.push(flag);
    t.position.set(tx, 0, 0.4);
    castle.add(t);
  }
  scene.add(castle);

  // torches either side of you
  const torches = [];
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.9, fog: false });
  const flameMat2 = new THREE.MeshBasicMaterial({ color: '#fff0a0', fog: false });
  for (const tx of [-2.3, 2.3]) {
    const g = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.45, 6), new THREE.MeshLambertMaterial({ color: '#5a3b26' }));
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.04, 0.08, 8), new THREE.MeshLambertMaterial({ color: '#3a3a3a' })); bowl.position.y = 0.24;
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 7), flameMat); f1.position.y = 0.38;
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 6), flameMat2); f2.position.y = 0.34;
    g.add(stick, bowl, f1, f2);
    g.position.set(tx, 1.88, -0.7);
    scene.add(g); torches.push([f1, f2]);
  }
  const torchLight = new THREE.PointLight('#ffb066', 3, 6, 1.5); torchLight.position.set(0, 2.3, -0.6); scene.add(torchLight);

  // palisade + gate
  const logGeo = new THREE.CylinderGeometry(0.2, 0.22, 3.2, 7); logGeo.translate(0, 1.6, 0);
  const tipGeo = new THREE.ConeGeometry(0.2, 0.5, 7); tipGeo.translate(0, 3.45, 0);
  const logXs = [];
  for (let x = -32; x <= 32; x += 0.42) if (Math.abs(x) > GATE_HALF + 0.15) logXs.push(x);
  const logMat = new THREE.MeshLambertMaterial({ color: '#8a6040', flatShading: true });
  const logs = new THREE.InstancedMesh(logGeo, logMat, logXs.length);
  const tips = new THREE.InstancedMesh(tipGeo, new THREE.MeshLambertMaterial({ color: '#c9a37a', flatShading: true }), logXs.length);
  logXs.forEach((x, i) => {
    const s = 0.9 + rnd() * 0.2;
    M.compose(P.set(x, FIELD_Y - 0.2, PALISADE_Z + (rnd() - 0.5) * 0.08), Q.setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.05, rnd() * 3, (rnd() - 0.5) * 0.05)), S.set(1, s, 1));
    logs.setMatrixAt(i, M); tips.setMatrixAt(i, M);
  });
  for (const m of [logs, tips]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  const gate = new THREE.Group();
  const door = new THREE.Mesh(new THREE.BoxGeometry(GATE_HALF * 2, 3.0, 0.25), new THREE.MeshLambertMaterial({ map: plankTexture() }));
  door.position.y = 1.5; door.castShadow = true; gate.add(door);
  const postMat = new THREE.MeshLambertMaterial({ color: '#5a3d28', flatShading: true });
  for (const sx of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 4.6, 8), postMat); post.position.set(sx * (GATE_HALF + 0.15), 2.1, 0); post.castShadow = true; gate.add(post); }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(GATE_HALF * 2 + 1, 0.35, 0.4), postMat); lintel.position.y = 4.2; gate.add(lintel);
  gate.position.set(0, FIELD_Y - 0.1, PALISADE_Z);
  scene.add(gate);

  // banner board for the score sits on the parapet to your left
  const boardPos = new THREE.Vector3(-1.6, 1.3, -0.4);
  const boardRotY = 0.5;

  const update = (t, dt) => {
    for (const f of flags) {
      const p = f.geometry.attributes.position, b = f.userData.base;
      for (let i = 0; i < p.count; i++) {
        const x = b[i * 3];
        p.setZ(i, Math.sin(x * 3 - t * 5) * 0.12 * x);
        p.setY(i, b[i * 3 + 1] - x * 0.05);
      }
      p.needsUpdate = true;
    }
    for (const [f1, f2] of torches) {
      const s = 1 + Math.sin(t * 17 + f1.id) * 0.12 + Math.sin(t * 29) * 0.08;
      f1.scale.set(1, s, 1); f2.scale.set(1, 2 - s, 1);
    }
    torchLight.intensity = 3 + Math.sin(t * 13) * 0.4 + Math.sin(t * 23) * 0.3;
    for (const cl of clouds.children) { cl.position.x += dt * 1.5; if (cl.position.x > 500) cl.position.x = -500; }
    // gate shake
    if (gate.userData.shake > 0) {
      gate.userData.shake = Math.max(0, gate.userData.shake - dt * 3);
      gate.position.x = Math.sin(t * 60) * 0.06 * gate.userData.shake;
      gate.rotation.x = -Math.sin(t * 45) * 0.03 * gate.userData.shake;
    }
  };

  return { heightAt, update, gate, door, boardPos, boardRotY, sun };
}
