// The chalkboard scoreboard on the deck (drawn on a canvas texture).
import * as THREE from 'three';

export class Board {
  constructor(scene, pos, rotY) {
    this.canvas = document.createElement('canvas'); this.canvas.width = 1024; this.canvas.height = 680;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.68, 0.035), new THREE.MeshLambertMaterial({ color: '#8a6446' }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.62), new THREE.MeshBasicMaterial({ map: this.tex, fog: false }));
    face.position.z = 0.019;
    this.group = new THREE.Group(); this.group.add(frame, face);
    this.group.position.copy(pos); this.group.rotation.set(-0.08, rotY, 0);
    frame.castShadow = true;
    scene.add(this.group);
  }

  draw(s) {
    const g = this.canvas.getContext('2d'), W = 1024, H = 680;
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#2f4a3f'); grd.addColorStop(1, '#253b33');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // chalk dust smudges
    g.fillStyle = 'rgba(255,255,255,0.035)';
    for (let k = 0; k < 18; k++) { g.beginPath(); g.ellipse((k * 137) % W, (k * 89) % H, 120, 40, k, 0, 7); g.fill(); }
    const chalk = (txt, x, y, size, col = '#f4f1e8', align = 'left', weight = 700) => {
      g.font = `${weight} ${size}px "Comic Sans MS", "Chalkboard SE", "Trebuchet MS", sans-serif`;
      g.textAlign = align; g.fillStyle = col; g.globalAlpha = 0.95; g.fillText(txt, x, y); g.globalAlpha = 1;
    };
    chalk('PAPER PLANES', W / 2, 78, 64, '#ffd36b', 'center', 900);
    g.strokeStyle = 'rgba(244,241,232,0.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(80, 100); g.lineTo(W - 80, 100); g.stroke();
    if (s.mode === 'over') {
      chalk('FINAL SCORE', W / 2, 190, 52, '#f4f1e8', 'center');
      chalk(String(s.score), W / 2, 330, 150, '#ffffff', 'center', 900);
      chalk(s.newBest ? 'NEW BEST!' : `Best: ${s.best}`, W / 2, 420, 56, s.newBest ? '#ffd36b' : '#cfe3ea', 'center');
      chalk(`Hoops ${s.hoops}  ·  Longest ${s.longest} m`, W / 2, 500, 44, '#cfe3ea', 'center');
      chalk(s.vr ? 'Pull a trigger to fly again' : 'Click to fly again', W / 2, 600, 46, '#9fe0a8', 'center');
    } else {
      chalk('SCORE', 80, 180, 44, '#cfe3ea'); chalk(String(s.score), 80, 290, 110, '#ffffff', 'left', 900);
      chalk('BEST', 600, 180, 44, '#cfe3ea'); chalk(String(s.best), 600, 270, 80, '#ffd36b', 'left', 900);
      chalk(`Planes left: ${s.left}`, 80, 390, 50);
      chalk(`Hoops: ${s.hoops}`, 600, 390, 50);
      // wind arrow
      chalk('WIND', 80, 480, 44, '#cfe3ea');
      const ws = s.windSpeed;
      chalk(`${ws.toFixed(1)} m/s`, 230, 480, 50);
      g.save(); g.translate(520, 465); g.rotate(s.windAngle); g.strokeStyle = '#f4f1e8'; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-45, 0); g.lineTo(45, 0); g.moveTo(45, 0); g.lineTo(22, -18); g.moveTo(45, 0); g.lineTo(22, 18); g.stroke(); g.restore();
      chalk(s.message || '', W / 2, 600, 46, '#9fe0a8', 'center');
    }
    this.tex.needsUpdate = true;
  }
}
