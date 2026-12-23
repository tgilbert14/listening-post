/* The shift itself. No DOM: node plays it in tests/verify-night.js. */
LP.END = 360; LP.PACE = 1.5; /* real seconds per minute on the clock */
LP.clock = (m) => { const x = Math.floor(23 * 60 + m) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
LP.gap = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
LP.makeShift = () => {
  const S = { t: 0, f: 6604, loop: 90, sigs: LP.SIGNALS.map(s => ({ ...s, heard: [], i: 0, lt: 0, got: 0, turned: 0, bearing: undefined })), log: [], ev: [], flags: {}, boat: { state: 'in' }, door: null, over: false, still: 0, saved: [], lost: [] };
  const get = (id) => S.sigs.find(s => s.id === id), emit = (type, o = {}) => S.ev.push({ type, ...o }), note = (text) => { S.log.push([S.t, text]); };
  const live = (s) => S.t >= s.from && S.t < s.to && !s.gone;
  const gain = (s) => s.bear === null ? 1 : (s.weak ? .22 : .34) + (s.weak ? .78 : .66) * Math.max(0, Math.cos(LP.gap(S.loop, s.bear) * Math.PI / 180)) ** 3;
  const clarity = (s) => live(s) ? gain(s) * Math.exp(-(((S.f - s.f) / 1.1) ** 2)) : 0;
  const line = (s) => s.lines[s.i % s.lines.length] || '', length = (s) => Math.max(2.6, 1.2 + line(s).length * .052);
  S.live = () => S.sigs.filter(live); S.gain = gain; S.clarity = clarity; S.line = line; S.length = length; S.get = get;
  S.best = () => { let b = null, c = .1; for (const s of S.sigs) { const q = live(s) ? Math.exp(-(((S.f - s.f) / 1.1) ** 2)) : 0; if (q > c) { c = q; b = s; } } return b; };
  const call = (who, text) => { if (!S.over) emit('phone', { who, text }); };
  /* the shift ends, the sea does not: settle whatever was still in the air */
  const finish = () => { S.over = true; const b = S.boat, p = get('petrel'), h = get('heron'); if (b.state === 'out' && !b.at) depart(); if (!p.sent && S.t < p.to) S.lost.push(['the Petrel', 2]); if (!h.sent && S.t < h.to) S.lost.push(['the Heron', 3]); emit('over'); };

  function depart() {
    const b = S.boat, id = b.to;
    if (id === 'false') { b.state = 'lost'; S.lost.push(['the Constance', 5]); S.flags.boatLost = 1; call(0, 'It’s Vesper. I’m at home, I’ve just had St Orrin on the line. Constance has stopped answering. All five of them. And they say Gannet is tied up in the harbour. Has been for an hour.'); return; }
    b.at = 'there';
    if (id === 'heron') { S.saved.push(['the Heron', 3]); const s = { id: 'constance', f: 6612, from: S.t, to: S.t + 38, bear: 305, v: 'mid', say: 'The lifeboat', lines: ['Constance to Skerry Nine. We have them.', 'Heron’s gone down but we got all four off. Cold, but talking.', 'We’ll put them in at your slip. They can walk up and get warm.', 'Leave the door on the latch, would you?'], heard: [], i: 0, lt: 0, got: 0, turned: 0, opts: [['Constance, say again. How many?', ['Four. I counted them in myself.', '...Four.'], 'count']] }; S.sigs.push(s); emit('new', { s }); S.doorAt = S.t + 44; }
    else if (id === 'petrel') { S.saved.push(['the Petrel', 2]); call(0, 'St Orrin rang. Constance has the Petrel in tow. A man with a split head and a girl of nine who won’t let go of the radio. Well done, you.'); }
    else if (id === 'ida') call(0, 'Constance says there’s nothing on the Sisters. Flat water. They brought back a lifejacket. It’s stencilled 1961 and it’s still wet.');
    else call(0, 'Constance found them safe and very surprised. The coxswain would like a word with you some time.');
  }
  S.launch = (s) => {
    if (S.boat.state !== 'in' || s.sent || !(s.heard.length > 1)) return false; s.sent = 1; S.boat = { state: 'out', to: s.id, out: S.t, there: S.t + 48, back: S.t + 104, bear: s.bear ?? 222 }; note(`Lifeboat sent to ${{ heron: 'Heron', ida: 'Ida Grey', false: 'Gannet', petrel: 'Petrel', gannet: 'Gannet', home: 'Gannet', oyster: 'Oystercatcher', constance: 'Constance' }[s.id]}`); emit('launch', { s });
    if (s.may && s.id !== 'false') { s.lines = { heron: ['Boat’s coming? She’s coming! We’ll keep the lamp lit.', 'Heron, off Black Tooth. Three aboard. Still here.'], petrel: ['There’s a boat coming? Okay. Okay.', 'I’m counting. I got to four hundred.'], ida: ['She’s coming, lads. I can see her light.', 'It’s been so long since anybody came.'] }[s.id]; s.i = s.lt = s.got = 0; s.fresh = s.heard.length; }
    if (s.id === 'false') { s.lines = ['Thank you.', 'Thank you. Thank you. Thank you.']; s.i = s.lt = 0; } return true;
  };
  S.report = (s) => {
    if (s.told || !(s.heard.length > 1)) return false; s.told = 1; note(`Reported ${s.f} kHz to Command`); emit('report', { s });
    const r = { num1: 'Numbers. Good. Do not try to read them.', num2: 'She used your station’s name. Interesting. Do not read them.', ida: 'I gave you an order about the Ida Grey. It was a short order.', false: 'Then you noticed. The last one did not. Do not send. Do not speak to it.', self: 'There is nothing on that frequency. There is nobody else on Skerry Nine. Leave the set on.', heron: 'Command does not run the lifeboat. You do.', petrel: 'Command does not run the lifeboat. You do.', aurora: 'We have been looking for that transmitter for thirty years. Did you like the song?', constance: 'Four, you say. The register says three. Keep your door shut.' }[s.id] || 'A fishing boat. How thorough of you.';
    S.flags['r_' + s.id] = 1; if (['num1', 'num2', 'false', 'constance'].includes(s.id)) S.flags.good = (S.flags.good || 0) + 1; call(2, r); return true;
  };
  S.answer = (s, k) => {
    const o = s.opts?.[k]; if (!o || s.said || !s.heard.length) return false; s.said = o[2]; S.flags[`${s.id}_${o[2]}`] = 1; note(`Said: “${o[0]}”`); s.lines = o[1]; s.i = s.lt = s.got = 0; s.fresh = s.heard.length; if (s.id === 'ida' && o[2] === 'kind') s.to = Math.min(s.to, S.t + 14); if (s.id === 'false') S.flags.voice = 1; if (s.id === 'self') S.flags.selfAnswered = 1; emit('said', { s, text: o[0] }); return true;
  };
  S.knock = (k) => {
    const d = S.door; if (!d) return; if (k === 'ask') { d.asked = 1; emit('asked'); return; }
    S.door = null; note(k === 'open' ? 'Opened the door' : 'Kept the door shut'); S.flags.door = k; if (k === 'open') S.flags.letIn = 1; emit('door', { k });
  };
  S.off = () => { if (S.over) return; S.flags.off = 1; note('Switched the set off'); finish(); };
  function selfLines() {
    const own = S.log.filter(q => !/^Reported/.test(q[1])), pick = own.length > 4 ? [own[0], ...own.slice(-3)] : own; get('self').lines = ['Skerry Nine. Night log.', ...pick.map(([t, x]) => `${LP.clock(t)}. ${x}.`), ...(own.length ? [] : ['23:00 to 05:00. Did nothing. Heard everything.']), ...(S.flags.letIn ? ['One visitor. Still here.'] : []), '04:59. Operator turned round.', 'Skerry Nine. Night log.'];
  }
  S.step = (dt) => { /* dt in real seconds */
    if (S.over) return; const was = S.t; S.t += dt / LP.PACE;
    for (const s of S.sigs) {
      if (was < s.from && S.t >= s.from) { if (s.id === 'self') selfLines(); if (s.cold && !S.flags.gannet_warm) for (const k in s.cold) { s.lines = [...s.lines]; s.lines[k] = s.cold[k]; } emit('new', { s }); }
      if (was < s.to && S.t >= s.to) { emit('gone', { s }); if (['heron', 'petrel'].includes(s.id) && !s.sent) S.lost.push([s.id === 'heron' ? 'the Heron' : 'the Petrel', s.id === 'heron' ? 3 : 2]); if (s.id === 'heron' && !s.sent) S.doorAt = 200; }
      if (!live(s) || !s.lines.length) continue; const c = clarity(s); s.lt += dt; if (c > .5) s.got += dt;
      if (s.lt >= length(s)) { const x = line(s); if (s.got > length(s) * .55 && x !== '♪' && s.heard[s.heard.length - 1] !== x && !s.heard.slice(s.fresh || 0).includes(x)) { s.heard.push(x); emit('heard', { s, x }); } s.i = (s.i + 1) % s.lines.length; s.lt = s.got = 0; }
      if (s.bearing === undefined && c > .3) { if (s.bear === null) { if (s.turned > 130) { s.bearing = null; emit('bearing', { s }); } } else if (LP.gap(S.loop, s.bear) < 7) { s.fix = (s.fix || 0) + dt; if (s.fix > .5) { s.bearing = s.bear; emit('bearing', { s }); } } else s.fix = 0; }
    }
    const b = S.boat; if (b.state === 'out') { if (was < b.there && S.t >= b.there) depart(); else if (S.t >= b.back) { S.boat = { state: 'in' }; emit('boatback'); } }
    if (S.doorAt && was < S.doorAt && S.t >= S.doorAt) { S.door = { until: S.t + 22, four: !!get('heron').sent }; emit('knock'); } if (S.door && S.t > S.door.until) S.knock('shut');
    if (S.t >= LP.END) finish();
  };
  S.turn = (a) => { const d = LP.gap(a, S.loop); S.loop = (a % 360 + 360) % 360; const s = S.best(); if (s) s.turned += d; };
  S.quiet = () => !S.live().some(s => s.heard.length < 2 || (s.may && !s.sent && !s.said && !s.told)) && !S.door;
  S.morning = () => {
    const F = S.flags, n = S.saved.reduce((a, q) => a + q[1], 0), d = S.lost.reduce((a, q) => a + q[1], 0), out = [];
    for (const [w, k] of S.saved) out.push(['+', w === 'the Heron' ? 'Heron went down off Black Tooth. Her three crew are alive.' : 'Petrel is safe. The girl asks whether the person on the radio is real.']);
    for (const [w] of S.lost) out.push(['-', { 'the Heron': 'Heron called for an hour. All three were lost.', 'the Petrel': 'Petrel was found empty at first light. Two lost.', 'the Constance': 'Constance went to help a boat that was never there. Her five crew have not been found.' }[w]]);
    out.push(F.letIn ? ['!', S.get('heron').sent ? 'Three people slept by your stove. There are four blankets, and one of them is soaked.' : 'You opened the door. There are wet footprints coming in. There are none going out.'] : ['', 'There were marks on the outside of your door this morning, at about the height of a hand.']);
    if (F.ida_kind) out.push(['+', 'For the first time in twenty-two years, nobody heard the Ida Grey at two o’clock.']); if (F.voice) out.push(['!', 'St Orrin had a call at four. It was you. You told them everything was fine.']); if (F.false_fed === undefined && !F.boatLost && S.get('false').heard.length > 1) out.push(['+', 'Something asked for the lifeboat in a friend’s voice. You did not give it one.']);
    out.push(F.off ? ['', 'You switched the set off. It was warm again when Vesper came in.'] : ['', 'You left the set on, as ordered. It has been talking.']);
    return { saved: n, lost: d, lines: out, missed: S.sigs.filter(s => s.heard.length < 2 && s.from < S.t).map(s => s.say) };
  };
  return S;
};
