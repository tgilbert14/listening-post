/* THE LISTENING POST — audio. Zero audio files. The same band model the
   waterfall paints is rendered here as sound: CW beats against the BFO so
   pitch follows your tuning error, the buzzer rasps, the RTTY diddles,
   AURORA plays actual music through 2,000 miles of ionosphere, and the
   ghost is a heterodyne whistle falling toward zero-beat.

   THE LAW: no sound before an activation-bearing gesture; the chip never
   claims ON until the context runs; opt-out is remembered; hidden tabs
   are silent. */
LP.audio = (() => {
  let ctx = null, master = null, missionFilter = null, agc = null, noiseGain = null, crashGain = null, duet = null;
  let sharedNoise = null;
  let enabled = LP.store.get('sound', true);
  const chip = document.getElementById('sound-toggle');
  const voices = new Map();   /* station id -> voice */
  let smeter = 0;             /* 0..1, for the needle */
  let ringTimer = 0, ringToken = 0, ringState = null;
  const ringVoices = new Set();
  let missionBedWanted = false, missionTension = 0, missionBed = null, missionBedStopTimer = 0;

  function build() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch { ctx = null; return; } /* a silent set beats a console fire */
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 22; comp.ratio.value = 5;
    master = ctx.createGain();
    const _v0 = Number(LP.store.get('vol', 85)); /* a stored 0 is a real mute, not missing */
    master.gain.value = LP.clamp(Number.isFinite(_v0) ? _v0 : 85, 0, 100) / 100;
    /* AGC: the receiver rides its own gain — a strong carrier pulls the
       floor down fast, and the band swells back slowly when it lets go */
    agc = ctx.createGain(); agc.gain.value = 1;
    missionFilter = ctx.createBiquadFilter();
    missionFilter.type = 'lowpass'; missionFilter.frequency.value = 18000; missionFilter.Q.value = 0.4;
    master.connect(missionFilter).connect(agc).connect(comp).connect(ctx.destination);

    /* the noise floor: band hiss, shaped */
    const len = ctx.sampleRate * 2;
    sharedNoise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = sharedNoise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = sharedNoise; noise.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.5;
    noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.05;
    noise.connect(bp).connect(noiseGain).connect(master);
    noise.start();

    /* lightning crashes ride a separate wideband path */
    const nz2 = ctx.createBufferSource();
    nz2.buffer = sharedNoise; nz2.loop = true; nz2.playbackRate.value = 0.7;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 300;
    crashGain = ctx.createGain(); crashGain.gain.value = 0;
    nz2.connect(hp).connect(crashGain).connect(master);
    nz2.start();

    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) {
        /* A hidden tab must not leave JS ring timers or an audible bed queued
           for a surprise return. The bed's intent survives; a ringing call
           does not, because its owner can explicitly restart it if needed. */
        stopRing();
        quietMissionBed(true);
        ctx.suspend().then(reflect).catch(reflect);
      } else if (enabled) {
        ctx.resume().then(() => {
          reflect();
          if (missionBedWanted && LP.engaged) {
            ensureMissionBed();
            applyMissionBed();
          }
        }).catch(reflect);
      }
    });
    addEventListener('pagehide', () => {
      stopRing();
      destroyMissionBed(missionBed);
    }, { once: true });
    ctx.onstatechange = reflect;
  }

  function reflect() {
    const on = !!(ctx && ctx.state === 'running' && enabled);
    if (chip) chip.setAttribute('aria-pressed', String(on));
  }
  function arm() {
    if (!enabled) return;
    build();
    if (!ctx) return;
    if (missionBedWanted && LP.engaged) ensureMissionBed();
    if (ctx.state !== 'running') {
      ctx.resume().then(() => {
        reflect();
        if (missionBedWanted && LP.engaged) applyMissionBed();
      }).catch(reflect);
    } else {
      reflect();
      if (missionBedWanted && LP.engaged) applyMissionBed();
    }
  }
  /* the chip does what it SAID when the visitor pressed it: the state is
     read at the very START of the gesture, before the gesture itself can arm
     the context and flip the chip on — so the first click can never silently
     bank an opt-out the visitor didn't mean. These capture listeners register
     BEFORE interact's arming ones (module order), so they always run first. */
  let shownAtPress = null;
  const notePress = (e) => {
    if (chip && e.target instanceof Node && chip.contains(e.target)) {
      shownAtPress = chip.getAttribute('aria-pressed') === 'true';
    }
  };
  addEventListener('pointerdown', notePress, { capture: true });
  addEventListener('keydown', notePress, { capture: true });
  function toggle() {
    const shown = shownAtPress !== null ? shownAtPress
      : (chip && chip.getAttribute('aria-pressed') === 'true');
    shownAtPress = null;
    enabled = !shown;
    LP.store.set('sound', enabled);
    if (enabled) {
      build();
      if (ctx) {
        ctx.resume().then(() => {
          reflect();
          if (missionBedWanted && LP.engaged) {
            ensureMissionBed();
            applyMissionBed();
          }
        }).catch(reflect);
      }
      LP.say('Sound on.');
    } else {
      stopRing();
      quietMissionBed(true);
      if (ctx) ctx.suspend().then(reflect).catch(reflect);
      else reflect();
      LP.say('Sound off.');
    }
  }
  if (chip) chip.addEventListener('click', toggle);

  /* the volume knob: the one receiver control the set was missing */
  const vol = document.getElementById('vol');
  if (vol) {
    const _v1 = Number(LP.store.get('vol', 85));
    vol.value = LP.clamp(Number.isFinite(_v1) ? _v1 : 85, 0, 100);
    vol.addEventListener('input', () => {
      LP.store.set('vol', +vol.value);
      if (master) master.gain.setTargetAtTime(+vol.value / 100, ctx.currentTime, 0.03);
    });
  }

  const audible = () => ctx && ctx.state === 'running' && enabled;

  /* ---------- voices ---------- */
  function mkVoice(st) {
    const g = ctx.createGain(); g.gain.value = 0;
    /* the band has a stereo image: a station below your dial sits left,
       above sits right — turn the knob and the room turns with you */
    let pan = null;
    if (ctx.createStereoPanner) {
      pan = ctx.createStereoPanner();
      g.connect(pan).connect(master);
    } else {
      g.connect(master);
    }
    const v = { g, pan, st, nodes: [] };
    if (pan) (v.aux = v.aux || []).push(pan);
    const osc = (type, freq) => {
      const o = ctx.createOscillator();
      o.type = type; o.frequency.value = freq;
      o.start();
      v.nodes.push(o);
      return o;
    };

    v.aux = v.aux || [];
    if (st.type === 'beacon' || st.type === 'ghostcw' || st.type === 'constant' || st.type === 'echo') {
      v.o = osc('sine', 600);
      v.o.connect(g);
    } else if (st.type === 'pips') {
      v.o = osc('sine', 1000); /* the standard pip, exactly */
      v.o.connect(g);
    } else if (st.type === 'jammer') {
      v.o = osc('sawtooth', 163);
      v.jf = ctx.createBiquadFilter();
      v.jf.type = 'bandpass'; v.jf.frequency.value = 700; v.jf.Q.value = 2.2;
      v.o.connect(v.jf).connect(g);
      v.aux.push(v.jf);
    } else if (st.type === 'buzzer') {
      v.o = osc('sawtooth', 238);
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 640; f.Q.value = 1.6;
      v.buzzG = ctx.createGain(); v.buzzG.gain.value = 0; /* the duck lives HERE, not on the shared gain */
      v.o.connect(f).connect(v.buzzG).connect(g);
      v.digit = osc('sine', 500);
      v.digitG = ctx.createGain(); v.digitG.gain.value = 0;
      v.digit.connect(v.digitG).connect(g);
      v.aux.push(f, v.buzzG, v.digitG);
    } else if (st.type === 'rtty') {
      /* one oscillator, hard-keyed between mark and space by the model's
         actual ITA2 half-bit stream — the diddle you hear IS the data */
      v.o = osc('sine', 1020);
      v.o.connect(g);
    } else if (st.type === 'night') {
      v.o = osc('sine', 220);
      const echoIn = ctx.createGain();
      const dl = ctx.createDelay(1.2); dl.delayTime.value = 0.62;
      const fb = ctx.createGain(); fb.gain.value = 0.42;
      v.toneG = ctx.createGain(); v.toneG.gain.value = 0;
      v.o.connect(v.toneG).connect(echoIn);
      echoIn.connect(g);
      echoIn.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(g);
      v.lastTone = -1;
      v.aux.push(echoIn, dl, fb, v.toneG);
    } else if (st.type === 'sstv') {
      v.o = osc('sine', 1900);
      const sg = ctx.createGain(); sg.gain.value = 0.55;
      v.o.connect(sg).connect(g);
      v.aux.push(sg);
      v._cycle = -1; /* Robot 36 scheduler state */
    } else if (st.type === 'wefax') {
      /* HF fax: one FM tone, white paper 2300 Hz down to black ink 1500 */
      v.o = osc('sine', 2300);
      const sg = ctx.createGain(); sg.gain.value = 0.5;
      v.o.connect(sg).connect(g);
      v.aux.push(sg);
    } else if (st.type === 'crossing') {
      /* a grade-crossing bell heard across a long night: two warm tones
         through a lowpass, swinging back and forth, far away and small */
      v.o = osc('triangle', 620);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.6;
      v.o.connect(lp).connect(g);
      v.aux.push(lp);
    } else if (st.type === 'music') {
      /* AURORA's little orchestra: lead + bass through a warm lowpass + echo.
         The tune rides the WALL CLOCK — retune away and back, and the same
         broadcast has moved on without you, like a real one. */
      v.bus = ctx.createGain(); v.bus.gain.value = 0.9;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 2100; lp.Q.value = 0.4;
      const dl = ctx.createDelay(1); dl.delayTime.value = 0.34;
      const fb = ctx.createGain(); fb.gain.value = 0.35;
      v.bus.connect(lp).connect(g);
      lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(g);
      v.step = Math.floor(LP.now() / 320);
      v.nextNote = ctx.currentTime + (320 - (LP.now() % 320)) / 1000;
      v.scale = [0, 3, 5, 7, 10, 12, 15];
      v.aux.push(v.bus, lp, dl, fb);
    }
    return v;
  }

  /* the underbrush gets cheap voices: a CW ragchew beats against the BFO
     like a beacon, a carrier is a steady het, splatter is a rough rasp. Only
     the few minors within earshot ever build one. */
  function mkMinorVoice(m) {
    const g = ctx.createGain(); g.gain.value = 0;
    let pan = null;
    if (ctx.createStereoPanner) { pan = ctx.createStereoPanner(); g.connect(pan).connect(master); }
    else g.connect(master);
    const o = ctx.createOscillator();
    o.type = m.kind === 'splatter' ? 'sawtooth' : 'sine';
    o.frequency.value = 500; o.start();
    const v = { g, pan, o, m, nodes: [o], aux: pan ? [pan] : [] };
    if (m.kind === 'splatter') {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7;
      o.connect(f).connect(g); v.aux.push(f);
    } else {
      o.connect(g);
    }
    return v;
  }

  function killVoice(v) {
    for (const n of v.nodes) { try { n.stop(); } catch { } }
    for (const n of v.aux || []) { try { n.disconnect(); } catch { } } /* break the delay-feedback cycles */
    try { v.g.disconnect(); } catch { }
  }

  /* schedule a keyed gain envelope: the level NOW, then every keying edge in
     the lookahead window pre-placed on the audio clock, so a stalled frame can
     never smear a dit into a stuck carrier. ONE copy — the beacons, THE
     CONSTANT, the net unison, and the underbrush ragchews all key through it. */
  function scheduleKeying(gain, edges, lvl, now, t, onNow, tc) {
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(onNow ? lvl : 0, now, tc || 0.012);
    for (const e of edges) {
      gain.setTargetAtTime(e.on ? lvl : 0, now + Math.max(0.001, (e.t - t) / 1000), 0.008);
    }
  }

  /* the S-meter reads the MODEL, not the audio path: it works with sound
     off, opted out, or before the first gesture */
  function meterScan(t) {
    const rx = LP.rx;
    let m = 0;
    for (const st of LP.band.stations) {
      if (st.band !== rx.band) continue;
      const off = rx.vfo - st.f;
      if (Math.abs(off) > 5) continue;
      const sel = LP.selectivity(off, st.bw);
      m = Math.max(m, LP.band.strength(st, t) * sel * (0.4 + 0.6 * st.activity(t)));
    }
    const gh = LP.band.ghost;
    if (gh.state !== 'asleep' && gh.state !== 'gone') {
      /* the needle reads it like any signal: only near its carrier */
      const gsel = Math.exp(-Math.pow(rx.vfo - gh.f, 2) / 0.5);
      m = Math.max(m, gh.strength() * 0.8 * gsel);
    }
    return m;
  }

  /* per-frame render: called by the display loop with wall time */
  function update(t) {
    smeter = meterScan(t);
    if (!ctx || !audible()) return;
    const rx = LP.rx;
    const now = ctx.currentTime;
    const K = 0.012; /* keying time-constant */
    /* the BFO with a sideband: off = vfo - f, so a signal ABOVE the dial has
       off < 0. On USB that beats high; LSB turns every pitch over. */
    const sbDir = LP.rx.sb === 'LSB' ? -1 : 1;
    const bfo = (o) => -o * sbDir * 1000;

    /* which stations are within earshot (±5 kHz) */
    const near = new Set();
    for (const st of LP.band.stations) {
      if (st.band !== rx.band) continue;
      const off = rx.vfo - st.f;
      if (Math.abs(off) > 5) continue;
      near.add(st.id);
      let v = voices.get(st.id);
      if (!v) { v = mkVoice(st); voices.set(st.id, v); }
      const act = st.activity(t);
      const str = LP.band.strength(st, t);
      /* selectivity: how much of it lands in the passband */
      const sel = LP.selectivity(off, st.bw);
      let vol = act * str * sel;
      if (v.pan) v.pan.pan.setTargetAtTime(LP.clamp((st.f - rx.vfo) / 3.5, -0.75, 0.75), now, 0.08);

      if (st.type === 'beacon') {
        /* CW against the BFO: pitch IS your tuning error, and now it has a
           SIDE — on USB a signal above the dial beats high and below beats
           low; LSB inverts it. Flip the sideband and the whole band's pitches
           turn over, exactly as on a real set. */
        const pitch = LP.clamp(300 + bfo(off) + (st.pitchBias || 0), 120, 1900);
        v.o.frequency.setTargetAtTime(pitch, now, 0.03);
        /* keying is SCHEDULED 330ms ahead on the audio clock */
        scheduleKeying(v.g.gain, LP.band.keyEdges(st, t, t + 330), str * sel * 0.30, now, t, st.activity(t) > 0, K);
      } else if (st.type === 'constant') {
        /* while the tenant is present it does not obey the BFO: the same
           pitch at every tuning error (it never arrived as radio), and a
           dead-center stereo image (it is not coming from a direction).
           Afterward: an ordinary beacon, at last. */
        const here = LP.band.present();
        const pitch = here ? 470 : LP.clamp(300 + bfo(off), 120, 1900);
        v.o.frequency.setTargetAtTime(pitch, now, 0.03);
        if (v.pan) v.pan.pan.setTargetAtTime(here ? 0 : LP.clamp((st.f - rx.vfo) / 3.5, -0.75, 0.75), now, 0.08);
        scheduleKeying(v.g.gain, LP.band.keyEdges(st, t, t + 330), str * sel * 0.30, now, t, st.activity(t) > 0, K);
      } else if (st.type === 'buzzer') {
        const p = st.phase(t);
        v.g.gain.setTargetAtTime(str * sel * 0.26, now, K);
        v.buzzG.gain.setTargetAtTime(p.mode === 'buzz' ? (p.on ? 1 : 0.06) : 0.05, now, K);
        if (p.mode === 'digit' && p.on) {
          v.digit.frequency.setTargetAtTime(430 + p.digit * 74, now, 0.01);
          v.digitG.gain.setTargetAtTime(0.55, now, K);
        } else {
          v.digitG.gain.setTargetAtTime(0, now, K);
        }
        /* the music box: a toy ident before the digits, each note struck
           once. On the days the numbers are about you, note six plays flat. */
        if (p.mode === 'musicbox') {
          if (p.on && p.note !== v._mbLast) {
            v._mbLast = p.note;
            let cents = st.DETUNE[p.note];
            if (st._traceDay && p.note === 5) cents -= 60;   /* the flat note is the flag */
            const f0 = 440 * Math.pow(2, (st.MELODY[p.note] + cents / 100) / 12);
            bell(v.g, f0, str * sel * 0.34);
          }
        } else v._mbLast = -1;
        /* the room behind the buzzer: rare, low, and shared — the schedule
           is wall-clock, so two listeners hear the same chair scrape */
        const ev = LP.band.roomEvent(t);
        if (ev && v._roomT0 !== ev.t0) {
          v._roomT0 = ev.t0;
          roomSound(ev, v.g, str * sel);
        }
      } else if (st.type === 'rtty') {
        v.g.gain.setTargetAtTime(vol * 0.16, now, K);
        /* FSK scheduled ahead on the audio clock: mark 1020, space 850 —
           a 170 Hz shift, keyed by the same half-bit stream the decoder
           reads. A stalled frame cannot smear a start bit. */
        if (st.bitAt) {
          const fo = v.o.frequency;
          fo.cancelScheduledValues(now);
          fo.setValueAtTime(st.bitAt(t) ? 1020 : 850, now);
          for (const e of st.edges(t, t + 330)) {
            fo.setValueAtTime(e.mark ? 1020 : 850, now + Math.max(0.001, (e.t - t) / 1000));
          }
        }
        /* on storm nights, behind the forecast: the hull settles */
        const hv = LP.band.hullEvent(t);
        if (hv && v._hullT0 !== hv.t0) { v._hullT0 = hv.t0; hullSound(hv, v.g, str * sel); }
      } else if (st.type === 'night') {
        v.g.gain.setTargetAtTime(str * sel * 0.5, now, 0.05);
        const ix = st.toneIx(t);
        if (ix >= 0 && ix !== v.lastTone && st.activity(t) > 0) {
          v.lastTone = ix;
          /* eleven tones: a slow minor climb that resolves */
          const semis = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24][ix];
          v.o.frequency.setValueAtTime(164.81 * Math.pow(2, semis / 12), now);
          v.toneG.gain.cancelScheduledValues(now);
          v.toneG.gain.setValueAtTime(0.0001, now);
          v.toneG.gain.exponentialRampToValueAtTime(0.5, now + 0.06);
          v.toneG.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
        }
        if (ix === -1) v.lastTone = -1;
      } else if (st.type === 'sstv') {
        const m = t % st.PERIOD;
        if (m < st.TX && LP.sstv) {
          v.g.gain.setTargetAtTime(vol * 0.15, now, K);
          /* REAL Robot 36: VIS header, then per-line sync/porch/Y/chroma.
             CRITICAL: every event is placed on ONE audio-clock timeline
             anchored once per cycle (v._audioBase). Recomputing line times
             from the drifting wall clock every frame let adjacent chroma
             curves overlap, which throws NotSupportedError — so the anchor
             is captured once and never recomputed mid-frame. */
          const cyc = Math.floor(t / st.PERIOD);
          const fo = v.o.frequency;
          if (v._cycle !== cyc) {
            v._cycle = cyc;
            fo.cancelScheduledValues(now);
            v._sched = m;
            v._audioBase = now - m / 1000; /* audio time of this cycle's m=0 */
          }
          const at = (offMs) => v._audioBase + offMs / 1000;       /* wall-offset → audio clock */
          if (v._sched < m + 5) v._sched = m + 5;                  /* never schedule behind the playhead */
          const horizon = Math.min(m + 600, st.TX);
          while (v._sched < horizon) {
            if (v._sched < st.VIS) {
              /* VIS for Robot 36 (code 8): leader, break, leader, start bit,
                 7 data bits LSB-first + even parity, stop — 30 ms per bit */
              const lead = st.VIS - 910;
              if (v._sched < lead) { fo.setValueAtTime(1900, Math.max(now, at(v._sched))); v._sched = lead; continue; }
              const seq = [[300, 1900], [10, 1200], [300, 1900], [30, 1200],
                [30, 1300], [30, 1300], [30, 1300], [30, 1100], [30, 1300], [30, 1300], [30, 1300], [30, 1100],
                [30, 1200]];
              let o = lead;
              for (const [dur, f] of seq) {
                if (v._sched <= o) fo.setValueAtTime(f, Math.max(now, at(o)));
                o += dur;
              }
              v._sched = st.VIS;
              continue;
            }
            const line = Math.floor((v._sched - st.VIS) / st.LINE);
            if (line >= st.H) { v._sched = st.TX; break; }
            const cur = LP.sstv.lineCurves(line);
            const lt = at(st.VIS + line * st.LINE);
            /* only whole lines that still lie in the future are scheduled, so
               the two curves never straddle the playhead or a prior event */
            if (cur && lt >= now) {
              try {
                fo.setValueAtTime(1200, lt);                        /* sync, 9 ms */
                fo.setValueAtTime(1500, lt + 0.009);                /* porch, 3 ms */
                fo.setValueCurveAtTime(cur.y, lt + 0.012, 0.087);   /* Y scan, 88 ms */
                fo.setValueAtTime(cur.even ? 1500 : 2300, lt + 0.100); /* separator */
                fo.setValueAtTime(1900, lt + 0.1045);               /* porch */
                fo.setValueCurveAtTime(cur.c, lt + 0.106, 0.0435);  /* chroma, 44 ms */
              } catch { /* a clock hiccup at a cycle seam: skip this line, never throw into the ticker */ }
            }
            v._sched = st.VIS + (line + 1) * st.LINE;
          }
        } else {
          /* the CW ident between pictures */
          if (v._cycle !== -1) { v._cycle = -1; v.o.frequency.cancelScheduledValues(now); }
          v.o.frequency.setTargetAtTime(740, now, 0.02);
          v.g.gain.setTargetAtTime(st.activity(t) * str * sel * 0.2, now, K);
        }
      } else if (st.type === 'wefax') {
        /* the fax whine: the tone rides the ink under the drum right now —
           mostly high (white paper), dipping to 1500 on a black line. The
           same ink table LP.wefax paints, so the sound IS the chart. */
        const m = t % st.PERIOD;
        if (m < st.TX && LP.wefax) {
          v.g.gain.setTargetAtTime(vol * 0.12, now, K);
          const prog = st.prog(t);
          if (m < st.START || prog < 0) v.o.frequency.setTargetAtTime(2300, now, 0.02); /* the white phasing bar */
          else v.o.frequency.setTargetAtTime(2300 - LP.wefax.lineAt(prog) * 800, now, 0.006);
        } else {
          v.o.frequency.setTargetAtTime(700, now, 0.02); /* the CW ident between charts */
          v.g.gain.setTargetAtTime(st.activity(t) * str * sel * 0.18, now, K);
        }
      } else if (st.type === 'pips') {
        /* fast keying constant: a 100 ms pip needs edges, not swells */
        v.g.gain.setTargetAtTime(st.activity(t) >= 1 ? str * sel * 0.22 : 0, now, 0.004);
      } else if (st.type === 'jammer') {
        v.g.gain.setTargetAtTime(vol * 0.2, now, 0.05);
        v.jf.frequency.setTargetAtTime(560 + 280 * Math.sin(t / 700), now, 0.05);
      } else if (st.type === 'crossing') {
        v.o.frequency.setTargetAtTime(st.toneHigh(t) ? 660 : 494, now, 0.02);
        v.g.gain.setTargetAtTime(vol * 0.22, now, 0.03);
      } else if (st.type === 'music') {
        v.g.gain.setTargetAtTime(vol * 0.5, now, 0.05);
        /* schedule the little tune ahead of time; the melody is a pure
           function of the wall-clock step, so the broadcast never restarts */
        while (v.nextNote < now + 0.35) {
          const when = Math.max(v.nextNote, now + 0.02);
          const beat = 0.32;
          const r = LP.mulberry((20260716 + LP.date().getDate() * 977 + v.step) | 0);
          const deg = v.scale[Math.floor(r() * v.scale.length)];
          if (v.step % 4 === 0) note(v.bus, 110 * Math.pow(2, (v.step % 8 === 0 ? 0 : 7) / 12), when, beat * 3.4, 'triangle', 0.16);
          if (r() < 0.82) note(v.bus, 440 * Math.pow(2, deg / 12), when, beat * (r() < 0.3 ? 1.9 : 0.95), 'sine', 0.14);
          v.nextNote = when + beat;
          v.step++;
        }
      }

      /* the net: while it runs, EVERY named voice keys the same characters at
         the same moment — each in its own timbre, all in one rhythm. The
         beacon paths above already schedule it; this covers the rest. */
      if (LP.band.netActive(t) && st.type !== 'beacon' && st.type !== 'constant' && st.type !== 'jammer') {
        scheduleKeying(v.g.gain, LP.band.keyEdges(st, t, t + 330), str * sel * 0.28, now, t, st.activity(t) > 0, 0.008);
      }
    }

    /* the underbrush within earshot: quiet CW, hets, and hash under the dial */
    for (const m of LP.band.minors) {
      if (m.band !== rx.band) continue;
      const f = LP.band.minorF(m, t);
      const off = rx.vfo - f;
      if (Math.abs(off) > 4) continue;
      const a = LP.band.minorActive(m, t);
      if (a <= 0) { if (voices.has(m.id)) voices.get(m.id).g.gain.setTargetAtTime(0, now, K); continue; }
      near.add(m.id);
      let v = voices.get(m.id);
      if (!v) { v = mkMinorVoice(m); voices.set(m.id, v); }
      const str = LP.band.minorStrength(m, t);
      const sel = Math.exp(-(off * off) / (2 * 0.42 * 0.42));
      if (v.pan) v.pan.pan.setTargetAtTime(LP.clamp(-off / 3.5, -0.75, 0.75), now, 0.08);
      if (m.kind === 'carrier') {
        v.o.frequency.setTargetAtTime(LP.clamp(120 + Math.abs(off) * 1000, 90, 1800), now, 0.05);
        v.g.gain.setTargetAtTime(str * sel * 0.11, now, 0.05);
      } else if (m.kind === 'splatter') {
        v.o.frequency.setTargetAtTime(140 + Math.abs(off) * 260, now, 0.05);
        v.g.gain.setTargetAtTime(str * sel * 0.05, now, K);
      } else { /* cw — a ragchew keeps the sideband sense too */
        v.o.frequency.setTargetAtTime(LP.clamp(300 + bfo(off), 120, 1700), now, 0.03);
        scheduleKeying(v.g.gain, LP.band.keyEdges(m, t, t + 330, true), str * sel * 0.16, now, t, LP.band.morseOn(m._m, t), K);
      }
    }

    /* the ghost: a carrier with no name */
    const gh = LP.band.ghost;
    if (gh.state !== 'asleep' && gh.state !== 'gone') {
      near.add('THE OTHER');
      let v = voices.get('THE OTHER');
      if (!v) { v = mkVoice({ type: 'ghostcw', id: 'THE OTHER' }); voices.set('THE OTHER', v); }
      const off = Math.abs(LP.rx.vfo - gh.f);
      if (v.pan) v.pan.pan.setTargetAtTime(LP.clamp((gh.f - LP.rx.vfo) / 3.5, -0.75, 0.75), now, 0.08);
      if (gh.state === 'asking') {
        /* it asks at your ear only if your ear is THERE: the question obeys
           the passband like any honest carrier */
        v.o.frequency.setTargetAtTime(478, now, 0.02);
        v.g.gain.setTargetAtTime(gh.activity(t) * 0.24 * Math.exp(-off * off / 0.5), now, K);
      } else {
        /* heterodyne: the whistle falls as it closes on you */
        const beat = LP.clamp(off * 1000, 24, 2400);
        v.o.frequency.setTargetAtTime(beat, now, 0.03);
        v.g.gain.setTargetAtTime(gh.strength() * 0.2 * Math.exp(-off * off / 4), now, 0.05);
      }
    }

    /* the echo: the station you just left, again, lower and late */
    const lde = LP.band.lde;
    if (lde.echo && lde.band() === rx.band) {
      const ef = lde.f();
      const eoff = Math.abs(rx.vfo - ef);
      if (eoff < 5) {
        near.add('THE ECHO');
        let v = voices.get('THE ECHO');
        if (!v) { v = mkVoice({ type: 'echo', id: 'THE ECHO' }); voices.set('THE ECHO', v); }
        if (v.pan) v.pan.pan.setTargetAtTime(LP.clamp((ef - rx.vfo) / 3.5, -0.75, 0.75), now, 0.08);
        /* the same beat law as any carrier, shaded 40 Hz flat — a memory */
        v.o.frequency.setTargetAtTime(LP.clamp(300 + bfo(rx.vfo - ef), 120, 1900) - 40, now, 0.03);
        const esel = Math.exp(-(eoff * eoff) / (2 * 0.42 * 0.42));
        v.g.gain.setTargetAtTime(lde.activity(t) * esel * 0.07, now, K);
      }
    }

    /* THE DUET: after the departure, hold a quiet frequency long enough and
       something rises a few cents off the ghost's old pitch — two tones
       closing, a throb you feel more than hear. Move the dial: not there.
       It never asks anything. It already knows. */
    if (!LP.band.present()) {
      const dwellMs = performance.now() - rx.dwellT0;
      const slot = LP.mulberry((Math.floor(t / 900000) * 3 + 41) | 0)() < 0.15;
      const wants = slot && dwellMs > 30000 && smeter < 0.12 && !document.hidden;
      if (wants && !duet) {
        duet = { g: ctx.createGain(), o1: ctx.createOscillator(), o2: ctx.createOscillator() };
        duet.g.gain.value = 0;
        duet.o1.frequency.value = 478;
        duet.o2.frequency.value = 478 * Math.pow(2, 3 / 1200); /* three cents sharp */
        duet.o1.connect(duet.g); duet.o2.connect(duet.g);
        duet.g.connect(master);
        duet.o1.start(); duet.o2.start();
      }
      if (duet) duet.g.gain.setTargetAtTime(wants ? 0.028 : 0, now, wants ? 4.0 : 0.05);
      if (duet && !wants && duet.g.gain.value < 0.0005) {
        try { duet.o1.stop(); duet.o2.stop(); duet.g.disconnect(); } catch { }
        duet = null;
      }
    }

    /* silence + release voices that drifted out of earshot */
    for (const [id, v] of voices) {
      if (!near.has(id)) {
        v.g.gain.setTargetAtTime(0, now, 0.05);
        if (!v._dieAt) v._dieAt = t + 1200;
        else if (t > v._dieAt) { killVoice(v); voices.delete(id); }
      } else v._dieAt = 0;
    }

    /* AGC ballistics: fast attack, slow release, like the front end it is */
    const agcT = LP.clamp(1 / (0.45 + smeter * 1.5), 0.55, 1.6);
    agc.gain.setTargetAtTime(agcT, now, agcT < agc.gain.value ? 0.06 : 0.9);

    /* noise floor swells when nothing is tuned; crashes follow the sky */
    noiseGain.gain.setTargetAtTime(0.028 + 0.05 * (1 - Math.min(1, smeter * 1.6)), now, 0.2);
    const sf = LP.band.sferic;
    crashGain.gain.setTargetAtTime(t < sf.until ? sf.level * 0.16 : 0, now, 0.02);
  }

  /* a music-box tine: fundamental + one inharmonic partial (2.756x, the
     bell ratio), fast attack, long die-away. A toy, slightly out of true. */
  function bell(dest, f0, amp) {
    const now = ctx.currentTime;
    for (const [ratio, a, dur] of [[1, amp, 1.5], [2.756, amp * 0.3, 0.6]]) {
      const o = ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = f0 * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, a), now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g).connect(dest);
      o.start(now); o.stop(now + dur + 0.1);
      o.onended = () => { try { o.disconnect(); g.disconnect(); } catch { } };
    }
  }

  /* THE ROOM: one-shot acoustic events behind the buzzer, low in the mix.
     All synthesized; the murmur is formant-filtered pitch-contour syllables
     — someone talking in the next room, never intelligibly. */
  function roomSound(ev, dest, lvl) {
    const now = ctx.currentTime;
    const amp = LP.clamp(lvl, 0, 1);
    const up = ev.newcomer ? 1.35 : 1; /* the new tenant's furniture sits higher */
    const dead = (n, tEnd) => { n.onended = () => { try { n.disconnect(); } catch { } }; };
    const thump = (at, f, a, d) => {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(f, at);
      o.frequency.exponentialRampToValueAtTime(Math.max(30, f * 0.55), at + d);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(a, at + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);
      o.connect(g).connect(dest);
      o.start(at); o.stop(at + d + 0.05); dead(o);
    };
    if (ev.kind === 'thud') {
      thump(now, 68 * up, amp * 0.10, 0.28);
    } else if (ev.kind === 'door') {
      thump(now, 75, amp * 0.08, 0.2);
      thump(now + 0.22, 62, amp * 0.10, 0.3);
      /* the latch: a tiny high click */
      thump(now + 0.55, 900, amp * 0.03, 0.03);
    } else if (ev.kind === 'chair') {
      /* wood under strain: a narrow-band squeal sliding down */
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(130 * up, now);
      o.frequency.exponentialRampToValueAtTime(72 * up, now + 0.55);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 340; bp.Q.value = 5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(amp * 0.05, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
      o.connect(bp).connect(g).connect(dest);
      o.start(now); o.stop(now + 0.7); dead(o);
    } else if (ev.kind === 'phone') {
      /* a telephone far down a hallway: two rings, heavily softened */
      for (let ring = 0; ring < 2; ring++) {
        const at = now + ring * 2.6;
        for (const f of [652, 802]) {
          const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
          const trem = ctx.createOscillator(); trem.type = 'square'; trem.frequency.value = 21;
          const tg = ctx.createGain(); tg.gain.value = amp * 0.008; /* ring warble, shallower than the level */
          const g = ctx.createGain(); g.gain.value = 0;
          const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 1100;
          trem.connect(tg).connect(g.gain);
          g.gain.setValueAtTime(0.0001, at);
          g.gain.linearRampToValueAtTime(amp * 0.018, at + 0.05);
          g.gain.setValueAtTime(amp * 0.018, at + 1.0);
          g.gain.linearRampToValueAtTime(0.0001, at + 1.1);
          o.connect(g).connect(lp2).connect(dest);
          o.start(at); o.stop(at + 1.2); trem.start(at); trem.stop(at + 1.2);
          dead(o); dead(trem);
        }
      }
    } else { /* murmur: speech in the next room */
      const rnd = LP.mulberry(ev.t0 | 0);
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 480; f1.Q.value = 5;
      const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1450; f2.Q.value = 6;
      const mix = ctx.createGain(); mix.gain.value = 1;
      const f2g = ctx.createGain(); f2g.gain.value = 0.4;
      const wall = ctx.createBiquadFilter(); wall.type = 'lowpass'; wall.frequency.value = 820;
      const g = ctx.createGain(); g.gain.value = 0;
      o.connect(f1).connect(mix);
      o.connect(f2).connect(f2g).connect(mix);
      mix.connect(wall).connect(g).connect(dest);
      const syllables = 4 + Math.floor(rnd() * 5);
      let at = now + 0.1;
      for (let s = 0; s < syllables; s++) {
        const dur = 0.12 + rnd() * 0.12;
        o.frequency.setValueAtTime(96 + rnd() * 34, at);
        f1.frequency.setValueAtTime(380 + rnd() * 260, at);
        f2.frequency.setValueAtTime(1200 + rnd() * 700, at);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(amp * (0.028 + rnd() * 0.02), at + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        at += dur + 0.05 + rnd() * 0.1;
      }
      o.start(now); o.stop(at + 0.2); dead(o);
    }
  }

  /* HULL NOISE: strain without source. A very low sweep under a filtered
     groan, swelling slowly — an enormous structure settling, far off. */
  function hullSound(ev, dest, lvl) {
    const now = ctx.currentTime;
    const amp = LP.clamp(lvl, 0, 1);
    const dur = ev.dur / 1000;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(ev.deep ? 41 : 52, now);
    o.frequency.exponentialRampToValueAtTime(ev.deep ? 27 : 33, now + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(amp * 0.09, now + dur * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    const gr = ctx.createOscillator(); gr.type = 'sawtooth';
    gr.frequency.setValueAtTime(55, now);
    gr.frequency.exponentialRampToValueAtTime(38, now + dur);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 130; lp.Q.value = 2.5;
    const gg = ctx.createGain();
    gg.gain.setValueAtTime(0.0001, now);
    gg.gain.exponentialRampToValueAtTime(amp * 0.035, now + dur * 0.55);
    gg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g).connect(dest);
    gr.connect(lp).connect(gg).connect(dest);
    o.start(now); o.stop(now + dur + 0.1);
    gr.start(now); gr.stop(now + dur + 0.1);
    o.onended = () => { try { o.disconnect(); g.disconnect(); gr.disconnect(); lp.disconnect(); gg.disconnect(); } catch { } };
  }

  /* the band switch throws a physical relay: a click transient over a low
     thud. Built on demand, gesture-gated like everything else. */
  function relayClunk() {
    if (!audible()) return;
    const now = ctx.currentTime;
    /* the click: a very short filtered noise snap */
    const len = Math.floor(ctx.sampleRate * 0.05);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 1.2;
    const cg = ctx.createGain(); cg.gain.value = 0.16;
    src.connect(bp).connect(cg).connect(master);
    src.start(now); src.stop(now + 0.06);
    src.onended = () => { try { src.disconnect(); bp.disconnect(); cg.disconnect(); } catch { } };
    /* the thud: a low body that decays fast */
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150, now);
    o.frequency.exponentialRampToValueAtTime(70, now + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.22, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    o.connect(g).connect(master);
    o.start(now); o.stop(now + 0.16);
    o.onended = () => { try { o.disconnect(); g.disconnect(); } catch { } };
  }

  /* Mission feedback uses the receiver's already gesture-gated signal path:
     no audio file downloads, no second volume control, and BOX really does
     turn the entire band into a cardboard-filtered murmur. */
  function setMissionMuffle(on) {
    if (!ctx || !missionFilter) return;
    missionFilter.frequency.cancelScheduledValues(ctx.currentTime);
    missionFilter.frequency.setTargetAtTime(on ? 430 : 18000, ctx.currentTime, on ? 0.08 : 0.22);
  }

  /* ---------- tactical UI score ----------
     These motifs are original oscillator arrangements. They share the main
     bus, compressor, remembered volume, mute state, and gesture gate with the
     receiver instead of opening a second AudioContext for "game" sounds. */
  const CUE_PATTERNS = {
    objective: [[660, 0, .06], [880, .08, .08]],
    choice: [[330, 0, .05], [494, .06, .07]],
    codec: [[880, 0, .06], [440, .07, .09]],
    incoming: [
      [784, 0, .055], [1047, .065, .055], [784, .14, .055], [1175, .205, .085],
      [784, .46, .055], [1047, .525, .055], [784, .60, .055], [1175, .665, .085],
      [659, .93, .065], [988, 1.01, .065], [1319, 1.09, .12],
    ],
    open: [[1319, 0, .055], [988, .06, .055], [659, .125, .11]],
    close: [[659, 0, .05], [494, .055, .07], [247, .13, .1]],
    text: [[392, 0, .032], [523, .038, .035]],
    anomaly: [[190, 0, .16], [760, .04, .05], [118, .19, .18]],
    caution: [[523, 0, .07], [523, .14, .07], [392, .28, .13]],
    alert: [[880, 0, .12], [620, .14, .12], [880, .28, .16]],
    complete: [[330, 0, .09], [440, .1, .09], [660, .2, .11], [880, .32, .22]],
    boot: [[110, 0, .18], [220, .055, .16], [440, .13, .13], [880, .22, .1], [1320, .31, .13]],
    save: [[659, 0, .055], [988, .065, .055], [1319, .14, .08], [1760, .23, .14]],
    box: [[132, 0, .16], [88, .045, .24], [330, .15, .055]],
  };
  const CUE_STYLE = {
    text: { wave: 'triangle', amp: .018 },
    anomaly: { wave: 'sawtooth', amp: .045 },
    incoming: { wave: 'square', amp: .055 },
    alert: { wave: 'square', amp: .07 },
    caution: { wave: 'square', amp: .052 },
    boot: { wave: 'triangle', amp: .04 },
    save: { wave: 'triangle', amp: .042 },
    box: { wave: 'triangle', amp: .06 },
  };

  function noiseBurst(bus, when, dur, amp, frequency, type = 'bandpass') {
    if (!ctx || !sharedNoise) return;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = sharedNoise;
    filter.type = type; filter.frequency.value = frequency; filter.Q.value = type === 'bandpass' ? 1.2 : 0.7;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(amp, when + Math.min(.012, dur * .2));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(filter).connect(g).connect(bus);
    const maxOffset = Math.max(0, sharedNoise.duration - dur - .01);
    src.start(when, maxOffset * Math.random());
    src.stop(when + dur + .02);
    src.onended = () => { try { src.disconnect(); filter.disconnect(); g.disconnect(); } catch { } };
  }

  function playCue(kind) {
    if (!audible() || document.hidden) return false;
    const seq = CUE_PATTERNS[kind] || CUE_PATTERNS.objective;
    const style = CUE_STYLE[kind] || { wave: 'square', amp: .045 };
    const now = ctx.currentTime + 0.01;
    for (const [freq, offset, dur] of seq) note(master, freq, now + offset, dur, style.wave, style.amp);
    if (kind === 'boot') noiseBurst(master, now, .11, .022, 2400, 'highpass');
    if (kind === 'save') noiseBurst(master, now + .215, .045, .025, 2100, 'bandpass');
    if (kind === 'box') noiseBurst(master, now, .2, .055, 480, 'lowpass');
    return true;
  }

  function cue(kind) {
    /* A carrier can be acquired before the visitor touches the set. Visual
       codec feedback may still appear, but audio must never create/resume a
       context until a real activation-bearing gesture has engaged the rig. */
    if (!LP.engaged || !enabled || document.hidden) return false;
    arm();
    if (audible()) return playCue(kind);
    /* The first activation can resolve resume() a microtask after the event
       handler asks for its boot cue. Queue that single cue rather than losing
       it, while still refusing to manufacture sound before a real gesture. */
    if (ctx) {
      ctx.resume().then(() => {
        reflect();
        if (enabled && LP.engaged && !document.hidden) playCue(kind);
      }).catch(reflect);
    }
    return false;
  }

  function note(bus, freq, when, dur, type, amp, registry) {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = freq;
    const g = ctx.createGain();
    const attack = Math.min(.025, dur * .42);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(amp, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g).connect(bus);
    o.start(when); o.stop(when + dur + 0.1);
    const voice = { o, g };
    if (registry) registry.add(voice);
    o.onended = () => {
      if (registry) registry.delete(voice);
      try { o.disconnect(); g.disconnect(); } catch { }
    };
    return voice;
  }

  /* A call owns one token. Starting a new call retires the prior token; the
     returned closure only stops the ring it created, so a stale timeout can
     never silence a newer caller. */
  const RING_VARIANTS = {
    VESPER: { ratio: 1, wave: 'square', amp: .046, interval: 2350 },
    RAVEN: { ratio: .944, wave: 'triangle', amp: .05, interval: 2250 },
    ZERO: { ratio: .75, wave: 'sawtooth', amp: .037, interval: 2700 },
    PIGEON: { ratio: 1.19, wave: 'triangle', amp: .043, interval: 2180 },
    DEFAULT: { ratio: .89, wave: 'square', amp: .044, interval: 2450 },
  };

  function clearRingVoices() {
    if (!ctx) { ringVoices.clear(); return; }
    const now = ctx.currentTime;
    for (const voice of ringVoices) {
      try {
        voice.g.gain.cancelScheduledValues(now);
        voice.g.gain.setValueAtTime(Math.max(0.0001, voice.g.gain.value), now);
        voice.g.gain.exponentialRampToValueAtTime(0.0001, now + .025);
        voice.o.stop(now + .035);
      } catch { /* the scheduled note may already have retired */ }
    }
    ringVoices.clear();
  }

  function stopRing() {
    const hadRing = !!ringState || !!ringTimer || ringVoices.size > 0;
    ringToken++;
    ringState = null;
    if (ringTimer) clearTimeout(ringTimer);
    ringTimer = 0;
    clearRingVoices();
    return hadRing;
  }

  function scheduleRingBurst(token) {
    if (!ringState || ringState.token !== token || !audible() || document.hidden) return;
    const variant = ringState.variant;
    const now = ctx.currentTime + .015;
    for (const [freq, offset, dur] of CUE_PATTERNS.incoming) {
      note(master, freq * variant.ratio, now + offset, dur, variant.wave, variant.amp, ringVoices);
    }
    ringTimer = setTimeout(() => {
      ringTimer = 0;
      scheduleRingBurst(token);
    }, ringState.interval);
  }

  function startRing(contact = 'DEFAULT', options = {}) {
    stopRing();
    if (!LP.engaged || !enabled || document.hidden) return () => {};
    let who = contact;
    let config = options;
    if (contact && typeof contact === 'object') {
      config = contact;
      who = config.contact || config.who || 'DEFAULT';
    }
    config = config || {};
    const key = String(who || 'DEFAULT').toUpperCase();
    const variant = { ...(RING_VARIANTS[key] || RING_VARIANTS.DEFAULT) };
    if (config.priority === false) {
      variant.amp *= .72;
      variant.interval = Math.max(2900, variant.interval + 550);
    }
    const token = ++ringToken;
    ringState = {
      token,
      contact: key,
      variant,
      interval: Number.isFinite(config.interval)
        ? LP.clamp(config.interval, 1500, 8000)
        : variant.interval,
    };
    arm();
    const begin = () => {
      if (ringState?.token === token && audible() && !document.hidden) scheduleRingBurst(token);
    };
    if (audible()) begin();
    else if (ctx) ctx.resume().then(begin).catch(reflect);
    return () => {
      if (ringState?.token === token) stopRing();
    };
  }

  /* ---------- adaptive mission bed ----------
     A tiny sub/fifth drone and filtered pulse provide continuity beneath the
     calls. No timers are needed: all adaptation is AudioParam automation, so
     a suspended/hidden context consumes no scheduling loop. */
  function ensureMissionBed() {
    if (!ctx || missionBed) {
      if (missionBedStopTimer) { clearTimeout(missionBedStopTimer); missionBedStopTimer = 0; }
      return missionBed;
    }
    const bus = ctx.createGain(); bus.gain.value = 0.0001;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 320; filter.Q.value = 0.8;
    bus.connect(filter).connect(master);

    const low = ctx.createOscillator(); low.type = 'sine'; low.frequency.value = 55;
    const lowGain = ctx.createGain(); lowGain.gain.value = 0.72;
    low.connect(lowGain).connect(bus);

    const fifth = ctx.createOscillator(); fifth.type = 'triangle'; fifth.frequency.value = 82.41;
    const fifthGain = ctx.createGain(); fifthGain.gain.value = 0.16;
    fifth.connect(fifthGain).connect(bus);

    const pulse = ctx.createOscillator(); pulse.type = 'sawtooth'; pulse.frequency.value = 110;
    const pulseFilter = ctx.createBiquadFilter();
    pulseFilter.type = 'bandpass'; pulseFilter.frequency.value = 230; pulseFilter.Q.value = 2.4;
    const pulseGain = ctx.createGain(); pulseGain.gain.value = 0.0001;
    pulse.connect(pulseFilter).connect(pulseGain).connect(bus);

    const pulseLfo = ctx.createOscillator(); pulseLfo.type = 'sine'; pulseLfo.frequency.value = 1.05;
    const pulseDepth = ctx.createGain(); pulseDepth.gain.value = 0;
    pulseLfo.connect(pulseDepth).connect(pulseGain.gain);

    const drift = ctx.createOscillator(); drift.type = 'sine'; drift.frequency.value = 0.07;
    const driftDepth = ctx.createGain(); driftDepth.gain.value = 18;
    drift.connect(driftDepth).connect(filter.frequency);

    for (const node of [low, fifth, pulse, pulseLfo, drift]) node.start();
    missionBed = {
      bus, filter, low, lowGain, fifth, fifthGain, pulse, pulseFilter, pulseGain,
      pulseLfo, pulseDepth, drift, driftDepth,
      nodes: [low, fifth, pulse, pulseLfo, drift],
      aux: [lowGain, fifthGain, pulseFilter, pulseGain, pulseDepth, driftDepth, filter, bus],
    };
    return missionBed;
  }

  function applyMissionBed(immediate = false) {
    if (!missionBed || !ctx) return;
    if (missionBedStopTimer) { clearTimeout(missionBedStopTimer); missionBedStopTimer = 0; }
    const now = ctx.currentTime;
    const t = LP.clamp(missionTension, 0, 1);
    const reduced = !!LP.rm?.matches;
    const active = missionBedWanted && enabled && !document.hidden;
    const glide = immediate ? .01 : reduced ? .55 : .24;
    missionBed.bus.gain.cancelScheduledValues(now);
    missionBed.bus.gain.setTargetAtTime(active ? .008 + t * .017 : .0001, now, glide);
    missionBed.filter.frequency.setTargetAtTime(300 + t * (reduced ? 430 : 920), now, glide);
    missionBed.filter.Q.setTargetAtTime(.8 + t * 2.4, now, glide);
    missionBed.fifth.detune.setTargetAtTime(4 + t * 21, now, glide);
    missionBed.pulse.frequency.setTargetAtTime(96 + t * 42, now, glide);
    missionBed.pulseFilter.frequency.setTargetAtTime(210 + t * 390, now, glide);
    const pulse = active ? (reduced ? .0002 + t * .0008 : .0004 + t * .0044) : .0001;
    missionBed.pulseGain.gain.setTargetAtTime(pulse, now, glide);
    missionBed.pulseLfo.frequency.setTargetAtTime(reduced ? .55 : 1.05 + t * 1.45, now, glide);
    missionBed.pulseDepth.gain.setTargetAtTime(reduced ? 0 : pulse * .92, now, glide);
    missionBed.drift.frequency.setTargetAtTime(reduced ? .035 : .07 + t * .08, now, glide);
    missionBed.driftDepth.gain.setTargetAtTime(reduced ? 6 : 18 + t * 76, now, glide);
  }

  function quietMissionBed(immediate = false) {
    if (!missionBed || !ctx) return;
    const now = ctx.currentTime;
    missionBed.bus.gain.cancelScheduledValues(now);
    if (immediate) missionBed.bus.gain.setValueAtTime(0.0001, now);
    else missionBed.bus.gain.setTargetAtTime(0.0001, now, .35);
    missionBed.pulseDepth.gain.cancelScheduledValues(now);
    missionBed.pulseDepth.gain.setTargetAtTime(0, now, immediate ? .01 : .2);
  }

  function destroyMissionBed(target) {
    if (!target) return;
    if (missionBedStopTimer) { clearTimeout(missionBedStopTimer); missionBedStopTimer = 0; }
    for (const node of target.nodes || []) { try { node.stop(); } catch { } }
    for (const node of target.nodes || []) { try { node.disconnect(); } catch { } }
    for (const node of target.aux || []) { try { node.disconnect(); } catch { } }
    if (missionBed === target) missionBed = null;
  }

  function normaliseTension(value) {
    let next = Number(value);
    if (!Number.isFinite(next)) next = 0;
    if (next > 1) next /= 100;
    return LP.clamp(next, 0, 1);
  }

  function setTension(value = 0) {
    missionTension = normaliseTension(value);
    if (missionBedWanted && LP.engaged && enabled && !document.hidden) {
      arm();
      ensureMissionBed();
      applyMissionBed();
    }
    return missionTension;
  }

  function setMissionBed(on = true) {
    let next = on;
    if (on && typeof on === 'object') {
      next = on.active !== false;
      if (on.tension !== undefined) missionTension = normaliseTension(on.tension);
    }
    missionBedWanted = !!next;
    if (!missionBedWanted) {
      const retiring = missionBed;
      quietMissionBed();
      if (retiring) {
        if (missionBedStopTimer) clearTimeout(missionBedStopTimer);
        missionBedStopTimer = setTimeout(() => destroyMissionBed(retiring), 900);
      }
      return false;
    }
    if (!LP.engaged || !enabled || document.hidden) return true;
    arm();
    ensureMissionBed();
    applyMissionBed();
    return true;
  }

  function startMissionBed(tension = missionTension) {
    missionTension = normaliseTension(tension);
    return setMissionBed(true);
  }

  function stopMissionBed() {
    return setMissionBed(false);
  }

  LP.relayClunk = relayClunk;
  return {
    arm, toggle, update, reflect, relayClunk, setMissionMuffle, cue,
    startRing, stopRing,
    setMissionBed, startMissionBed, stopMissionBed, setTension,
    get smeter() { return smeter; },
    get enabled() { return enabled; },
    get ringActive() { return !!ringState; },
    get missionBedActive() { return missionBedWanted; },
    get tension() { return missionTension; },
  };
})();
