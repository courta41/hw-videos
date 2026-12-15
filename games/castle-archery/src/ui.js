// The wooden score board on the parapet (drawn on a canvas texture).
import * as THREE from 'three';

export class Board {
  constructor(scene, pos, rotY) {
    this.canvas = document.createElement('canvas'); this.canvas.width = 1024; this.canvas.height = 720;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.62, 0.04), new THREE.MeshLambertMaterial({ color: '#5a3d28' }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5625), new THREE.MeshBasicMaterial({ map: this.tex, fog: false }));
    face.position.z = 0.021;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), new THREE.MeshLambertMaterial({ color: '#5a3d28' })); post.position.y = -0.5;
    this.group = new THREE.Group(); this.group.add(frame, face, post);
    this.group.position.copy(pos); this.group.rotation.set(-0.15, rotY, 0);
    frame.castShadow = true;
    scene.add(this.group);
  }

  draw(s) {
    const g = this.canvas.getContext('2d'), W = 1024, H = 720;
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#f3e2bf'); grd.addColorStop(1, '#e4cc9e');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#8a5a34'; g.lineWidth = 14; g.strokeRect(14, 14, W - 28, H - 28);
    const txt = (t, x, y, size, col = '#3a2616', align = 'left', weight = 800) => {
      g.font = `${weight} ${size}px Georgia, "Times New Roman", serif`; g.textAlign = align; g.fillStyle = col; g.fillText(t, x, y);
    };
    txt('CASTLE ARCHERY', W / 2, 92, 64, '#8a2f24', 'center', 900);
    g.fillStyle = '#8a5a34'; g.fillRect(90, 118, W - 180, 5);
    if (s.mode === 'over') {
      txt('THE GATE HAS FALLEN', W / 2, 205, 50, '#3a2616', 'center');
      txt(String(s.score), W / 2, 345, 140, '#2f5d8a', 'center', 900);
      txt(s.newBest ? 'NEW BEST!' : `Best: ${s.best}`, W / 2, 432, 54, s.newBest ? '#c4581f' : '#5a4636', 'center');
      txt(`Reached wave ${s.wave}  ·  ${s.kills} goblins`, W / 2, 512, 44, '#5a4636', 'center');
      txt(s.vr ? 'Pull a trigger to defend again' : 'Click to defend again', W / 2, 620, 46, '#2f7a3f', 'center');
    } else {
      txt('SCORE', 80, 195, 40, '#7a5a40'); txt(String(s.score), 80, 300, 104, '#2f5d8a', 'left', 900);
      txt('WAVE', 620, 195, 40, '#7a5a40'); txt(String(s.wave || 1), 620, 290, 90, '#3a2616', 'left', 900);
      txt(`Best ${s.best}`, 800, 290, 40, '#7a5a40');
      // gate health
      txt('GATE', 80, 385, 40, '#7a5a40');
      const n = s.gateMax, w = Math.min(36, 560 / n);
      for (let i = 0; i < n; i++) {
        g.fillStyle = i < s.gate ? (s.gate <= n * 0.3 ? '#d64a3a' : '#5a9a4a') : 'rgba(90,60,40,0.2)';
        g.fillRect(220 + i * w, 352, w - 6, 40);
      }
      txt(s.combo > 1 ? `Combo x${s.combo}` : '', 80, 470, 48, '#c4581f');
      if (s.fire > 0) txt(`Fire arrows: ${s.fire}`, 600, 470, 48, '#d6561f');
      txt(s.message || '', W / 2, 600, 44, '#2f7a3f', 'center');
    }
    this.tex.needsUpdate = true;
  }
}
