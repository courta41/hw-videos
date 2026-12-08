// node preview.js timeline.json out_prefix t1 t2 ...  -> out_prefix_<t>.jpg stills (quick visual check without a full render)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [tlPath, prefix, ...ts] = process.argv.slice(2);
  const tl = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()) });
  await page.goto('file://' + path.join(__dirname, tl.stage || 'stage.html'));
  await page.evaluate(tl => setup(tl), tl);
  for (const t of (ts.length ? ts : ['0'])) {
    await page.evaluate(t => render(t), parseFloat(t));
    await page.screenshot({ type: 'jpeg', quality: 80, path: `${prefix}_${t}.jpg` });
  }
  if (errs.length) console.error('PAGE ERRORS:\n' + errs.join('\n'));
  await browser.close();
})();
