// node qa_layout.js timeline.json  -> JSON report of overlay collisions, overflow and character jumps
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const tl = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.join(__dirname, tl.stage || 'stage.html'));
  await page.evaluate(tl => setup(tl), tl);
  const stick = (tl.stage || '').includes('stick');
  const overlays = ['stop', 'title', 'tease', 'label', 'note', 'pickTag', 'caps', 'big'];
  const head = stick ? 'headG' : 'head';
  const out = { collisions: [], overflow: [], jumps: [] };
  const n = Math.ceil(tl.total * tl.fps); let prev = null; const seen = new Set();
  for (let f = 0; f < n; f++) {
    const t = f / tl.fps;
    const r = await page.evaluate(({ t, overlays, head }) => {
      render(t);
      const vis = el => { if (!el) return false; const s = getComputedStyle(el); const b = el.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity || 1) > 0.35 && b.width > 2 && b.height > 2; };
      const box = el => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
      const o = {}; for (const id of overlays) { let el = document.getElementById(id); if (id === 'big' && el && el.querySelector('span')) el = el.querySelector('span'); if (vis(el)) o[id] = { box: box(el), over: el.scrollWidth > el.clientWidth + 4 }; }
      const h = document.getElementById(head); const hb = h ? box(h) : null;
      return { o, hb };
    }, { t, overlays, head });
    const ids = Object.keys(r.o);
    const inter = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const area = a => (a[2] - a[0]) * (a[3] - a[1]);
    if (r.hb) for (const id of ids) {
      const ov = inter(r.o[id].box, r.hb) / area(r.hb);
      if (ov > 0.25 && !seen.has('face:' + id + Math.floor(t))) { seen.add('face:' + id + Math.floor(t)); out.collisions.push({ t: +t.toFixed(2), a: id, b: 'face', pct: Math.round(ov * 100) }); }
    }
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = r.o[ids[i]].box, b = r.o[ids[j]].box; const ov = inter(a, b) / Math.min(area(a), area(b));
      const k = ids[i] + '/' + ids[j] + Math.floor(t);
      if (ov > 0.15 && !seen.has(k)) { seen.add(k); out.collisions.push({ t: +t.toFixed(2), a: ids[i], b: ids[j], pct: Math.round(ov * 100) }); }
    }
    for (const id of ids) { const b = r.o[id].box; const k = 'of' + id + Math.floor(t);
      if (t > 0.6 && (b[0] < -4 || b[2] > 1084 || r.o[id].over) && !seen.has(k)) { seen.add(k); out.overflow.push({ t: +t.toFixed(2), el: id, box: b.map(Math.round) }); } }
    if (r.hb && prev) { const cx = (r.hb[0] + r.hb[2]) / 2, cy = (r.hb[1] + r.hb[3]) / 2, px = (prev[0] + prev[2]) / 2, py = (prev[1] + prev[3]) / 2;
      const d = Math.hypot(cx - px, cy - py); if (d > 45) out.jumps.push({ t: +t.toFixed(2), px: Math.round(d) }); }
    prev = r.hb;
  }
  console.log(JSON.stringify(out)); await browser.close();
})();
