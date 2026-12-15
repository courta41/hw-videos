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
    txt(s.levelName || 'STACK-IT', W / 2, 92, s.levelName && s.levelName.length > 16 ? 60 : 70, '#ffd36b', 'center', 900);
    const stars = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
    if (s.mode === 'over') {
      txt(stars(s.stars), W / 2, 220, 120, s.passed ? '#ffd36b' : '#7d93b0', 'center', 900);
      txt(`${s.height} cm`, W / 2, 335, 100, '#ffffff', 'center', 900);
      txt(s.passed ? (s.newBest ? 'Level passed · new best!' : 'Level passed!') : `Not quite: ${s.targets[0]} cm to pass`, W / 2, 420, 50, s.passed ? '#9fe0a8' : '#ffb3a8', 'center');
      txt(`Stars at ${s.targets.join(' / ')} cm  ·  best ${s.best} cm`, W / 2, 495, 40, '#cfe3ea', 'center');
      if (s.vr) {
        if (s.passed && s.hasNext) { txt('Trigger: next level', W / 2, 590, 46, '#9fe0a8', 'center'); txt('Grip: try again', W / 2, 650, 40, '#cfe3ea', 'center'); }
        else txt('Pull a trigger to try again', W / 2, 620, 48, '#9fe0a8', 'center');
      } else txt(s.passed && s.hasNext ? 'Next level or try again: buttons below' : 'Try again: button below', W / 2, 620, 42, '#9fe0a8', 'center');
    } else {
      txt('HEIGHT', 70, 190, 42, '#cfe3ea'); txt(`${s.height}`, 70, 310, 120, '#ffffff', 'left', 900); txt('cm', 70 + g.measureText(`${s.height}`).width + 14, 310, 50, '#cfe3ea');
      txt('STARS AT', 600, 180, 38, '#cfe3ea');
      (s.targets || []).forEach((c, i) => txt(`${'★'.repeat(i + 1)} ${c} cm`, 600, 232 + i * 50, 42, s.height >= c ? '#ffd36b' : '#ffffff'));
      txt(s.timed ? `Time: ${Math.ceil(Math.max(s.timeLeft, 0))}s` : `Blocks left: ${s.left}`, 70, 410, 50);
      txt(s.next && !s.timed ? `Next: ${s.next}` : '', 600, 410, 42, '#cfe3ea');
      txt(s.windText || (s.mode === 'play' ? s.tip || '' : ''), 70, 490, 40, '#bfe6ff');
      txt(s.message || '', W / 2, 620, 50, s.alert ? '#ffb3a8' : '#9fe0a8', 'center');
    }
    this.tex.needsUpdate = true;
  }
}
