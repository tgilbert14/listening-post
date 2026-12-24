/* The receiver's own mission, and its way back to night one. */
const { chromium } = require('playwright'), path = require('path');
const url = (f) => 'file://' + path.resolve(__dirname, '..', f);
let fails = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`); if (!ok) fails++; };

(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const errs = [];
  const open = async (f, o) => { const c = await b.newContext(o), p = await c.newPage(); p.on('pageerror', (e) => errs.push(f + ': ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(f + ': ' + m.text()); }); await p.goto(url(f)); await p.waitForTimeout(500); return p; };
  {
    const p = await open('receiver.html', { viewport: { width: 1280, height: 720 } });
    check('the receiver links back to night one', await p.locator('a.title-game').isVisible());
    await p.click('#mission-start'); await p.getByRole('button', { name: 'ACKNOWLEDGE' }).waitFor({ timeout: 15000 }); await p.getByRole('button', { name: 'ACKNOWLEDGE' }).click(); await p.waitForTimeout(300);
    const s = await p.evaluate(() => ({ phase: LP.mission.phase, active: LP.mission.active, codec: document.getElementById('codec').hidden, w: document.documentElement.scrollWidth <= innerWidth }));
    check('its own mission starts, answers, and leaves the dial free', s.active && s.phase === 'acquire' && s.codec && s.w, JSON.stringify(s)); await p.context().close();
  }
  check('no page or console errors', !errs.length, errs.slice(0, 4).join(' | '));
  await b.close(); console.log(fails ? `\n${fails} CHECK(S) FAILED` : '\nALL RECEIVER CHECKS PASSED'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('HARNESS FAILURE:', e); process.exit(2); });
