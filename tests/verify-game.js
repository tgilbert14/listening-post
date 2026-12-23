/* NIGHT GLASS in a real browser: keyboard campaign, death and retry, phones,
   the single-file build, and the handoff to the receiver. Levels are finished
   by moving the player to the exit; playing them is verify-sim.js's job. */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const R = path.resolve(__dirname, '..'), url = (f) => 'file://' + path.join(R, f);
let fails = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`); if (!ok) fails++; };
const st = (p) => p.evaluate(() => { const h = (i) => document.getElementById(i).hidden; return { title: !h('title'), call: !h('call'), play: !h('play'), card: h('card') ? '' : document.getElementById('cardtitle').textContent, lvl: NG.sim && NG.sim.L.id }; });
const sees = (p, f, a) => p.waitForFunction(f, a, { timeout: 15000 }).then(() => true, () => false);
const until = async (p, f, ms = 15000) => { const t = Date.now(); let s; do { s = await st(p); if (f(s)) return s; await p.waitForTimeout(80); } while (Date.now() - t < ms); return s; };
const talk = async (p) => { const t = Date.now(); let s = await st(p); while (Date.now() - t < 20000 && (s.call || (!s.play && !s.card && !s.title))) { await p.keyboard.press('Enter'); await p.waitForTimeout(90); s = await st(p); } return s; };

(async () => {
  const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errs = [];
  const open = async (f, o) => { const c = await b.newContext(o), p = await c.newPage(); p.on('pageerror', (e) => errs.push(f + ': ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(f + ': ' + m.text()); }); await p.goto(url(f)); await p.waitForTimeout(500); return p; };

  const campaign = async () => {
    const p = await open('glass.html', { viewport: { width: 800, height: 450 } });
    await p.evaluate(() => { NG.test = 1; });
    check('the title comes up over a live WebGL2 scene', (await st(p)).title && await p.evaluate(() => !!document.querySelector('canvas').getContext('webgl2')));
    await p.keyboard.press('Enter');
    let s = await until(p, (x) => x.call); check('the operation opens with a call', s.call);
    s = await talk(p); check('the call hands over to Deck Nine', s.play && s.lvl === 'deck', JSON.stringify(s));
    const x0 = await p.evaluate(() => NG.sim.player.x); await p.keyboard.down('d');
    /* wait on the game, not the clock: a software renderer runs it slower than life */
    check('D walks', await sees(p, (x) => NG.sim.player.x > x + .4, x0)); await p.keyboard.up('d');
    await p.keyboard.press('e');
    check('seek lands on a voice', await sees(p, () => !!NG.sim.lock));
    await p.keyboard.press('Escape'); s = await until(p, (x) => x.card); const t = await p.evaluate(() => NG.sim.t); await p.waitForTimeout(300);
    check('Escape pauses the simulation', !!s.card && await p.evaluate((q) => NG.sim.t === q, t)); await p.keyboard.press('Escape'); await until(p, (x) => !x.card);
    await p.evaluate(() => { const S = NG.sim, g = S.guards[0]; S.grace = 0; g.x = S.player.x + .6; g.z = S.player.z; g.a = Math.PI; });
    s = await until(p, (x) => x.card); check('a guard at arm’s length ends it', !!s.card, s.card);
    await p.keyboard.press('Enter'); s = await until(p, (x) => x.play && !x.card); check('one key and you are back in', s.play && s.lvl === 'deck');
    const seen = [];
    for (const id of ['deck', 'coolant', 'quiet', 'archive', 'zero', 'exfil']) {
      s = await until(p, (x) => x.lvl === id && x.play && !x.card); if (s.lvl === id) seen.push(id);
      await p.evaluate(() => { const S = NG.sim; for (const g of S.guards) g.stun = 99; if (S.boss) { S.terms.forEach((q) => { q.voice = true; }); S.boss.hp = 1; const q = S.terms[0]; S.player.x = q.x; S.player.z = q.z; S.f = q.f; } else { S.reels = S.need; S.player.x = S.exit.x; S.player.z = S.exit.z; } });
      if (id === 'zero') { await p.waitForTimeout(150); await p.keyboard.press('Space'); }
      await until(p, (x) => x.card || x.call); await talk(p); await p.keyboard.press('Enter'); await p.waitForTimeout(300); await talk(p);
    }
    check('six sectors run in order', seen.length === 6, seen.join(' '));
    s = await until(p, (x) => x.card || x.title); if (!s.title) { await p.keyboard.press('Enter'); s = await until(p, (x) => x.title); }
    check('an ending is filed and the title remembers it', s.title && await p.evaluate(() => Object.keys(NG.store.get('save').endings || {}).length > 0));
    await p.context().close();
  };
  /* a 240 Hz display draws several frames per simulation step; a tap must wait for one */
  const fast = async () => {
    const c = await b.newContext({ viewport: { width: 320, height: 200 } }), p = await c.newPage(); p.on('pageerror', (e) => errs.push('fast: ' + e.message));
    await p.addInitScript(() => { let cb = null, now = 0; window.requestAnimationFrame = (f) => { cb = f; return 1; }; window.__tick = (n) => { while (n--) { const f = cb; now += 1000 / 240; f(now); } }; });
    await p.goto(url('glass.html')); await p.waitForTimeout(400);
    const got = await p.evaluate(() => { NG.test = 1; NG.go.mount(NG.LEVELS[0]); __tick(9); const S = NG.sim, step = S.step; let n = 0; S.step = (dt, i) => { if (i.key) n++; return step(dt, i); }; for (let i = 0; i < 12; i++) { dispatchEvent(new KeyboardEvent('keydown', { key: ' ' })); dispatchEvent(new KeyboardEvent('keyup', { key: ' ' })); __tick(5); } return n; });
    check('no tap is lost on a 240 Hz screen', got === 12, `${got} of 12 arrived`); await c.close();
  };
  const phones = async () => {
    for (const [n, w, h] of [['portrait', 390, 664], ['landscape', 750, 342]]) {
      const p = await open('glass.html', { viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
      const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const a = await fits(); await p.evaluate(() => { NG.test = 1; NG.go.mount(NG.LEVELS ? NG.LEVELS[1] : NG.levels[1]); }); await p.waitForTimeout(700);
      const hits = await p.evaluate(() => { const q = [...document.querySelectorAll('[data-t], #stick')].filter((e) => e.getClientRects().length).map((e) => [e.dataset.t || 'stick', e.getBoundingClientRect()]); const bad = []; q.forEach(([x, r], i) => { if (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || r.width < 40) bad.push(x); q.slice(i + 1).forEach(([y, s]) => { if (r.left < s.right - 1 && s.left < r.right - 1 && r.top < s.bottom - 1 && s.top < r.bottom - 1) bad.push(x + '/' + y); }); }); return { n: q.length, bad }; });
      check(`${n}: nothing overflows, thumbs have room`, a && await fits() && hits.n >= 4 && !hits.bad.length, JSON.stringify(hits)); await p.context().close();
    }
  };
  const single = async () => {
    if (!fs.existsSync(path.join(R, 'dist/index.html'))) { check('dist build exists (node build.js --dist)', false); return; }
    const c = await b.newContext(), p = await c.newPage(), req = []; p.on('request', (r) => { if (!/^(data|blob):/.test(r.url())) req.push(r.url()); }); p.on('pageerror', (e) => errs.push('dist: ' + e.message));
    await p.goto(url('dist/index.html')); await p.waitForTimeout(900);
    check('the store build is one file and asks for nothing else', req.length === 1 && !(await p.content()).includes('href="receiver.html"'), req.slice(1).join(' ')); await c.close();
  };
  const receiver = async () => {
    const p = await open('receiver.html', { viewport: { width: 1280, height: 720 } });
    check('the receiver links back to the game', await p.locator('a.title-game').isVisible());
    await p.click('#mission-start'); await p.getByRole('button', { name: 'ACKNOWLEDGE' }).waitFor({ timeout: 15000 }); await p.getByRole('button', { name: 'ACKNOWLEDGE' }).click(); await p.waitForTimeout(300);
    const s = await p.evaluate(() => ({ phase: LP.mission.phase, active: LP.mission.active, codec: document.getElementById('codec').hidden, w: document.documentElement.scrollWidth <= innerWidth }));
    check('its own mission starts, answers, and leaves the dial free', s.active && s.phase === 'acquire' && s.codec && s.w, JSON.stringify(s)); await p.context().close();
  };
  /* one at a time: every page shares one software GPU, and side by side they starve each other */
  for (const run of [receiver, single, fast, phones, campaign]) await run();
  check('no page or console errors anywhere', !errs.length, errs.slice(0, 4).join(' | '));
  await b.close(); console.log(fails ? `\n${fails} CHECK(S) FAILED` : '\nALL GAME CHECKS PASSED'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('HARNESS FAILURE:', e); process.exit(2); });
