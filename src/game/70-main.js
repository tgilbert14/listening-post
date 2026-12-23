/* NIGHT GLASS — the operation. Input, the frame, and the campaign. */
(() => {
  const U = NG.ui, A = NG.audio, $ = U.$, glass = $('glass');
  const save = Object.assign({ sector: 0, tapes: [], grades: {}, endings: [], flags: {}, hush: 0, box: 0, leave: 0, runs: 0, daily: {} }, NG.store.get('save', {}));
  const keep = () => NG.store.set('save', save);
  A.restore();
  let G; try { G = NG.makeGL(glass); } catch (e) { console.error(e); }
  if (!G) { U.card('NO GLASS', (b) => b.append(U.mk('p', '', 'This game draws with WebGL2, and this browser does not have it switched on. The receiver still works.')), [['Open the receiver', 1]]).then(() => { location.href = 'receiver.html'; }); return; }
  glass.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 600); });
  const scene = NG.makeScene(G); let S = null, state = 'title', view = { title: 1 }, done = null, acc = 0, last = 0, t = 0, over = 0, slow = 0;

  /* ---- hands ---- */
  const down = new Set(), I = { seek: 0, key: false, act: false, box: false, tuneTo: 0 }; let held = { q: 0, e: 0 }, stick = null, drag = false, padWas = [];
  const playing = () => state === 'play' && $('card').hidden && $('call').hidden;
  const map = { ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd' }, norm = (e) => map[e.key] || (e.key === 'Shift' || e.key === 'Control' ? 'creep' : e.key.toLowerCase());
  const focusables = () => { const r = !$('card').hidden ? $('card') : !$('call').hidden ? $('call') : state === 'title' ? $('title') : null; return r ? [...r.querySelectorAll('button, a, input')].filter(e => e.offsetParent) : []; };
  const roam = (n) => { const f = focusables(); if (!f.length) return; const i = f.indexOf(document.activeElement); f[(i + n + f.length) % f.length].focus(); };
  addEventListener('keydown', (e) => {
    A.init(); if (e.metaKey || e.altKey || (e.ctrlKey && e.key !== 'Control')) return; const k = norm(e); U.mode = 'keys';
    if (k === 'm' && !e.repeat) { U.hint(A.toggle() ? 'Sound on.' : 'Sound off.', 1.5); return; }
    if (k === 'escape' || (k === 'p' && playing())) { e.preventDefault(); if (playing()) pause(); else U.back() || U.skip(); return; }
    if (!playing()) { if (e.key === 'Tab') { const f = focusables(); if (f.length) { const i = f.indexOf(document.activeElement); if ((e.shiftKey && i <= 0) || (!e.shiftKey && i === f.length - 1)) { e.preventDefault(); roam(e.shiftKey ? -1 : 1); } } return; } if (e.target.type === 'range' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return; if (k === 'w' || k === 's') { e.preventDefault(); roam(k === 'w' ? -1 : 1); } return; }
    if (e.key === 'Tab') return; if (e.repeat) { e.preventDefault(); return; } down.add(k); if (k === 'q' || k === 'e') held[k] = t;
    if (k === ' ') I.key = true; else if (k === 'f' || k === 'enter') I.act = true; else if (k === 'b' || k === 'c') I.box = true; else if (!'wasdqe'.includes(k) && k !== 'creep') return; e.preventDefault();
  });
  addEventListener('keyup', (e) => { const k = norm(e); if (down.delete(k) && (k === 'q' || k === 'e') && t - held[k] < .22) I.seek = k === 'q' ? -1 : 1; });
  addEventListener('blur', () => { down.clear(); stick = null; if (playing() && !NG.test) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save.leave++; keep(); if (playing() && !NG.test) pause(); } });
  addEventListener('contextmenu', (e) => { if (state === 'play') e.preventDefault(); });
  addEventListener('pointerdown', () => A.init(), { capture: true });
  const pickDevice = (x, y) => { let best = null, bd = 46; for (const d of S.visibleDevices()) for (const h of [.3, 1.2, 2]) { const q = G.project(d.x, h, d.z); if (!q) continue; const r = Math.hypot(q[0] - x, q[1] - y); if (r < bd) { bd = r; best = d; } } return best; };
  glass.addEventListener('pointerdown', (e) => {
    if (!playing()) return; e.preventDefault(); U.mode = e.pointerType === 'mouse' ? 'keys' : 'touch'; const d = pickDevice(e.clientX, e.clientY);
    if (d) { if (S.lock === d && S.strength(d) > .05) I.key = true; else I.tuneTo = d.f; return; }
    if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .55 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; glass.setPointerCapture(e.pointerId); const s = $('stick').style; s.left = e.clientX - 62 + 'px'; s.top = e.clientY - 62 + 'px'; s.bottom = 'auto'; }
  });
  glass.addEventListener('pointermove', (e) => { if (!stick || e.pointerId !== stick.id) return; const dx = (e.clientX - stick.x) / 56, dy = (e.clientY - stick.y) / 56, m = Math.max(1, Math.hypot(dx, dy)); stick.dx = dx / m; stick.dy = dy / m; $('stick').firstElementChild.style.transform = `translate(${stick.dx * 42}px,${stick.dy * 42}px)`; });
  const lift = (e) => { if (stick && e.pointerId === stick.id) { stick = null; $('stick').firstElementChild.style.transform = ''; const s = $('stick').style; s.left = s.top = s.bottom = ''; } }; glass.addEventListener('pointerup', lift); glass.addEventListener('pointercancel', lift);
  glass.addEventListener('wheel', (e) => { if (!playing()) return; e.preventDefault(); I.tuneTo = NG.clamp((I.tuneTo || S.f) + NG.clamp(e.deltaY, -60, 60) * -.004, 140, 170); }, { passive: false });
  const dial = (e) => { const r = $('tuner').getBoundingClientRect(); I.tuneTo = NG.clamp(140 + (e.clientX - r.left) / r.width * 30, 140, 170); };
  $('tuner').addEventListener('pointerdown', (e) => { if (!playing()) return; drag = true; $('tuner').setPointerCapture(e.pointerId); dial(e); }); $('tuner').addEventListener('pointermove', (e) => { if (drag) dial(e); }); for (const n of ['pointerup', 'pointercancel']) $('tuner').addEventListener(n, () => { drag = false; });
  $('touch').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-t]'); if (!b || !playing()) return; e.preventDefault(); const k = b.dataset.t; if (k === 'prev') I.seek = -1; else if (k === 'next') I.seek = 1; else I[k] = true; navigator.vibrate?.(8); });
  $('pausebtn').onclick = () => { if (playing()) pause(); };
  function pad() {
    const g = [...(navigator.getGamepads?.() || [])].find(q => q && q.connected); if (!g) return null; const b = g.buttons.map(q => q.pressed || q.value > .4), hit = (i) => b[i] && !padWas[i], x = Math.abs(g.axes[0]) > .16 ? g.axes[0] : 0, z = Math.abs(g.axes[1]) > .16 ? g.axes[1] : 0, any = b.some(Boolean) || x || z; if (any) U.mode = 'pad'; let r = null;
    if (playing()) { if (hit(0)) I.key = true; if (hit(2)) I.act = true; if (hit(3)) I.box = true; if (hit(4)) I.seek = -1; if (hit(5)) I.seek = 1; if (hit(9)) pause(); r = { x, z, creep: b[7] || b[6], tune: (b[15] ? 1 : 0) - (b[14] ? 1 : 0) }; } else { if (hit(12)) roam(-1); if (hit(13)) roam(1); if (hit(0)) { A.init(); if (!focusables().includes(document.activeElement)) roam(1); document.activeElement?.click(); } if (hit(1) || hit(9)) U.back(); } padWas = b; return r;
  }
  function gather(P) {
    const o = { mx: (down.has('d') ? 1 : 0) - (down.has('a') ? 1 : 0), mz: (down.has('s') ? 1 : 0) - (down.has('w') ? 1 : 0), creep: down.has('creep'), tune: 0, seek: I.seek, key: I.key, act: I.act, box: I.box, tuneTo: I.tuneTo };
    if (down.has('q') && t - held.q > .22) o.tune = -1; if (down.has('e') && t - held.e > .22) o.tune = 1; if (stick) { o.mx = stick.dx; o.mz = stick.dy; } if (P) { if (P.x || P.z) { o.mx = P.x; o.mz = P.z; } o.creep ||= P.creep; o.tune ||= P.tune; } I.seek = 0; I.key = I.act = I.box = false; I.tuneTo = 0; return o;
  }

  /* ---- what the simulation says happened ---- */
  const any = (a) => a[Math.floor(Math.random() * a.length)], px = (o) => (o.x - scene.cam.x) / 9;
  function react() {
    for (const e of S.events.splice(0)) {
      const b = NG.BARKS[e.type]; if (b && (e.type !== 'hush' || Math.random() < .5) && (e.type !== 'shrug' || e.lure === 'box') && (e.type !== 'splat' || Math.random() < .5)) U.bark(b[0], any(b[1]));
      const o = e.g || e.c || e.e || e.d;
      switch (e.type) {
        case 'step': A.play('step', e); break; case 'noise': scene.ring(e.x, e.z, e.r > 20 ? 20 : e.r, e.kind === 'step' ? .3 : .8, e.kind === 'step' ? .55 : 1); break;
        case 'key': A.play('key'); scene.ring(S.player.x, S.player.z, 1.5, .9, .4); if (o.kind === 'guard') { A.play('screech', e, px(o)); scene.burst(o.x, 1.8, o.z, [.4, 1, .95], 22); scene.kick(.5); } if (o.kind === 'cam') { A.play('loop'); scene.burst(o.x, 2, o.z, [.4, 1, .95], 14); } if (o.kind === 'speaker') A.play('squeal', e, px(o)); if (o.kind === 'ear') { A.play('ear', e, px(o)); scene.burst(o.x, 1.3, o.z, [.4, 1, .95], 22); } break;
        case 'dead': A.play('dead'); U.hint(e.why, 1.6); break; case 'door': A.play('door', e, px(e)); scene.kick(.4); break; case 'huh': A.play('huh', e, px(o)); break;
        case 'alert': A.play('alert'); scene.kick(1, .5); break; case 'bolt': A.play('bolt'); if (!S.saidBolt && !S.L.storm) { S.saidBolt = 1; U.hint('Thunder. Nobody can hear you for three seconds. Run.', 3); } break;
        case 'pick': A.play('pick'); scene.burst(e.it.x, .7, e.it.z, [1, .75, .35], 14); if (e.it.kind === 'tape') { if (!save.tapes.includes(e.it.id)) save.tapes.push(e.it.id); keep(); U.hint(`Tape: ${NG.TAPES[e.it.id][0]}. ${NG.TAPES[e.it.id][1]}`, 10); } if (e.it.kind === 'reel') U.hint(S.reels < S.need ? `Control reel ${S.reels} of ${S.need}.` : 'That is all of them. The exit is live.', 3); break;
        case 'break': A.play('break'); scene.kick(1.3, .9); navigator.vibrate?.(120); break; case 'strike': A.play('strike'); scene.kick(1.6, 1.4); scene.burst(S.boss.x, 3, S.boss.z + 1.6, [1, .3, .15], 50); scene.burst(e.d.x, 2.5, e.d.z, [1, .8, .4], 40); break; case 'hush': A.play('hush', e, px(o)); scene.burst(o.x, 1.2, o.z, [.6, .8, 1], 8); break;
        case 'splat': A.play('splat', e, px(o)); scene.burst(o.x, 2, o.z, [1, 1, .95], 26); break; case 'earhit': A.play('ear', e, px(o)); break; case 'echo': A.play('echo'); scene.kick(.4, 1); break; case 'hint': if (!(S.L.id === 'deck' && NG.quiet)) U.hint(e.t); break;
        case 'box': A.play('box'); A.muffle(e.on); break; case 'caught': over = { how: e.how.kind === 'guard' ? 'guard' : e.how }; A.play('caught'); scene.kick(1.5, 1.2); break; case 'won': over = { won: 1 }; if (!S.boss) A.play('won'); break;
        default: A.play(e.type, e, o ? px(o) : undefined);
      }
    }
  }

  /* ---- the frame ---- */
  function frame(now) {
    requestAnimationFrame(frame); const raw = (now - last) / 1000 || .016; last = now; const dt = Math.min(.05, raw); t += dt;
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.max(2, Math.round(innerWidth * d)), h = Math.max(2, Math.round(innerHeight * d)); if (glass.width !== w || glass.height !== h) { glass.width = w; glass.height = h; }
    const P = pad();
    if (S && playing() && !NG.hold) {
      acc += dt; /* taps are only spent on a frame that steps */ let first = acc > 1 / 60 ? gather(P) : null; while (acc > 1 / 60 && !over) { S.step(1 / 60, first); acc -= 1 / 60; if (first.key || first.act || first.box || first.seek || first.tuneTo) first = { ...first, key: false, act: false, box: false, seek: 0, tuneTo: 0 }; }
      react(); A.mood(S.alert === 'alert' || S.L.storm ? 2 : S.alert === 'caution' || S.boss || S.echo ? 1 : 0, root); if (over && done) { const o = over, f = done; done = null; state = 'end'; setTimeout(() => f(o), o.won ? 700 : 1100); }
      U.readout(S); U.tuner(S, t);
    } else if (state === 'title' && S) { S.player.inv = 9; S.step(dt, {}); S.events.length = 0; }
    view.desat = over && !over.won ? .85 : 0; view.talk = !$('call').hidden; scene.draw(dt, view); U.marks(state === 'title' || view.talk ? null : S, G, t); if (view.talk) U.scope(t); A.radio(playing() ? S : null);
    /* a struggling machine gets a coarser lens, not a slower game */
    if (state === 'play' && raw < 1) { slow += raw > .024 ? Math.min(8, raw * 60) : -1.5; slow = Math.max(0, slow); if (slow > 120 && NG.res > .5) { NG.res -= .2; slow = 0; } }
  }

  /* ---- the campaign ---- */
  let root = 38; const wait = (ms) => new Promise(r => setTimeout(r, NG.test ? 0 : ms)), fade = async (v) => { $('fade').classList.toggle('on', v); await wait(360); };
  const ctx = () => ({ ...save.flags, runs: save.runs, hush: save.hush, box: save.box, leave: save.leave, w: innerWidth, h: innerHeight });
  function mount(L, opt = {}) { S = NG.sim = NG.makeSim(L, { difficulty: NG.settings.difficulty, ...opt }); over = 0; acc = 0; scene.load(S); root = { deck: 38, coolant: 36, quiet: 41, archive: 35, zero: 34, exfil: 38 }[L.id] || 37; A.rain(!!L.rain); A.muffle(false); $('sector').textContent = L.name; U.clear(); }
  /* play one floor until it ends one way or the other */
  async function run(L, opt, talk) {
    await fade(true); $('title').hidden = true; view = {}; mount(L, opt); state = 'brief'; A.mood(0, root); await fade(false); let ans; if (talk) ans = await U.call(talk);
    for (;;) {
      $('play').hidden = false; U.reflect(); down.clear(); scene.intro(); state = 'play'; glass.focus({ preventScroll: true });
      const r = await new Promise(f => { done = f; }); $('play').hidden = true; if (r.quit) return r; if (r.won) return { won: 1, ans };
      if (!r.retry) { const v = await U.card(r.how === 'time' ? 'TOO LATE' : 'CAUGHT', (b) => b.append(U.mk('p', '', any(NG.CAUGHT[r.how] || NG.CAUGHT.guard))), [['Try again', 1, 1], ['Leave', 0]], { lose: true }); if (!v) return { quit: 1 }; }
      await fade(true); mount(L, opt); state = 'brief'; await fade(false);
    }
  }
  async function pause() {
    if (state !== 'play') return; down.clear(); stick = null; state = 'pause'; A.play('close');
    for (;;) { const v = await U.card('PAUSED', (b) => b.append(U.mk('p', '', 'The guards have agreed to wait.')), [['Resume', 1, 1], ['Restart sector', 2], ['Controls', 3], ['Settings', 4], ['Leave', 5]], { esc: 1 }); if (v === 3) await U.controls(); else if (v === 4) await U.settings(); else { state = 'play'; if (v === 2 && done) { const f = done; done = null; f({ retry: 1 }); } if (v === 5 && done) { const f = done; done = null; f({ quit: 1 }); } glass.focus({ preventScroll: true }); return; } }
  }
  function sheet(b, S2) { const g = S2.grade(), s = S2.stats, d = U.mk('div', 'score'), l = U.mk('dl'); d.append(U.mk('b', '', g.letter), l); for (const [k, v] of [['Score', g.score], ['Time', `${NG.time(S2.t)} (par ${NG.time(S2.L.par)})`], ['Alerts', s.alerts], ['Hushed', s.hush], ['Mic keyed', s.keys], ['Tapes', `${s.tapes} of ${S2.items.filter(i => i.kind === 'tape').length}`], ['Pigeon', s.pigeon ? 'Reported to' : S2.pigeon ? 'Not consulted' : 'Airborne']]) { const r = U.mk('div'); r.append(U.mk('dt', '', k), U.mk('dd', '', String(v))); l.append(r); } b.append(d); return g; }
  async function sector(i) {
    const L = NG.LEVELS[i]; save.last = i; keep(); const talk = NG.STORY[L.id](ctx());
    const r = await run(L, L.storm ? { pigeon: save.flags.end === 'PIGEON', bonusTime: save.flags.end === 'TRANSMIT' ? 5 : save.flags.end === 'BURN' ? -8 : 0 } : {}, talk); if (r.quit) return false;
    if (r.ans === 'raven') save.flags.raven = 1; const g = S.grade(), old = save.grades[L.id]; if (!old || g.score > old.score) save.grades[L.id] = { ...g, time: S.t }; save.hush += S.stats.hush; save.box += S.stats.box; save.sector = Math.max(save.sector, Math.min(i + 1, NG.LEVELS.length - 1)); save.last = Math.min(i + 1, NG.LEVELS.length - 1); keep();
    if (L.boss) { state = 'brief'; A.mood(0, 34); save.flags.end = await U.call(NG.STORY.choice()); keep(); }
    const v = await U.card(L.storm ? 'CLEAR OF THE DECK' : 'SECTOR CLEAR', (b) => sheet(b, S), [[L.storm ? 'Finish' : 'Go deeper', 1, 1], ['Play it again', 2], ['Leave', 0]]); if (!v && !L.storm) return false; return v === 2 ? sector(i) : true;
  }
  async function campaign(i) {
    for (; i < NG.LEVELS.length; i++) if (!await sector(i)) return title();
    const id = save.flags.end || 'TRANSMIT', e = NG.ENDINGS[id]; if (!save.endings.includes(id)) save.endings.push(id); save.runs++; save.last = 0; const gs = NG.LEVELS.map(l => save.grades[l.id]?.score || 0), sum = gs.reduce((a, b) => a + b, 0), rank = sum > 5700 ? ['OWL', 'Heard everything. Was not heard.'] : sum > 4800 ? ['BARN CAT', 'Quiet, competent, slightly smug.'] : sum > 3600 ? ['HERON', 'Long periods of stillness, then an incident.'] : sum > 2400 ? ['GOOSE', 'The mission succeeded. So did the noise.'] : ['CARDBOARD', 'Structurally present.']; save.rank = rank[0]; keep();
    state = 'brief'; A.mood(0, 38); A.rain(false); await U.call(e.calls);
    await U.card(e.title, (b) => { b.append(U.mk('p', '', e.text)); const d = U.mk('div', 'score'), l = U.mk('dl'); d.append(l); for (const [k, v] of [['Final rank', rank[0]], ['Remarks', rank[1]], ['Total', sum], ['Tapes', `${save.tapes.length} of ${Object.keys(NG.TAPES).length}`], ['Endings found', `${save.endings.length} of 3`]]) { const r = U.mk('div'); r.append(U.mk('dt', '', k), U.mk('dd', '', String(v))); l.append(r); } b.append(d, U.mk('p', '', 'The report was filed eleven seconds ago.')); }, [['Return to the title', 1, 1]]); title();
  }
  const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  async function daily() {
    const key = dayKey(), L = NG.dailyLevel(key), r = await run(L, { difficulty: 1 }, null); if (r.quit) return title(); const g = S.grade(), s = S.stats, best = save.daily[key]; if (!best || g.score > best.score) { save.daily = Object.fromEntries(Object.entries({ ...save.daily, [key]: { ...g, time: S.t } }).slice(-60)); keep(); }
    const share = `NIGHT GLASS // Numbers Floor ${key}\n${g.letter} ${g.score}  ${NG.time(S.t)}\n${'🔴'.repeat(Math.min(6, s.alerts)) || '🟢 never seen'}  📻${s.keys}  💤${s.hush}  📦${s.box}${s.pigeon ? '  🐦' : ''}`;
    const v = await U.card('FLOOR CLEAR', (b) => { sheet(b, S); const p = U.mk('div', 'share', share), c = U.mk('button', 'opt', 'Copy result'); c.type = 'button'; c.onclick = async () => { try { await navigator.clipboard.writeText(share); c.textContent = 'Copied'; } catch { c.textContent = 'Select the text above to copy it'; } }; b.append(p, c, U.mk('p', '', 'Everyone gets this floor today. A new one is dealt at midnight.')); }, [['Run it again', 1, 1], ['Leave', 0]]); return v ? daily() : title();
  }
  async function sectors() { const v = await U.card('SECTORS', (b, fin) => { const d = U.mk('div', 'sectors'); NG.LEVELS.forEach((L, i) => { const ok = i <= save.sector, q = U.mk('button', 'opt'); q.type = 'button'; q.disabled = !ok; const g = save.grades[L.id]; q.append(U.mk('span', '', ok ? L.name : 'Not yet reached'), U.mk('span', '', g ? `${g.letter}  ${NG.time(g.time)}` : '')); q.onclick = () => fin(i); d.append(q); }); b.append(d); }, [['Done', -1]], { esc: -1 }); if (v >= 0) campaign(v); else title(); }
  function title() {
    state = 'title'; view = { title: 1 }; mount(NG.LEVELS[0]); $('play').hidden = true; $('title').hidden = false; A.mood(0, 38); const m = $('mainmenu'); m.textContent = ''; const d = save.daily[dayKey()], at = save.last || 0;
    const go = (label, note, f) => { const b = U.mk('button', '', label); b.type = 'button'; if (note) b.append(U.mk('small', '', note)); b.onclick = () => { if (state !== 'title') return; state = 'busy'; A.init(); A.play('open'); f(); }; m.append(b); return b; };
    const over2 = async (f) => { await f(); title(); };
    const first = at ? go('Continue', NG.LEVELS[at].name, () => campaign(at)) : go('Start the operation', '', () => campaign(0)); if (at) go('Start over', '', () => campaign(0)); if (save.sector) go('Sectors', '', sectors);
    go('Numbers Floor', d ? `today: ${d.letter} ${d.score}` : 'a new one every day', daily); go('Tapes', `${save.tapes.length} of ${Object.keys(NG.TAPES).length}`, () => over2(() => U.tapes(save.tapes))); go('Controls', '', () => over2(U.controls)); go('Settings', '', () => over2(U.settings));
    if (!NG.single) { const a = U.mk('a', '', 'Night one'); a.href = 'night.html'; a.append(U.mk('small', '', 'a haunted night shift')); m.append(a); }
    if (!NG.single) { const a = U.mk('a', '', 'The receiver'); a.href = 'receiver.html'; a.append(U.mk('small', '', 'shortwave set')); m.append(a); }
    $('record').textContent = save.rank ? `Last filed rank: ${save.rank}. Endings found: ${save.endings.length} of 3.` : 'Headphones recommended.'; first.focus({ preventScroll: true });
  }
  NG.res = 1; NG.go = { campaign, daily, title, save, mount: (L, o) => { mount(L, o); $('title').hidden = true; $('play').hidden = false; view = {}; state = 'play'; done = () => {}; U.reflect(); } }; title(); requestAnimationFrame(frame);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !NG.single) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
