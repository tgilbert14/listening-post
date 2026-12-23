/* NIGHT GLASS — sound. Zero audio files. The score is a step sequencer that
   listens to the alert state; the radio is static that resolves into a
   heterodyne, then a voice, exactly as the dial closes on a carrier. */
NG.audio = (() => {
  let ctx = null, out, mus, sfx, rad, wet, noiseBuf, stat, statF, tone, toneG, rainG, muff, step = 0, next = 0, level = 0, root = 38, on = true, bed = false, talkT = 0, seed = 1;
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12), set = () => NG.settings || {};
  function init() {
    if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ctx.destination);
    out = G(0, comp); muff = ctx.createBiquadFilter(); muff.type = 'lowpass'; muff.frequency.value = 18000; muff.connect(out);
    mus = G(.5, muff); sfx = G(.9, muff); rad = G(.7, out);
    const d = ctx.createDelay(1), fb = G(.38, d), dl = ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 1900; d.delayTime.value = .36; wet = G(.5, d); d.connect(dl); dl.connect(fb); dl.connect(muff);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const q = noiseBuf.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1;
    const loop = (type, f, Q, to) => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; const g = G(0, to); s.connect(b).connect(g); s.start(); return [g, b]; };
    [stat, statF] = loop('bandpass', 1500, .7, rad); [rainG] = loop('highpass', 2400, .3, muff);
    tone = ctx.createOscillator(); tone.type = 'sine'; toneG = G(0, rad); tone.connect(toneG); tone.start(); vol(); next = ctx.currentTime + .1;
  }
  const vol = () => { if (ctx) { out.gain.setTargetAtTime(on ? (set().vol ?? .8) : 0, ctx.currentTime, .03); mus.gain.setTargetAtTime((set().mus ?? .7) * .75, ctx.currentTime, .05); } };
  const live = () => ctx && ctx.state === 'running' && on;
  function osc(type, f, t, d, a, to, { f2, det = 0, att = .006, lp } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(a, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + d); let h = o; if (lp) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; o.connect(b); h = b; } h.connect(g).connect(to || sfx); o.start(t); o.stop(t + d + .02); return g;
  }
  function hiss(t, d, a, f, type = 'bandpass', to, Q = 1) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; b.Q.value = Q; g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(to || sfx); s.start(t, Math.random()); s.stop(t + d + .02); }
  const pan = (x, to) => { const p = ctx.createStereoPanner(); p.pan.value = NG.clamp(x, -.8, .8); p.connect(to || sfx); return p; };
  const PROG = [0, 0, -4, -4, 3, 3, -2, -2], SC = [0, 3, 7, 10, 12, 15, 19, 22];
  function sequence() {
    const bpm = level >= 2 ? 132 : level === 1 ? 104 : 88, st = 60 / bpm / 4;
    while (next < ctx.currentTime + .14) {
      const s = step % 16, bar = Math.floor(step / 16), r = root + PROG[bar % 8], t = next, R = NG.rng(seed * 997 + (bar % 4) * 31 + s)();
      if (s === 0 && bar % 2 === 0) for (const [k, d] of [[12, -6], [19, 5], [27, 0]]) osc('sawtooth', N(r + k), t, st * 34, .028, mus, { det: d, att: 1.1, lp: 420 + level * 260 });
      if (level < 2 ? [0, 6, 10].includes(s) : s % 2 === 0) osc(level >= 2 ? 'sawtooth' : 'triangle', N(r + (level >= 2 && s % 8 === 6 ? 12 : 0)), t, level >= 2 ? .16 : .42, level >= 2 ? .15 : .24, mus, { lp: level >= 2 ? 620 : 500 });
      if (R > (level >= 2 ? .35 : .74)) { const g = osc(level >= 2 ? 'square' : 'triangle', N(r + 24 + SC[Math.floor(R * 97) % SC.length]), t, .24, level >= 2 ? .026 : .055, mus); g.connect(wet); }
      if (level >= 1 && s % 4 === 2) hiss(t, .045, .055, 7000, 'highpass', mus);
      if (level >= 2 && s % 4 === 0) osc('sine', 140, t, .2, .4, mus, { f2: 42 }); if (level >= 2 && s % 8 === 4) hiss(t, .15, .16, 1700, 'bandpass', mus, .6);
      if (level === 0 && s === 0) osc('sine', 82, t, .34, .16, mus, { f2: 40 });
      if (level === 0 && bar % 4 === 3 && s === 12) { const g = osc('sine', 1318, t, .5, .02, mus); g.connect(wet); }
      next += st; step++;
    }
  }
  const S = {
    step: (t, d) => { hiss(t, .06, d.creep || d.box ? .025 : .1, d.wet ? 1500 : 420, 'bandpass'); osc('sine', d.wet ? 220 : 105, t, .07, d.creep ? .02 : .1, sfx, { f2: 60 }); if (!d.creep && !d.wet) { const g = osc('triangle', 620 + Math.random() * 160, t, .09, .012); g.connect(wet); } },
    key: (t) => { hiss(t, .05, .3, 1900); osc('square', 1320, t + .03, .06, .05); osc('square', 990, t + .09, .1, .05); hiss(t + .2, .12, .18, 2200); },
    screech: (t, d, p) => { osc('sawtooth', 2300, t, .55, .07, p, { f2: 900 }); osc('square', 2900, t + .04, .4, .035, p, { f2: 3400 }); hiss(t, .4, .1, 3000, 'bandpass', p); },
    squeal: (t, d, p) => { for (let i = 0; i < 5; i++) osc('square', 700 + (i % 2) * 380, t + i * .3, .26, .06, p); },
    door: (t, d, p) => { osc('sawtooth', 70, t, .7, .16, p, { f2: 130, lp: 400 }); hiss(t, .5, .1, 800, 'bandpass', p); osc('square', 60, t + .62, .12, .2, p); },
    loop: (t) => [880, 660, 880, 660].forEach((f, i) => osc('triangle', f, t + i * .07, .08, .07)),
    dead: (t) => { osc('square', 170, t, .09, .06); osc('square', 130, t + .1, .13, .06); },
    lock: (t) => { osc('triangle', 740, t, .05, .05); osc('triangle', 1110, t + .05, .08, .05); }, seek: (t) => hiss(t, .035, .09, 2800),
    huh: (t, d, p) => { osc('triangle', 392, t, .1, .13, p); osc('triangle', 523, t + .11, .17, .13, p); },
    alert: (t) => { for (const [f, k] of [[1245, 0], [1319, 0], [622, 0], [1760, .07]]) osc('sawtooth', f, t + k, .75, .07, sfx, { lp: 3800 }); hiss(t, .3, .25, 2600, 'highpass'); osc('sine', 90, t, .5, .5, sfx, { f2: 36 }); },
    evade: (t) => [660, 587, 494, 440].forEach((f, i) => osc('triangle', f, t + i * .11, .2, .06)), calm: (t) => [440, 554, 659].forEach((f, i) => osc('sine', f, t + i * .09, .3, .06).connect(wet)),
    pick: (t) => [523, 659, 784, 1047].forEach((f, i) => osc('triangle', f, t + i * .06, .16, .09).connect(wet)), charged: (t) => osc('sine', 880, t, .12, .04),
    hush: (t) => { hiss(t, .32, .16, 900, 'lowpass'); osc('sine', 300, t, .4, .14, sfx, { f2: 90 }); [784, 659, 523].forEach((f, i) => osc('sine', f, t + .25 + i * .13, .25, .04).connect(wet)); },
    box: (t) => { hiss(t, .16, .3, 520, 'lowpass'); osc('triangle', 130, t, .13, .22, sfx, { f2: 70 }); hiss(t + .1, .08, .14, 900, 'lowpass'); },
    caught: (t) => { osc('sawtooth', 220, t, 1.6, .16, sfx, { f2: 40, lp: 900 }); hiss(t, 1.2, .3, 700); [294, 277, 233, 147].forEach((f, i) => osc('triangle', f, t + .15 + i * .2, .5, .1).connect(wet)); },
    break: (t) => { hiss(t, .3, .4, 1300); osc('square', 200, t, .3, .16, sfx, { f2: 700 }); osc('sine', 70, t, .4, .5, sfx, { f2: 34 }); },
    won: (t) => [392, 494, 587, 784, 988].forEach((f, i) => osc('triangle', f, t + i * .1, .5, .1).connect(wet)),
    bolt: (t) => { hiss(t, .15, .5, 3500, 'highpass'); hiss(t + .1, 2.8, .55, 130, 'lowpass'); hiss(t + .5, 2, .3, 260, 'lowpass'); },
    ring: (t) => [0, .5].forEach(o => [932, 1175, 932, 1397].forEach((f, i) => osc('triangle', f, t + o + i * .062, .06, .1))), open: (t) => { hiss(t, .1, .22, 2400); osc('square', 392, t, .05, .05); osc('square', 784, t + .06, .1, .05); }, close: (t) => { osc('square', 523, t, .05, .05); osc('square', 262, t + .06, .12, .05); hiss(t + .1, .09, .15, 1800); },
    ui: (t) => osc('triangle', 520, t, .045, .06), pigeon: (t) => { for (let i = 0; i < 3; i++) osc('sine', 330 + i * 26, t + i * .19, .16, .16, sfx, { f2: 270 + i * 18 }); }, splat: (t, d, p) => { hiss(t, .12, .4, 700, 'lowpass', p); S.pigeon(t + .1); },
    strike: (t) => { S.caught(t); osc('square', 2600, t, .7, .07, sfx, { f2: 90 }); hiss(t, .9, .5, 2400); }, echo: (t) => { [466, 440, 415].forEach((f, i) => osc('sawtooth', f, t + i * .3, .9, .06, sfx, { lp: 900 }).connect(wet)); }, sweep: (t) => { for (let i = 0; i < 6; i++) osc('sawtooth', i % 2 ? 440 : 587, t + i * .2, .19, .1, sfx, { lp: 1800 }); },
    ear: (t, d, p) => { for (let i = 0; i < 4; i++) osc('square', 180 + i * 90, t + i * .05, .06, .1, p); },
  };
  const VOX = { VESPER: [250, 1500], RAVEN: [118, 900], ZERO: [86, 700], PIGEON: [420, 2100], YOU: [170, 1200], SYSTEM: [600, 2500] };
  function vox(who, ch) { if (!live() || !/[a-z0-9]/i.test(ch)) return; const [f, b] = VOX[who] || VOX.SYSTEM, t = ctx.currentTime, k = 1 + ((ch.charCodeAt(0) * 7) % 13 - 6) * .022, B = ctx.createBiquadFilter(); B.type = 'bandpass'; B.frequency.value = b * k * (1 + (ch.charCodeAt(0) % 5) * .12); B.Q.value = 2.4; B.connect(rad); osc(who === 'PIGEON' ? 'triangle' : 'sawtooth', f * k, t, .055, .22, B, { det: who === 'ZERO' ? Math.random() * 60 : 0 }); }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else { ctx.resume().catch(() => {}); next = ctx.currentTime + .1; } });
  return {
    init, vol, vox, get running() { return !!live(); }, get on() { return on; }, get ctx() { return ctx; },
    toggle(v) { on = v ?? !on; NG.store.set('sound', on); vol(); return on; }, restore() { on = NG.store.get('sound', true); },
    play(n, d, px) { if (!live() || !S[n]) return; S[n](ctx.currentTime + .005, d || {}, px === undefined ? sfx : pan(px)); },
    mood(l, r, b = true) { if (l !== level && l >= 2) step = 0; level = l; if (r) root = r; bed = b; seed = root; },
    muffle(v) { if (ctx) muff.frequency.setTargetAtTime(v ? 750 : 18000, ctx.currentTime, .06); }, rain(v) { if (ctx) rainG.gain.setTargetAtTime(v ? .035 : 0, ctx.currentTime, .4); },
    /* called every frame with the live receiver */
    radio(sim) {
      if (!live()) return; if (bed) { if (next < ctx.currentTime) next = ctx.currentTime + .05; sequence(); }
      const t = ctx.currentTime; if (!sim) { stat.gain.setTargetAtTime(0, t, .05); toneG.gain.setTargetAtTime(0, t, .03); return; }
      let near = 9, str = 0; for (const d of sim.visibleDevices()) { const o = d.f - sim.f; if (Math.abs(o) < Math.abs(near)) { near = o; str = sim.strength(d); } } if (sim.station) { const o = sim.station.f - sim.f; if (Math.abs(o) < Math.abs(near)) { near = o; str = .8; } }
      const q = Math.abs(near), lk = sim.lock; stat.gain.setTargetAtTime(.012 + .03 * Math.min(1, q * 1.4), t, .06); statF.frequency.setTargetAtTime(1100 + Math.min(1, q) * 1100, t, .05);
      tone.frequency.setTargetAtTime(420 + near * 700, t, .02); toneG.gain.setTargetAtTime(q < 1.1 && q > .06 ? .03 * str * (1.1 - q) : 0, t, .04);
      if (lk && (lk.kind === 'guard' || lk.kind === 'station' || (lk.kind === 'term' && lk.voice)) && t > talkT) { const w = lk.kind === 'station' ? 'VESPER' : lk.kind === 'term' ? 'ZERO' : 'YOU'; const pause = Math.random() > .86; talkT = t + (pause ? .5 : .085); if (!pause) vox(w, String.fromCharCode(97 + Math.random() * 26)); }
    },
  };
})();
