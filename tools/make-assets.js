#!/usr/bin/env node
/* Bakes the cast sheet the game embeds (codec-cast.png, with Raven issued the
   box) and the install icons. Needs playwright: node tools/make-assets.js */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), p = await b.newPage();
  const src = 'data:image/png;base64,' + fs.readFileSync(path.join(R, 'codec-cast.png')).toString('base64');
  const out = await p.evaluate(async (src) => {
    const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 1254; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const poly = (f, pts) => { g.fillStyle = f; g.beginPath(); pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.fill(); };
    poly('#010201', [[636, 18], [1236, 18], [1236, 228], [1120, 330], [1105, 330], [1095, 228], [760, 228], [752, 340], [636, 400]]);
    poly('#7fa06a', [[742, 74], [1012, 40], [1004, 232], [752, 236]]); poly('#4d6a45', [[1012, 40], [1118, 82], [1106, 240], [1004, 232]]); poly('#96b87c', [[742, 74], [842, 34], [1090, 26], [1012, 44]]); poly('#5d7a50', [[1012, 44], [1090, 26], [1118, 82]]);
    poly('#6f905e', [[752, 292], [1000, 296], [992, 470], [768, 456]]); poly('#40593b', [[1000, 296], [1104, 290], [1090, 452], [992, 470]]);
    poly('#6b8b5a', [[752, 236], [782, 236], [780, 293], [752, 292]]); poly('#4b6843', [[1070, 238], [1106, 240], [1104, 290], [1070, 292]]);
    poly('#a9c78c', [[862, 56], [902, 51], [900, 234], [864, 234]]); poly('#92b179', [[866, 294], [902, 295], [900, 462], [868, 460]]);
    g.fillStyle = 'rgba(8,18,8,.65)'; g.fillRect(752, 230, 352, 7); g.font = 'bold 30px monospace'; g.save(); g.translate(928, 395); g.rotate(-.02); g.fillText('UP', 0, 0); g.restore(); poly('rgba(8,18,8,.65)', [[780, 400], [796, 372], [812, 400], [802, 400], [802, 424], [790, 424], [790, 400]]);
    g.globalAlpha = .22; g.fillStyle = '#000'; for (let y = 18; y < 480; y += 5) g.fillRect(636, y, 600, 1.6); g.globalAlpha = 1;
    const s = document.createElement('canvas'); s.width = s.height = 768; const q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; for (let i = 0; i < 4; i++) q.drawImage(c, 18 + (i % 2) * 618, 18 + (i >> 1) * 618, 600, 600, (i % 2) * 384, (i >> 1) * 384, 384, 384);
    const icon = (n, pad) => { const k = document.createElement('canvas'); k.width = k.height = n; const x = k.getContext('2d'); x.fillStyle = '#04090b'; x.fillRect(0, 0, n, n); x.translate(n * pad, n * pad); x.scale(n * (1 - 2 * pad) / 100, n * (1 - 2 * pad) / 100); x.fillStyle = '#b9823f'; x.beginPath(); x.moveTo(12, 34); x.lineTo(50, 24); x.lineTo(88, 34); x.lineTo(88, 82); x.lineTo(12, 82); x.fill(); x.fillStyle = '#dba75e'; x.beginPath(); x.moveTo(12, 34); x.lineTo(50, 24); x.lineTo(88, 34); x.lineTo(50, 42); x.fill(); x.fillStyle = '#04090b'; x.fillRect(24, 50, 52, 13); x.fillStyle = '#5ff0dd'; x.fillRect(33, 54, 9, 5); x.fillRect(58, 54, 9, 5); x.strokeStyle = '#ff5a36'; x.lineWidth = 4; for (const r of [11, 20]) { x.beginPath(); x.arc(50, 24, r, -2.5, -.64); x.stroke(); } return k.toDataURL('image/png'); };
    const one = (i) => { const k = document.createElement('canvas'); k.width = k.height = 384; k.getContext('2d').drawImage(s, i * 384, 0, 384, 384, 0, 0, 384, 384); return k.toDataURL('image/jpeg', .82); };
    return { vesper: one(0), raven: one(1), cast: s.toDataURL('image/jpeg', .84), i192: icon(192, .06), i512: icon(512, .06), mask: icon(512, .17) };
  }, src);
  const w = (f, d) => fs.writeFileSync(path.join(R, f), Buffer.from(d.split(',')[1], 'base64'));
  w('src/game/cast.jpg', out.cast); w('src/vesper.jpg', out.vesper); w('src/raven.jpg', out.raven); w('icon-192.png', out.i192); w('icon-512.png', out.i512); w('icon-maskable.png', out.mask); await b.close(); console.log('baked cast + icons');
})();
