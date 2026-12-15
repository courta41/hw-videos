// The score sign beside the plinth (drawn on a canvas texture).
import * as THREE from 'three';

export class Board {
  constructor(scene, pos, rotY) {
    this.canvas = document.createElement('canvas'); this.canvas.width = 1024; this.canvas.height = 720;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.48, 0.03), new THREE.MeshLambertMaterial({ color: '#fbf3e4' }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.436), new THREE.MeshBasicMaterial({ map: this.tex, fog: false }));
    face.position.z = 0.016;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, pos.y), new THREE.MeshLambertMaterial({ color: '#fbf3e4' })); post.position.y = -pos.y / 2;
    this.group = new THREE.Group(); this.group.add(frame, face, post);
    this.group.position.copy(pos); this.group.rotation.set(-0.1, rotY, 0);
    scene.add(this.group);
  }

  draw(s) {
    const g = this.canvas.getContext('2d'), W = 1024, H = 720;
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#2f5d8a'); grd.addColorStop(1, '#244a70');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    const cols = ['#e65c4f', '#f2b134', '#7cc47f', '#4fa3c7', '#f08fb0', '#9b7ad8'];
    cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * (W / 6), 0, W / 6, 14); });
    const txt = (t, x, y, size, col = '#ffffff', align = 'left', weight = 800) => {
      g.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`; g.textAlign = align; g.fillStyle = col; g.fillText(t, x, y);
    };
    txt('STACK-IT', W / 2, 96, 76, '#ffd36b', 'center', 900);
    if (s.mode === 'over') {
      txt('FINAL HEIGHT', W / 2, 200, 48, '#cfe3ea', 'center');
      txt(`${s.height} cm`, W / 2, 340, 140, '#ffffff', 'center', 900);
      txt(s.newBest ? 'NEW BEST!' : `Best: ${s.best} cm`, W / 2, 430, 56, s.newBest ? '#ffd36b' : '#cfe3ea', 'center');
      txt(`${s.onTower} blocks standing`, W / 2, 510, 46, '#cfe3ea', 'center');
      txt(s.vr ? 'Pull a trigger to build again' : 'Click to build again', W / 2, 630, 48, '#9fe0a8', 'center');
    } else {
      txt('HEIGHT', 70, 190, 42, '#cfe3ea'); txt(`${s.height}`, 70, 310, 120, '#ffffff', 'left', 900); txt('cm', 70 + g.measureText(`${s.height}`).width + 14, 310, 50, '#cfe3ea');
      txt('BEST', 640, 190, 42, '#cfe3ea'); txt(`${s.best} cm`, 640, 290, 72, '#ffd36b', 'left', 900);
      txt(`Blocks left: ${s.left}`, 70, 400, 50);
      txt(s.next ? `Next: ${s.next}` : '', 640, 400, 46, '#cfe3ea');
      if (s.windText) txt(s.windText, 70, 480, 44, '#bfe6ff');
      txt(s.message || '', W / 2, 620, 50, s.alert ? '#ffb3a8' : '#9fe0a8', 'center');
    }
    this.tex.needsUpdate = true;
  }
}
