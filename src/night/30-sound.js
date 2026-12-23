/* Every sound in the hut. The voices are recordings (voices.mp3); static, tuning, music, ships and doors are made here. */
LP.makeSound = () => {
  let C = null, out, N = {}, muted = false, beat = 0, tick = 0, tape = null; const bufs = new Map(), paths = {};
  const g = (v, to) => { const n = C.createGain(); n.gain.value = v; n.connect(to); return n; }, set = (p, v, k = .02) => p.setTargetAtTime(v, C.currentTime, k);
  const bp = (f, q, to, type = 'bandpass') => { const n = C.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; }, osc = (f, to, type = 'sine') => { const o = C.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
  function init() {
    if (C) { if (C.state === 'suspended') C.resume(); return; } const K = globalThis.AudioContext || globalThis.webkitAudioContext; if (!K) return; C = new K(); const comp = C.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 14; comp.attack.value = .002; comp.release.value = .16; comp.connect(g(.72, C.destination)); out = g(muted ? 0 : .8, comp);
    for (const [k, b64] of Object.entries(LP.SFX || {})) { const raw = atob(b64), u = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i); C.decodeAudioData(u.buffer).then(b => { samples[k] = b; }, () => {}); }
    const buf = C.createBuffer(1, C.sampleRate * 3, C.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; N.buf = buf; const noise = (to) => { const s = C.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(to); s.start(); };
    N.sea = g(.1, out); noise(bp(260, .4, N.sea, 'lowpass')); N.rain = g(.018, out); noise(bp(4200, .4, N.rain));
    N.duck = g(1, out); N.hiss = g(0, N.duck); noise(N.hf = bp(1500, .5, N.hiss)); const lo = bp(330, .6, N.duck, 'highpass'), hi = N.hi = bp(3000, .7, lo, 'lowpass');
    /* the voice path: straight when you are on the station, folded over a tone when you are beside it, as a sideband set does */
    const drive = C.createWaveShaper(); drive.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i - 128) / 128 * 2.4) / 1.25); drive.connect(hi); N.voice = g(0, drive); N.dry = g(1, N.voice); N.wet = g(0, N.voice); const ring = g(0, N.wet); N.ro = osc(0, ring.gain); N.in = g(1, N.dry); N.in.connect(ring);
    const del = C.createDelay(1); del.delayTime.value = .23; N.echo = g(0, del); N.voice.connect(N.echo); const fb = g(.46, del); del.connect(fb); del.connect(hi);
    N.wh = g(0, hi); N.wo = osc(0, N.wh); N.mus = g(0, hi); N.wg = g(0, hi); N.ww = osc(200, N.wg, 'triangle'); N.drone = g(0, out); for (const f of [41.2, 43.4, 61.9]) osc(f, N.drone);
    N.bed = g(0, hi); N.bn = g(0, N.bed); noise(N.bf = bp(700, .8, N.bn)); N.eng = g(0, N.bed); osc(46, N.eng, 'sawtooth'); osc(69.6, N.eng, 'sawtooth'); N.pops = g(1, N.bed); N.far = bp(900, 1.4, N.bed); { const d = C.createDelay(1), e = g(.5, d); d.delayTime.value = .13; N.far.connect(d); d.connect(e); d.connect(N.bed); }
    /* other ways a voice can reach you */
    N.phone = bp(520, .7, bp(3300, .9, g(.95, out), 'lowpass'), 'highpass'); N.door = bp(430, .8, g(2.4, out), 'lowpass'); N.mic = bp(140, .7, g(.62, out), 'highpass'); N.near = g(1, out);
  }
  /* ---- the tape ---- */
  const want = (k) => { let b = bufs.get(k); if (b) return b; if (!LP.CLIPS[k] || !LP.TAPE) return null; tape = tape || Uint8Array.from(atob(LP.TAPE), c => c.charCodeAt(0)); const [o, l] = LP.CLIPS[k]; b = { buf: null }; b.ready = C.decodeAudioData(tape.slice(o, o + l).buffer).then(x => (b.buf = x), () => null); bufs.set(k, b); if (bufs.size > 70) bufs.delete(bufs.keys().next().value); return b; };
  const start = (buf, to, at, off = 0, rate = 1) => { const s = C.createBufferSource(), e = g(0, to), t = Math.max(at, C.currentTime); s.buffer = buf; s.playbackRate.value = rate; s.connect(e); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + .015); s.start(t, Math.max(0, off)); return () => { try { e.gain.setTargetAtTime(0, C.currentTime, .02); s.stop(C.currentTime + .12); } catch { /* already over */ } }; };
  const hush = (p) => { const q = paths[p]; if (q) { q.dead = 1; q.stop.forEach(f => f()); delete paths[p]; } };
  /* somebody speaks, off the air: down the telephone, through the door, into your own microphone, or beside you */
  function say(v, texts, p, wait = 0) {
    const keys = texts.map(x => LP.parts(v, x)), sum = keys.flat().reduce((a, k) => a + LP.dur(k) + LP.GAP, 0) + .35 * (texts.length - 1); if (!C) return sum; hush(p); const q = paths[p] = { stop: [] }, t0 = C.currentTime + wait; q.till = t0 + sum;
    Promise.all(keys.flat().map(k => want(k)?.ready)).then(b => { if (q.dead) return; let t = t0, i = 0; for (const l of keys) { for (const k of l) { if (b[i]) q.stop.push(start(b[i], N[p], t)); i++; t += LP.dur(k) + LP.GAP; } t += .35; } }); return sum;
  }
  const blip = (f, t, len, v, type = 'sine', to = out, slide) => { const o = C.createOscillator(), e = g(0, to), at = C.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + len); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(v, at + .006); e.gain.exponentialRampToValueAtTime(.0004, at + len); o.connect(e); o.start(at); o.stop(at + len + .05); };
  const thud = (t, f, len, v, to = out, type = 'lowpass') => { const s = C.createBufferSource(), e = g(0, to), at = C.currentTime + t; s.buffer = N.buf; s.connect(bp(f, .8, e, type)); e.gain.setValueAtTime(v, at); e.gain.exponentialRampToValueAtTime(.0005, at + len); s.start(at, Math.random()); s.stop(at + len); };
  const FX = {
    knock() { for (const t of [0, .55, 1.1]) { thud(t, 190, .22, 1.6); blip(88, t, .16, .6, 'sine', out, 50); } }, ring() { for (const t of [0, .5]) for (let i = 0; i < 9; i++) blip(i % 2 ? 1180 : 980, t + i * .04, .05, .07, 'triangle'); },
    thunder() { thud(0, 130, 4, 1.4); thud(.4, 90, 5, 1.1); }, click() { blip(900, 0, .03, .08, 'square'); }, paper() { thud(0, 3800, .16, .1); }, ink() { blip(420, 0, .05, .02, 'square'); }, fix() { blip(620, 0, .1, .07); blip(930, .09, .2, .07); },
    launch() { blip(174, 0, 1.6, .22, 'sawtooth'); blip(175.5, .02, 1.6, .2, 'sawtooth'); }, on() { thud(0, 1200, .08, .7); blip(60, .02, 1.8, .3, 'triangle', out, 120); blip(300, .3, 2.2, .04, 'sine', out, 5200); }, off() { blip(1400, 0, .7, .15, 'sine', out, 40); thud(0, 900, .2, .4); },
    key() { thud(0, 2600, .03, .35); blip(1250, 0, .025, .05, 'square'); }, sing() { blip(240, .1, 1.1, .2, 'triangle', N.mic, 520); blip(520, 1.15, .9, .2, 'triangle', N.mic, 210); }, breath() { thud(.2, 900, 1.3, .16, out, 'bandpass'); thud(1.8, 700, 1.4, .13, out, 'bandpass'); },
    find() { [523, 659, 784, 1047].forEach((f, i) => blip(f, i * .09, .5, .05, 'triangle')); }, slap() { thud(0, 1500, .3, 1.1); }, ham() { for (let i = 0; i < 9; i++) thud(.3 + i * .32, 700, .12, .5); }, dread() { blip(56, 0, 4, .5, 'sine', out, 38); } };
  const samples = {}, LOUD = { ring: .5, knock: .9, thunder: .8, dread: .8, on: .6, tape: .5 };
  const play = (k) => { if (!C) return; const b = samples[k]; if (!b) { FX[k]?.(); return; } const s = C.createBufferSource(); s.buffer = b; s.connect(g(LOUD[k] || .6, out)); s.start(); };
  /* what is going on behind whoever is talking */
  function bed(s, c, dt) {
    const u = performance.now() / 1000, b = s && s.bed, sway = .5 + .5 * Math.sin(u * 1.7); set(N.bed.gain, b ? c : 0, .08); set(N.eng.gain, b === 'engine' ? .11 + .02 * Math.sin(u * 23) : 0, .05);
    const [f, v] = { engine: [500, .05], flood: [900 + 500 * sway, .1 + .16 * sway], hall: [620, .06 + .05 * Math.abs(Math.sin(u * 5.3) * Math.sin(u * 3.1))], water: [700 + 300 * sway, .05 + .12 * sway], bell: [500 + 200 * sway, .05 + .12 * sway], clock: [400, .012], line: [480, .035], cry: [480, .035], crackle: [2400, .015], nothing: [420, .1 + .05 * Math.sin(u * .9)] }[b] || [700, 0]; set(N.bf.frequency, f, .1); set(N.bn.gain, v, .1);
    if (!b || (tick -= dt) > 0) return; const P = N.pops; tick = { clock: .5, crackle: .05 + Math.random() * .3, bell: 2.6 + Math.random() * 1.4, hall: 1.5 + Math.random() * 4, flood: .5 + Math.random() * 1.6, line: 2 + Math.random() * 5, cry: Math.random() < .3 ? 3.4 : .95 }[b] || 1;
    if (b === 'line') { thud(0, 1800, .02, .3, P, 'bandpass'); return; }
    if (b === 'cry') { /* very far back, and not on every line */ const f = 430 + Math.random() * 60; blip(f, 0, .3, .035, 'triangle', N.far, f * 1.3); blip(f * 1.3, .28, .5, .035, 'triangle', N.far, f * .85); return; }
    if (b === 'clock') { const n = hear.k = !hear.k; thud(0, n ? 2300 : 1700, .03, .5, P, 'bandpass'); } else if (b === 'crackle') thud(0, 2600, .012, .5 * Math.random(), P, 'bandpass'); else if (b === 'bell') { for (const [m, q] of [[1, .16], [2.4, .08], [3.9, .04]]) blip(410 * m, 0, 2.6, q, 'sine', P); } else if (b === 'flood') blip(500 + Math.random() * 300, 0, .12, .1, 'sine', P, 1100); else if (b === 'hall') { if (Math.random() < .5) { thud(0, 900, .1, .4, P, 'bandpass'); thud(.16, 800, .13, .4, P, 'bandpass'); } else blip(700 + Math.random() * 500, 0, .5, .05, 'sine', P); }
  }
  /* keep the tape in step with the line being spoken */
  function follow(S, s) {
    let k = null, off = 0, tag = ''; if (s) { const l = LP.parts(s.v, S.line(s)), nx = s.lines[(s.i + 1) % s.lines.length]; for (const q of l) want(q); if (nx && !S.sc) for (const q of LP.parts(s.v, nx)) want(q); off = s.lt; for (let i = 0; i < l.length; i++) { const d = LP.dur(l[i]); if (off < d) { if (off >= 0) { k = l[i]; tag = s.id + s.i + i + k; } break; } off -= d + LP.GAP; } }
    if (N.tag === tag && k && Math.abs(C.currentTime - N.at - off) > .3) N.tag = '?'; if (N.tag === tag) return; N.stop?.forEach(f => f()); N.stop = null; N.tag = ''; const b = k && want(k)?.buf; if (!b) return; N.tag = tag; N.at = C.currentTime - off; N.stop = [start(b, N.in, 0, off)]; if (s.dbl) N.stop.push(start(b, N.in, 0, off - .03, .975));
  }
  /* once a frame: what the set is hearing */
  function hear(S, dt, on, fast) {
    if (!C) return; const s = on ? S.best() : null, talk = s && !s.ph, c = talk ? S.clarity(s) : 0, df = s ? S.f - s.f : 9, u = performance.now() / 1000, now = C.currentTime, busy = ['phone', 'door', 'mic'].some(p => paths[p]?.till > now);
    set(N.duck.gain, busy ? .26 : 1, .08); set(N.hiss.gain, on ? .15 * (1 - .84 * c) : 0, .06); set(N.hf.frequency, 1100 + 700 * Math.sin(S.f * 1.9) + 250 * Math.sin(u * .7), .05); set(N.sea.gain, .09 + .05 * Math.sin(u / 2.6), .4); set(N.drone.gain, on && !S.sc ? Math.max(0, S.t - 170) / 190 * .07 + (s && s.bear === null ? .07 : 0) : 0, .8);
    follow(S, talk && !fast ? s : null); bed(talk ? s : null, c, dt); const near = Math.exp(-((df / .4) ** 2)), wob = s && s.weak ? .6 + .4 * Math.sin(u * 1.4) : s && s.bear !== null ? .9 + .1 * Math.sin(u * 2.3 + s.f) : 1; set(N.voice.gain, c * wob * 1.15, .03); set(N.dry.gain, near, .03); set(N.wet.gain, (1 - near) * 1.6, .03); set(N.ro.frequency, Math.abs(df) * 260, .03); set(N.echo.gain, s && s.echo ? .5 : 0, .1);
    set(N.wh.gain, s && Math.abs(df) > .12 ? .04 * Math.exp(-((df / 1.7) ** 2)) : 0, .05); set(N.wo.frequency, 60 + Math.abs(df) * 780, .03);
    const w = s && s.v === 'whale' && s.lt > 0; set(N.wg.gain, w ? c * (.12 + .28 * Math.max(0, Math.sin(u * .9))) : 0, .15); if (w) set(N.ww.frequency, 230 + 130 * Math.sin(u * 1.3) + 60 * Math.sin(u * 3.1) + df * 95, .1);
    if (s && s.v === 'dj') { set(N.mus.gain, c * (S.line(s) === '♪' ? 1 : .22), .2); beat -= dt; if (beat <= 0) { const n = (hear.n = (hear.n || 0) + 1), jolly = S.flags.aurora_cheer; if (jolly) { const r = [262, 262, 349, 392][Math.floor(n / 4) % 4]; beat = .19; if (n % 2) { blip(r * 1.26, 0, .09, .13, 'square', N.mus); blip(r * 1.5, 0, .09, .13, 'square', N.mus); } else blip(r / (n % 4 ? 2.67 : 2), 0, .16, .3, 'triangle', N.mus); const m = [5, 4, 5, 6, 8, 6, 5, 3][n % 8]; if (n % 3) blip(r * m / 2.5, 0, .16, .12, 'triangle', N.mus); } else { const bar = [[196, 247, 294], [175, 220, 262], [165, 196, 247], [147, 185, 262]][Math.floor(n / 3) % 4]; beat = .42; blip(n % 3 ? bar[1 + n % 2] : bar[0] / 2, 0, .5, .16, 'triangle', N.mus); if (n % 3 === 0 || Math.sin(n * 7.1) > .3) blip(bar[(n * 5) % 3] * 2 * (1 + .006 * Math.sin(n)), .02, 1, .2, 'sine', N.mus); } } } else set(N.mus.gain, 0, .1);
  }
  return { init, play, hear, say, hush, talking: () => !!N.tag, mute() { muted = !muted; if (C) set(out.gain, muted ? 0 : .8); return muted; } };
};
