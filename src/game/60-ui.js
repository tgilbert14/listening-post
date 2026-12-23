/* NIGHT GLASS — the interface: calls, cards, captions, and the marks drawn
   over the glass. */
NG.settings = Object.assign({ vol: .8, mus: .7, bright: 1, shake: true, still: matchMedia('(prefers-reduced-motion: reduce)').matches, crisp: false, difficulty: 1 }, NG.store.get('settings', {}));
NG.ui = (() => {
  const $ = (id) => document.getElementById(id), A = NG.audio, mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  document.documentElement.style.setProperty('--cast', `url("${NG.CAST}")`);
  let mode = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
  const KEYS = { keys: { MOVE: 'WASD', CREEP: 'Shift', TUNE: 'Q / E', FINE: 'Q or E', KEY: 'Space', ACT: 'F', BOX: 'B' }, touch: { MOVE: 'Left stick', CREEP: 'the stick halfway', TUNE: '◀ ▶', FINE: 'and drag the dial', KEY: 'KEY', ACT: 'HUSH', BOX: 'BOX' }, pad: { MOVE: 'Left stick', CREEP: 'RT', TUNE: 'LB / RB', FINE: 'D-pad ◀ or ▶', KEY: 'A', ACT: 'X', BOX: 'Y' } };
  const say = (el, text) => { el.textContent = ''; for (const s of text.split(/(\{[A-Z]+\})/)) { const m = s.match(/^\{([A-Z]+)\}$/); if (m) el.append(mk('kbd', '', KEYS[mode][m[1]])); else el.append(s); } };

  /* ---- hint and bark ---- */
  let hintT = 0, barkT = 0, barkQ = '';
  function hint(t, secs = 9) { const h = $('hint'); say(h, t); h.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove('on'), secs * 1000); }
  function bark(who, line, secs = 4.2) { const b = $('bark'); if (barkQ === line && b.classList.contains('on')) return; barkQ = line; b.querySelector('.face').className = 'face f' + NG.WHO[who][1]; b.querySelector('b').textContent = who; b.querySelector('span').textContent = line; b.classList.add('on'); [...line.slice(0, 26)].forEach((c, i) => i % 2 || setTimeout(() => A.vox(who, c), i * 38)); clearTimeout(barkT); barkT = setTimeout(() => b.classList.remove('on'), secs * 1000); }
  const clear = () => { $('hint').classList.remove('on'); $('bark').classList.remove('on'); };

  /* ---- a call: lines, a typed voice, and sometimes a question ---- */
  let skip = null;
  async function call(lines) {
    const box = $('call'); clear(); A.play('ring'); box.hidden = false; $('callopts').textContent = ''; let result; const queue = [...lines];
    while (queue.length) {
      const [who, text, opts] = queue.shift(), [f, face] = NG.WHO[who]; box.classList.toggle('zero', who === 'ZERO');
      $('callface').className = 'face talk f' + face; $('callname').textContent = who; $('callfreq').textContent = f; $('callopts').textContent = ''; $('calline').textContent = '';
      A.play('open');
      await new Promise((done) => {
        const next = mk('button', 'opt next', 'Skip'); next.type = 'button'; $('callopts').append(next); next.focus({ preventScroll: true });
        let i = 0, ended = false; const line = $('calline'), end = () => { if (ended) return; ended = true; clearInterval(tm); line.textContent = text; $('callface').classList.remove('talk'); NG.ui.talking = 0; done(); };
        next.onclick = end; skip = end; if (NG.settings.still) { end(); return; }
        const tm = setInterval(() => { i++; line.textContent = text.slice(0, i); NG.ui.talking = 1; if (i % 2) A.vox(who, text[i - 1] || ''); if (i >= text.length) end(); }, 24);
      });
      const pickd = await new Promise((done) => {
        $('callopts').textContent = ''; const list = opts || [[queue.length ? 'Continue' : 'Close channel']];
        list.forEach((o, n) => { const b = mk('button', 'opt' + (opts ? (o[2] && o[2] === o[2].toUpperCase() ? ' big' : '') : ' next'), o[0]); b.type = 'button'; b.onclick = () => { A.play('ui'); done(o); }; $('callopts').append(b); if (!n) b.focus({ preventScroll: true }); }); skip = opts ? null : () => done(list[0]);
      });
      if (opts) { if (pickd[2]) result = pickd[2]; queue.unshift(...(pickd[1] || [])); }
    }
    skip = null; A.play('close'); box.hidden = true; return result;
  }
  function scope(t) { const c = $('scope'), g = c.getContext('2d'); g.clearRect(0, 0, 220, 34); g.strokeStyle = '#5ff0dd'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < 220; x += 3) { const e = Math.sin(x / 220 * Math.PI); g.lineTo(x, 17 + Math.sin(x * .21 + t * 17) * Math.sin(x * .073 - t * 9) * (NG.ui.talking ? 14 : 1.2) * e); } g.stroke(); }

  /* ---- a sheet of paper with buttons; resolves with the chosen value ---- */
  let cardDone = null, cardEsc = null;
  function card(title, fill, buttons, { lose = false, esc } = {}) {
    const c = $('card'); c.hidden = false; c.scrollTop = 0; c.classList.toggle('lose', lose); $('cardtitle').textContent = title; const b = $('cardbody'); b.textContent = ''; const nav = $('cardnav'); nav.textContent = '';
    return new Promise((done) => {
      const fin = (v) => { if (cardDone !== fin) return; cardDone = null; c.hidden = true; A.play('ui'); done(v); }; cardDone = fin; cardEsc = esc; fill?.(b, fin);
      buttons.forEach(([label, v, big], i) => { const q = mk('button', 'opt' + (big ? ' big' : ''), label); q.type = 'button'; q.onclick = () => fin(v); nav.append(q); if (!i) q.focus({ preventScroll: true }); });
    });
  }
  const back = () => { if (!$('card').hidden && cardDone && cardEsc !== undefined) { cardDone(cardEsc); return true; } return false; };
  function settings() {
    return card('SETTINGS', (b) => {
      const save = () => { NG.store.set('settings', NG.settings); A.vol(); };
      const row = (label, note, ctl) => { const r = mk('label', 'set'), s = mk('span', '', label); if (note) s.append(mk('small', '', note)); r.append(s, ctl); b.append(r); };
      const range = (label, k, a, z) => { const i = mk('input'); i.type = 'range'; i.min = a; i.max = z; i.step = .05; i.value = NG.settings[k]; i.oninput = () => { NG.settings[k] = +i.value; save(); }; row(label, '', i); };
      const tog = (label, note, k, names) => { const q = mk('button', '', names[+NG.settings[k]]); q.type = 'button'; q.onclick = () => { const n = (+NG.settings[k] + 1) % names.length; NG.settings[k] = names.length > 2 ? n : !!n; q.textContent = names[n]; A.play('ui'); save(); }; row(label, note, q); };
      range('Volume', 'vol', 0, 1); range('Music', 'mus', 0, 1); range('Brightness', 'bright', .6, 2.4);
      tog('Difficulty', 'Applies from the next sector start', 'difficulty', ['Assisted', 'Operative', 'No record']);
      tog('Picture', 'Clean needs a faster machine', 'crisp', ['Night lens', 'Clean']); tog('Screen shake', '', 'shake', ['Off', 'On']); tog('Reduced motion', 'No shake, rain, glitch or flicker', 'still', ['Off', 'On']);
    }, [['Done', 0]], { esc: 0 });
  }
  const controls = () => card('CONTROLS', (b) => { const g = mk('div', 'keys'); for (const [k, v] of [['{MOVE}', 'Move. Running rings outward; guards hear it.'], ['{CREEP}', 'Creep. Silent, and hidden behind crates.'], ['{TUNE}', 'Jump to the next signal. Hold to tune by hand. The mouse wheel and clicking on things work too.'], ['{KEY}', 'Key the mic at whatever you are tuned to.'], ['{ACT}', 'Hush a guard from behind, or any guard you have screeched.'], ['{BOX}', 'The box.']]) { const s = mk('span'); say(s, k); g.append(s, mk('span', '', v)); } b.append(g, mk('p', '', 'Torches are honest: if the light touches you, they can see you. Thunder deafens everyone for three seconds. Esc pauses, M mutes.')); }, [['Done', 0]], { esc: 0 });
  const tapes = (got) => card('TAPES', (b) => { for (const [k, [t, x]] of Object.entries(NG.TAPES)) { const d = mk('div', 'tape' + (got.includes(k) ? '' : ' no')); if (got.includes(k)) d.append(mk('b', '', t), mk('div', '', x)); else d.textContent = 'Not recovered'; b.append(d); } }, [['Done', 0]], { esc: 0 });

  /* ---- marks over the glass ---- */
  const hud = $('hud'), hx = hud.getContext('2d'), tun = $('tuner'), tx = tun.getContext('2d'); let fall = null, fallT = 0;
  const VERB = { guard: 'screech the headset', cam: 'loop the camera', door: 'open', speaker: 'make it squeal', ear: 'deafen it', station: 'listen', term: 'key Zero' }, TINT = { guard: '#ffb35c', cam: '#ff5a36', door: '#5ff0dd', speaker: '#d7e36b', ear: '#ff8f6b', station: '#ffd9a0', term: '#ff5a36' };
  function fit(c, g) { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.setTransform(d, 0, 0, d, 0, 0); return [c.clientWidth, c.clientHeight]; }
  function marks(S, G, t) {
    const [w, h] = fit(hud, hx); hx.clearRect(0, 0, w, h); if (!S) return; hx.textAlign = 'center'; hx.lineJoin = 'round';
    const text = (s, x, y, size, col, f = 'bold') => { hx.font = `${f} ${size}px ui-monospace,Consolas,monospace`; hx.lineWidth = 4; hx.strokeStyle = 'rgba(2,6,8,.85)'; hx.strokeText(s, x, y); hx.fillStyle = col; hx.fillText(s, x, y); };
    const p = S.player, on = (q) => q && q[0] > -20 && q[0] < w + 20 && q[1] > -20 && q[1] < h + 20;
    for (const d of S.visibleDevices()) {
      if (d === S.lock || S.strength(d) < .12) continue; const q = G.project(d.x, d.kind === 'guard' ? 2.15 : d.kind === 'cam' ? 2.6 : 1.5, d.z); if (!on(q)) continue;
      hx.globalAlpha = .35 + .5 * S.strength(d); hx.fillStyle = TINT[d.kind]; hx.beginPath(); hx.moveTo(q[0], q[1] - 4); hx.lineTo(q[0] + 4, q[1]); hx.lineTo(q[0], q[1] + 4); hx.lineTo(q[0] - 4, q[1]); hx.fill(); hx.globalAlpha = 1;
    }
    const lk = S.lock; if (lk) { const q = G.project(lk.x, 1.1, lk.z); if (on(q)) { const s = 26 + Math.max(0, .25 - S.lockT) * 120, c = 9; hx.strokeStyle = '#5ff0dd'; hx.lineWidth = 2; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { hx.beginPath(); hx.moveTo(q[0] + a * s, q[1] + b * (s - c)); hx.lineTo(q[0] + a * s, q[1] + b * s); hx.lineTo(q[0] + a * (s - c), q[1] + b * s); hx.stroke(); } } }
    for (const g of [...S.guards, ...S.cams]) {
      const q = G.project(g.x, 2.5, g.z); if (!q) continue; const cam = g.kind === 'cam';
      if (g.asleep) { text('z'.repeat(1 + Math.floor(t * 1.5) % 3), q[0] + 8, q[1] + 34, 15, '#9fd', ''); continue; }
      let X = q[0], Y = q[1]; const off = !on(q), hot = g.state === 'chase' || g.meter > .05; if (off) { if (!hot) continue; X = NG.clamp(X, 34, w - 34); Y = NG.clamp(Y, 90, h - 150); }
      if (g.stun > 0) { hx.strokeStyle = '#5ff0dd'; hx.lineWidth = 3; hx.beginPath(); hx.arc(X, Y, 9, -1.57, -1.57 + NG.TAU * Math.min(1, g.stun / (cam ? 7.5 : 3))); hx.stroke(); continue; }
      if (g.state === 'chase') text('!', X, Y, 40 + Math.sin(t * 22) * 4, '#ff5a36'); else if (g.meter > .05) { hx.lineWidth = 6; hx.strokeStyle = 'rgba(2,6,8,.75)'; hx.beginPath(); hx.arc(X, Y - 8, 15, 0, NG.TAU); hx.stroke(); hx.lineWidth = 4; hx.strokeStyle = g.meter > .6 ? '#ff5a36' : '#ffb35c'; hx.beginPath(); hx.arc(X, Y - 8, 15, -1.57, -1.57 + NG.TAU * Math.min(1, g.meter)); hx.stroke(); if (!cam) text('?', X, Y - 1, 20, '#ffd9a0'); } else if (!cam && g.state !== 'patrol') text('?', X, Y, 28, '#ffb35c');
    }
    if (S.boss) { const b = S.boss; for (let i = 0; i < 3; i++) { hx.fillStyle = i < b.hp ? '#ff5a36' : 'rgba(143,166,163,.3)'; hx.fillRect(w / 2 - 92 + i * 64, 26, 56, 9); } text('ZERO', w / 2, 56, 15, '#ffd9cf'); if (b.meter > .02) { const q = G.project(p.x, 2, p.z); hx.lineWidth = 5; hx.strokeStyle = '#ff5a36'; hx.beginPath(); hx.arc(q[0], q[1], 17, -1.57, -1.57 + NG.TAU * b.meter); hx.stroke(); } }
    if (S.echo) { const q = G.project(S.echo.x, 2.3, S.echo.z); if (on(q)) text('YOU −11s', q[0], q[1], 13, '#ff8f8f'); }
    const y = G.project(p.x, 2.35, p.z); if (y) { if (S.hushable) text((mode === 'touch' ? '' : `[${KEYS[mode].ACT}] `) + 'HUSH', y[0], y[1], 17, '#5ff0dd'); else if (S.pigeon && !S.pigeon.met && Math.hypot(S.pigeon.x - p.x, S.pigeon.z - p.z) < 1.5) text((mode === 'touch' ? '' : `[${KEYS[mode].ACT}] `) + 'REPORT TO PIGEON', y[0], y[1], 15, '#ffb35c'); }
    /* where to go, when it is off the glass */
    const goals = S.reels < S.need ? S.items.filter(i => i.kind === 'reel' && !i.got) : S.exit ? [S.exit] : []; for (const g of goals) { const q = G.project(g.x, .6, g.z); if (!q) continue; if (q[0] > 30 && q[0] < w - 30 && q[1] > 70 && q[1] < h - 130) { if (g === S.exit) text('EXIT', q[0], q[1] - 34, 14, '#6fe'); continue; } const cx = w / 2, cy = h / 2, a = Math.atan2(q[1] - cy, q[0] - cx), k = Math.min((w / 2 - 40) / Math.abs(Math.cos(a) || .001), (h / 2 - 130) / Math.abs(Math.sin(a) || .001)); const x = cx + Math.cos(a) * k, z = cy + Math.sin(a) * k; hx.save(); hx.translate(x, z); hx.rotate(a); hx.fillStyle = g === S.exit ? '#5ff0dd' : '#ff5a36'; hx.globalAlpha = .75; hx.beginPath(); hx.moveTo(12, 0); hx.lineTo(-7, 8); hx.lineTo(-7, -8); hx.fill(); hx.restore(); }
  }
  function tuner(S, t) {
    const [w, h] = fit(tun, tx), B = NG.BAND, X = (f) => (f - B.lo) / (B.hi - B.lo) * w, top = Math.round(h * .56); tx.clearRect(0, 0, w, h); const devs = [...S.visibleDevices(), ...(S.station ? [S.station] : [])], N = 150, e = new Float32Array(N);
    for (let i = 0; i < N; i++) { const f = B.lo + (i + .5) / N * (B.hi - B.lo); let v = .05 + Math.random() * .07; for (const d of devs) { const o = f - d.f; v += S.strength(d) * Math.exp(-o * o * 14) * (.75 + .25 * Math.sin(t * (d.kind === 'door' ? 3 : 11) + d.f * 5)); } e[i] = v; }
    tx.fillStyle = 'rgba(95,240,221,.75)'; for (let i = 0; i < N; i++) { const v = Math.min(1, e[i]) * (top - 12); tx.fillRect(i / N * w, top - v, w / N - .8, v); }
    for (const d of devs) { const s = S.strength(d); if (s < .06) continue; tx.fillStyle = TINT[d.kind]; tx.globalAlpha = .4 + .6 * s; const x = X(d.f); tx.fillRect(x - 3, 2, 6, 5); tx.globalAlpha = 1; }
    if (!fall) { fall = document.createElement('canvas'); fall.width = N; fall.height = 26; } if (t - fallT > .07) { fallT = t; const g = fall.getContext('2d'); g.drawImage(fall, 0, 1); for (let i = 0; i < N; i++) { const v = Math.min(1, e[i]); g.fillStyle = `rgb(${v * 120 | 0},${20 + v * 220 | 0},${26 + v * 190 | 0})`; g.fillRect(i, 0, 1, 1); } }
    tx.imageSmoothingEnabled = false; tx.drawImage(fall, 0, top + 1, w, h - top - 1); const x = X(S.f); tx.fillStyle = 'rgba(255,179,92,.16)'; tx.fillRect(x - w * B.lock / 30, 0, w * B.lock / 15, h); tx.fillStyle = '#ffb35c'; tx.fillRect(x - 1, 0, 2, h); tx.font = 'bold 13px ui-monospace,Consolas,monospace'; tx.textAlign = x > w - 74 ? 'right' : 'left'; tx.fillStyle = '#ffb35c'; tx.fillText(S.f.toFixed(1), x + (x > w - 74 ? -7 : 7), top - 6 > 14 ? 20 : 12);
  }
  const DIG = { 0: 'ZERO', 1: 'ONE', 2: 'TWO', 3: 'THREE', 4: 'FOUR', 5: 'FIVE', 6: 'SIX', 7: 'SEVEN', 8: 'EIGHT', 9: 'NINER', '.': 'POINT' }; let lastL = '';
  const put = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  function readout(S) {
    const lk = S.lock; let name = '— — —', chat = '', verb = '';
    if (lk) { name = lk.kind === 'term' ? (S.lockT < .9 ? 'LISTENING…' : lk.voice ? 'ZERO IS HERE' : 'DEAD AIR') : lk.label;
      if (lk.kind === 'guard') { const c = NG.CHAT[lk.label] || []; chat = lk.stun > 0 ? '(screaming, but in a headset way)' : lk.state === 'chase' ? '“Contact! It is a person! Or a box!”' : S.lockT > .6 && c.length ? `“${c[Math.floor((S.lockT + lk.f) / 4.5) % c.length]}”` : ''; }
      if (lk.kind === 'station') { const d = [...S.L.code.toFixed(1)].map(c => DIG[c]); const n = Math.floor(S.lockT / .8) % (d.length + 2); chat = n >= d.length ? '…I say again…' : d.slice(0, n + 1).join(' · '); }
      verb = lk.kind === 'station' ? '' : lk.kind === 'term' && !lk.voice ? '' : `{KEY} ${VERB[lk.kind]}`; }
    put('lockname', name); put('chat', chat); if (verb !== lastL) { lastL = verb; say($('verb'), verb); }
    $('play').className = S.alert; put('alarm', S.alert === 'calm' ? 'QUIET' : S.alert === 'alert' ? 'ALERT' : 'CAUTION'); put('clock', S.limit ? NG.time(S.limit) : NG.time(S.t));
    const tr = $('trace'); tr.style.width = S.trace + '%'; tr.classList.toggle('hot', S.trace > 70); [...$('cells').children].forEach((q, i) => q.classList.toggle('on', i < S.battery));
    put('goal', S.boss ? 'Find the carrier with a voice. Key it at the terminal.' : S.L.storm ? 'Reach the gantry before the deck closes.' : S.need ? (S.reels < S.need ? `Recover control reels: ${S.reels} of ${S.need}` : 'Reels recovered. Get to the exit.') : 'Reach the green light.'); $('t-act').hidden = !(S.hushable || (S.pigeon && !S.pigeon.met && Math.hypot(S.pigeon.x - S.player.x, S.pigeon.z - S.player.z) < 1.5));
  }
  return { $, mk, say, hint, bark, clear, call, card, back, settings, controls, tapes, marks, tuner, readout, scope, talking: 0, skip() { if (skip) { skip(); return true; } return false; }, get mode() { return mode; }, set mode(v) { if (mode !== v) { mode = v; lastL = ''; $('touch').hidden = v !== 'touch'; document.body.classList.toggle('touching', v === 'touch'); } }, reflect() { $('touch').hidden = mode !== 'touch'; document.body.classList.toggle('touching', mode === 'touch'); } };
})();
