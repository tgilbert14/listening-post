(() => {
  const $ = (i) => document.getElementById(i), el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; };
  document.documentElement.style.setProperty('--cast', `url("${LP.CAST}")`); document.body.classList.add('cover');
  const A = LP.makeSound(), R = LP.makeRoom($); let S = LP.makeShift(), on = false, t = 0, last = 0, shown = '', calls = [], calling = null, warp = false, guest = 0, touched = 0, sheet = '', turnTo = null; LP.now = () => S;
  const keys = new Set(), card = [], WHO = ['Vesper', 'Raven', 'Command'];
  /* ---- the phone ---- */
  function ring() { if (calling || !calls.length) return; calling = calls.shift(); $('phone').hidden = false; $('phone').querySelector('i').style.backgroundPosition = ['0 0', '100% 0', '0 100%'][calling.who]; $('phone').querySelector('b').textContent = WHO[calling.who]; $('phone').querySelector('span').textContent = calling.text; $('hang').textContent = calling.next || 'Hang up'; A.play('ring'); calling.left = calling.hold ? 1e9 : 5 + calling.text.length * .06; }
  function hang() { const c = calling; calling = null; $('phone').hidden = true; A.play('click'); c?.then?.(); ring(); }
  const phone = (who, text, o = {}) => { calls.push({ who, text, ...o }); ring(); };
  $('hang').onclick = hang;
  /* ---- papers ---- */
  const P = {
    Orders: (b) => { b.append(el('h2', '', 'Standing orders, Skerry Nine')); LP.ORDERS.forEach((x, i) => b.append(el('p', '', `${i + 1}. ${x}`))); b.append(el('p', '', 'Signed, Zero.')); },
    Register: (b) => { b.append(el('h2', '', 'Register of vessels')); const T = el('table'); for (const [n, k, c, w, s] of LP.REGISTER) { const r = el('tr'), q = el('td'); q.append(el('b', '', n), el('br'), document.createTextNode(`${k}, crew of ${c}`)); r.append(q, el('td', '', w), el('td', /Lost/.test(s) ? 'lost' : '', s)); T.append(r); } b.append(T); },
    'Numbers card': (b) => { b.append(el('h2', '', 'Card found under the set')); const u = el('ul', 'codes'); u.style.padding = 0; for (const [k, v] of Object.entries(LP.CODE)) { const l = el('li'); l.append(el('b', '', k), document.createTextNode(v)); u.append(l); } b.append(u); },
    Notebook: (b) => { b.append(el('h2', '', 'Marlow, his book')); for (const [d, x] of LP.MARLOW) { b.append(el('b', '', d), el('p', 'hand', x)); } },
    Tonight: (b) => { b.append(el('h2', '', 'Heard tonight')); const q = S.sigs.filter(s => s.heard.length); if (!q.length) b.append(el('p', '', 'Nothing yet.')); for (const s of q) { b.append(el('b', '', `${s.f} kHz, ${typeof s.bearing === 'number' ? 'bearing ' + s.bearing + '°' : s.bearing === null ? 'no bearing' : 'bearing not taken'}`)); b.append(el('p', '', s.heard.join(' '))); } } };
  function open(k) { sheet = sheet === k ? '' : k; $('sheet').hidden = !sheet; for (const b of $('papers').children) b.setAttribute('aria-expanded', b.textContent === sheet); if (sheet) { const b = $('sheetbody'); b.textContent = ''; P[k](b); $('sheet').scrollTop = 0; } A.play('paper'); }
  for (const k in P) { const b = el('button', '', k); b.type = 'button'; b.setAttribute('aria-expanded', 'false'); b.onclick = () => open(k); $('papers').append(b); } $('shut').onclick = () => sheet && open(sheet);
  /* ---- the slip: one message, and what you do about it ---- */
  function slip() {
    const s = S.best(), key = s ? [s.id, s.heard.length, s.bearing, s.said, s.told, s.sent, S.boat.state].join() : 'none' + S.live().filter(q => !q.heard.length).length; if (key === shown) return; const was = shown.split(',')[0]; shown = key; const H = $('heard'), B = $('acts'); H.textContent = B.textContent = '';
    if (!s) { const n = S.live().filter(q => q.heard.length < 2).length; $('who').textContent = 'Nothing here but static'; $('bear').className = ''; $('bear').textContent = n ? 'There is a bright line on the glass. Tune to it.' : 'Dead air. Read something, or let time pass.'; return; }
    $('who').textContent = s.heard.length ? s.say : 'Somebody is there'; const b = $('bear'); b.className = s.bearing === undefined ? '' : 'fix'; b.textContent = s.bearing === undefined ? 'Turn the loop until the voice is loudest.' : s.bearing === null ? 'No bearing. It is just as loud whichever way you turn.' : `Bearing ${s.bearing}°, toward ${LP.PLACES.find(q => LP.gap(q[1], s.bearing) < 3)[0]}.`;
    for (const x of s.heard) H.append(el('li', '', x)); if (was !== s.id) $('slip').scrollTop = 0; else H.lastChild?.scrollIntoView({ block: 'nearest' });
    const act = (label, f, c = '', off) => { const q = el('button', c, label); q.type = 'button'; q.disabled = !!off; q.onclick = () => { touched = t; f(); shown = ''; slip(); }; B.append(q); };
    if (s.heard.length && s.opts && !s.said) s.opts.forEach(([x], k) => act(`“${x}”`, () => S.answer(s, k)));
    if (s.id === 'self' && s.heard.length > 1) act('Switch the set off', () => S.off(), 'boat');
    if (s.heard.length > 1 && !['num', 'music', 'you'].includes(s.v) && s.id !== 'constance') { const c = S.boat.state; act(s.sent ? 'Lifeboat sent' : c === 'in' ? 'Send the lifeboat' : c === 'lost' ? 'There is no lifeboat' : `Lifeboat out until ${LP.clock(S.boat.back)}`, () => S.launch(s), 'boat', s.sent || c !== 'in'); }
    if (s.heard.length > 1) act(s.told ? 'Reported' : 'Report to Command', () => S.report(s), '', s.told);
  }
  /* ---- the door ---- */
  function door() {
    const d = S.door, b = $('door').querySelector('div'); if (!d) { $('door').hidden = true; return; } $('door').hidden = false; b.textContent = '';
    $('doortext').textContent = d.asked ? d.four ? '“Three,” says a man. “Four,” says someone behind him, in the same voice.' : '“One,” it says. Then, after a while: “How many are in there?”' : d.four ? 'Three knocks. “We’re off the Heron. The boat put us ashore. It’s bitter out here. Can we come in?”' : 'Three knocks. There has been no boat. “We’re off the Heron,” someone says. “We walked.”';
    for (const [x, k] of [['Open the door', 'open'], ...(d.asked ? [] : [['“How many of you?”', 'ask']]), [d.four ? 'Send them to the boathouse stove' : 'Say nothing', 'shut']]) { const q = el('button', '', x); q.type = 'button'; q.onclick = () => { S.knock(k); door(); }; b.append(q); }
  }
  function dawn() {
    on = false; A.hear(S, 0, false); if (S.flags.off) A.play('off'); for (const i of ['sheet', 'phone', 'door']) $(i).hidden = true; calls = []; calling = null; const m = S.morning(), D = $('dawn').firstElementChild; D.textContent = '';
    D.append(el('h1', '', m.lost ? m.saved ? `${m.saved} saved. ${m.lost} lost.` : `${m.lost} lost.` : 'Everyone came home.')); const u = el('ol'); m.lines.forEach(([k, x], i) => { const l = el('li', '', x); l.dataset.k = k; l.style.animationDelay = .5 + i * .9 + 's'; u.append(l); }); D.append(u);
    if (m.missed.length) D.append(el('p', 'last', `You never heard: ${m.missed.join(', ').toLowerCase()}.`)); const own = S.log.find(q => !/^Reported/.test(q[1])); D.append(el('p', 'last', `Marlow’s notebook has a new page. It is tomorrow’s date, and your handwriting. It says: “${own ? LP.clock(own[0]) + '. ' + own[1].replace(/[“”]/g, '’') + '. Do it again.' : 'Next time, answer.'}”`));
    const b = el('button', '', 'Work the night again'); b.type = 'button'; b.onclick = () => { $('dawn').hidden = true; begin(true); }; D.append(b); setTimeout(() => { $('dawn').hidden = false; $('dawn').scrollTop = 0; b.focus({ preventScroll: true }); }, LP.test ? 0 : 1500);
  }
  function begin(again) {
    A.init(); S = LP.makeShift(); shown = ''; guest = 0; warp = false; $('cover').hidden = true; $('top').hidden = $('desk').hidden = false; document.body.classList.remove('cover'); const go = () => { on = true; };
    if (again) { phone(0, 'You found the kettle, then. Have we done this before?', { hold: 1, next: 'Start the shift', then: go }); return; } LP.INTRO.forEach(([w, x], i) => phone(w, x, { hold: 1, next: i < 3 ? 'Go on' : 'Start the shift', then: i === 3 ? go : null }));
  }
  $('begin').onclick = () => begin(); $('pass').onclick = () => { warp = !warp; A.play('click'); }; $('mute').onclick = () => { const m = A.mute(); $('mute').textContent = m ? 'Unmute' : 'Mute'; $('mute').setAttribute('aria-pressed', m); };
  /* ---- hands ---- */
  const tune = (f) => { S.f = Math.max(6600, Math.min(6700, f)); touched = t; warp = false; };
  const drag = (n, f) => { let p = null; n.addEventListener('pointerdown', (e) => { p = [e.clientX, e.clientY]; n.setPointerCapture(e.pointerId); f(e, 0, 1); }); n.addEventListener('pointermove', (e) => { if (p) { f(e, e.clientX - p[0], 0); p = [e.clientX, e.clientY]; } }); for (const k of ['pointerup', 'pointercancel']) n.addEventListener(k, () => { p = null; }); };
  drag($('fall'), (e) => { const r = $('fall').getBoundingClientRect(); tune(6600 + (e.clientX - r.left) / r.width * 100); }); drag($('dial'), (e, d) => tune(S.f - d * .045));
  const wheel = (e) => { e.preventDefault(); tune(S.f + Math.sign(e.deltaY || e.deltaX) * .35); }; for (const i of ['fall', 'dial']) $(i).addEventListener('wheel', wheel, { passive: false });
  drag($('map'), (e) => { const r = $('map').getBoundingClientRect(); turnTo = Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 180 / Math.PI; }); $('map').addEventListener('wheel', (e) => { e.preventDefault(); turnTo = null; S.turn(S.loop + Math.sign(e.deltaY) * 5); }, { passive: false });
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === 'escape' && sheet) open(sheet); if (['arrowleft', 'arrowright', 'a', 'd'].includes(k) && on) { e.preventDefault(); keys.add(k); } if (k === 'm') $('mute').click(); }); addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
  const mash = (x, c) => c > .8 ? x : [...x].map((q, i) => q === ' ' || Math.random() < c * 1.15 ? q : '·-~/\\ ,'[Math.floor(Math.random() * 7)]).join(''); let mt = 0;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; t += dt;
    if (on) {
      const k = (keys.has('arrowright') ? 1 : 0) - (keys.has('arrowleft') ? 1 : 0); if (k) tune(S.f + k * dt * 9); const q = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0); if (q) { turnTo = null; S.turn(S.loop + q * dt * 80); } if (turnTo !== null) { const d = ((turnTo - S.loop) % 360 + 540) % 360 - 180; S.turn(S.loop + Math.max(-dt * 260, Math.min(dt * 260, d))); if (Math.abs(d) < .5) turnTo = null; }
      const s = S.best(); if (s && t - touched > .25) S.f += (s.f - S.f) * Math.min(1, dt * 4); /* a kind dial settles on what you were reaching for */
      let n = warp ? 12 : 1; while (n-- && !S.over) { S.step(dt); if (S.ev.some(e => ['new', 'knock', 'phone'].includes(e.type))) { warp = false; break; } }
      for (const e of S.ev.splice(0)) { if (e.type === 'phone') phone(e.who, e.text); else if (e.type === 'heard') A.play('ink'); else if (e.type === 'bearing') A.play(e.s.bear === null ? 'dread' : 'fix'); else if (e.type === 'launch') A.play('launch'); else if (e.type === 'knock') { A.play('knock'); door(); } else if (e.type === 'asked') door(); else if (e.type === 'door') { door(); A.play(e.k === 'open' ? 'dread' : 'click'); } else if (e.type === 'over') { dawn(); break; } }
      if (calling && (calling.left -= dt) < 0) hang(); if (S.flags.letIn || S.flags.voice) guest = Math.min(1, guest + dt * .05); if (!S.quiet()) warp = false; $('pass').hidden = !S.quiet(); $('pass').textContent = warp ? 'Passing…' : 'Let time pass';
      const c = s ? S.clarity(s) : 0; if ((mt -= dt) < 0) { mt = .07; const x = s ? S.line(s) : ''; $('live').textContent = s && c > .12 ? mash(x.slice(0, Math.ceil(x.length * Math.min(1, s.lt / (S.length(s) - .9)))), c) : ''; } $('clock').textContent = LP.clock(S.t); const b = S.boat; $('boat').textContent = b.state === 'in' ? 'Lifeboat in harbour' : b.state === 'lost' ? 'Lifeboat not answering' : `Lifeboat out, back ${LP.clock(b.back)}`;
      if (on) slip();
    } else if (!$('desk').hidden) slip();
    $('freq').textContent = S.f.toFixed(1); $('dial').style.setProperty('--roll', -S.f * 22 % 9 + 'px'); $('loopread').textContent = `Loop at ${String(Math.round(S.loop) % 360).padStart(3, '0')}°`; $('fall').setAttribute('aria-valuenow', S.f.toFixed(1)); $('map').setAttribute('aria-valuenow', Math.round(S.loop));
    A.hear(S, dt, on); R.draw(S, t, dt, on, { cover: document.body.classList.contains('cover'), guest, lampman: S.t > 190 && S.t < 230, thunder: () => setTimeout(() => A.play('thunder'), 1200) });
  }
  requestAnimationFrame(frame);
})();
