/* The shift itself. No DOM: node plays it in tests/verify-night.js. */
LP.END = 360; LP.PACE = 1.75; /* real seconds per minute on the clock */
LP.clock = (m) => { const x = Math.floor(23 * 60 + m) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
LP.gap = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
LP.makeShift = (rnd = Math.random) => {
  const deal = (slots, from, more) => { const pool = [...from]; return slots.map(q => ({ bear: 178, bed: 'line', priv: 1, ...more, ...q, ...pool.splice(Math.floor(rnd() * pool.length), 1)[0] })); }, chats = [...deal(LP.SLOTS, LP.CHATS), ...deal(LP.OMENS, LP.ENDS, { end: 1 })];
  const S = { t: 0, f: 6604, loop: 90, sigs: [...LP.SIGNALS, ...chats].map(s => ({ ...s, lines: [...s.lines], heard: [], i: 0, lt: 0, got: 0, turned: 0, bearing: undefined })), log: [], ev: [], flags: {}, boat: { state: 'in' }, door: null, over: false, saved: [], lost: [], finds: new Set(), marks: new Set(), spoken: '', mic: 0, sc: null };
  const get = (id) => S.sigs.find(s => s.id === id), emit = (type, o = {}) => S.ev.push({ type, ...o }), note = (text) => { S.log.push([S.t, text]); };
  const live = (s) => S.t >= s.from && S.t < s.to && !s.gone;
  const find = (k) => { if (!S.finds.has(k)) { S.finds.add(k); emit('find', { k }); } };
  const floor = (s) => s.weak ? .22 : .34;
  const gain = (s) => s.bear == null ? 1 : floor(s) + (1 - floor(s)) * Math.max(0, Math.cos(LP.gap(S.loop, s.bear) * Math.PI / 180)) ** 3;
  const clarity = (s) => live(s) ? gain(s) * Math.exp(-(((S.f - s.f) / 1.1) ** 2)) : 0;
  const line = (s) => s.lines[s.i % s.lines.length] || '', length = (s) => { const x = line(s), q = LP.long(s.v, x); return q ? Math.max(1.5, q + .55) : x === '♪' ? 6 : 3; };
  S.heart = 0; S.manner = () => S.heart >= 2 ? 'kind' : S.heart <= -2 ? 'cruel' : 'plain'; S.live = () => S.sigs.filter(live); S.gain = gain; S.clarity = clarity; S.line = line; S.length = length; S.get = get;
  S.best = () => { let b = null, c = .1; for (const s of S.sigs) { const q = live(s) ? Math.exp(-(((S.f - s.f) / 1.1) ** 2)) : 0; if (q > c) { c = q; b = s; } } return b; };
  const call = (who, text, opts) => { if (!S.over) emit('phone', { who, text, opts }); };
  /* the shift ends, the sea does not: settle whatever was still in the air */
  const drown = (id) => { if (id === 'petrel' && S.flags.whale_sing) { S.saved.push(['the Petrel', 2]); S.flags.whale = 1; find('whale'); } else S.lost.push(id === 'heron' ? ['the Heron', 3] : ['the Petrel', 2]); };
  const finish = () => { S.over = true; const b = S.boat, p = get('petrel'), h = get('heron'); if (b.state === 'out' && !b.at) depart(); if (!p.sent && S.t < p.to) drown('petrel'); if (!h.sent && S.t < h.to) drown('heron'); if (!S.lost.length) find('all'); emit('over'); };

  function depart() {
    const b = S.boat, id = b.to;
    if (get(id)?.bait) { b.state = 'lost'; S.lost.push(['the Constance', 5]); S.flags.boatLost = 1; call(0, LP.GONE[id]); return; }
    b.at = 'there';
    if (id === 'heron') { find('heron'); S.saved.push(['the Heron', 3]); const s = { id: 'constance', f: 6602, from: S.t, to: S.t + 38, bear: 305, v: 'cox', bed: 'engine', say: 'The lifeboat', lines: ['Constance to Skerry Nine. We have them.', 'Heron’s gone down but we got all four off. Cold, but talking.', 'We’ll put them in at your slip. They can walk up and get warm.', 'Leave the door on the latch, would you?'], heard: [], i: 0, lt: 0, got: 0, turned: 0, opts: [['Constance, say again. How many?', ['Four. I counted them in myself.', '...There were four of them.'], 'count']] }; S.sigs.push(s); emit('new', { s }); S.doorAt = S.t + 44; }
    else if (id === 'petrel') { find('petrel'); S.saved.push(['the Petrel', 2]); call(0, 'St Orrin called. Constance has the Petrel in tow. A man with a split head and a girl of nine who won’t let go of the radio. Good work.'); }
    else if (id === 'ida') call(0, 'Constance says there’s nothing on the Sisters. Flat water. They brought back a lifejacket. It’s stencilled 1961 and it’s still wet.');
    else call(0, 'Constance found them safe and very surprised. The coxswain would like a word with you some time.');
  }
  S.launch = (s) => {
    if (S.boat.state !== 'in' || s.sent || !(s.heard.length > 1)) return false; s.sent = 1; const pace = { kind: -8, cruel: 10, plain: 0 }[S.manner()]; S.boat = { state: 'out', to: s.id, out: S.t, there: S.t + 48 + pace, back: S.t + 104 + pace * 2, bear: s.bear ?? 222 }; note(`Lifeboat sent to ${LP.BOATS[s.id]}.`); emit('launch', { s });
    if (s.may && !s.bait) { s.lines = LP.COMING[s.id]; s.i = s.lt = s.got = 0; s.fresh = s.heard.length; }
    if (s.bait) { s.lines = ['Thank you.', 'Thank you. Thank you. Thank you.']; s.i = s.lt = 0; } return true;
  };
  S.report = (s) => {
    if (s.told || !(s.heard.length > 1)) return false; s.told = 1; note(`Asked Command about ${s.f} kHz.`); emit('report', { s });
    const r = LP.REPORTS[s.id] || LP.REPORTS.other; s.reply = r;
    S.flags['r_' + s.id] = 1; if (['num1', 'num2', 'false', 'marlow', 'constance'].includes(s.id)) S.flags.good = (S.flags.good || 0) + 1; call(2, r); if (S.flags.r_num1 && S.flags.r_num2) find('numbers'); return true;
  };
  /* you speak first. Whatever comes back waits until you have finished */
  const speak = (s, text) => { const n = LP.mute(text) ? .3 : .7 + text.length * .04; s.lt = -n; S.mic = n; if (!LP.mute(text)) S.spoken = text; emit('said', { s, text }); };
  S.answer = (s, k) => {
    if (S.sc) return pick(k); const o = s.opts?.[k]; if (!o || s.said || !s.heard.length) return false; const F = S.flags; s.said = o[2]; F[`${s.id}_${o[2]}`] = 1; S.heart += LP.HEART[`${s.id}_${o[2]}`] || 0; if (o[2] === 'mean' && s.id === 'petrel') s.to = Math.min(s.to, S.t + 12); if (o[2] === 'mean' && s.id === 'heron') s.weak = 1; s.more = o[3];
    note({ sing: 'Sang to a whale.', breath: 'Held the key and said nothing.' }[o[2]] || `I said, “${o[0]}”`); s.lines = s.id === 'bingo' ? house() : o[1]; s.i = s.got = 0; s.fresh = s.heard.length; speak(s, o[0]);
    if (F.ida_kind) { find('ida'); if (s.id === 'ida') { s.more = null; s.to = Math.min(s.to, S.t + 14); } if (F.chips_order) find('shillings'); } if (s.bait) { F.voice = 1; find('echo'); } if (s.id === 'self') F.selfAnswered = 1;
    if (F.row_ask || F.row_breath) find('row'); if (s.id === 'watch') find('watch'); if (F.orbit_here) find('orbit'); if (F.constance_count) find('count'); if (F.oyster_pigeon) find('pigeon'); if (F.aurora_cheer) find('request'); return true;
  };
  S.phoned = (o) => { S.flags['ring_' + o[2]] = 1; note(`I said, “${o[0]}”`); S.spoken = o[0]; if (o[2] === 'egg') find('egg'); };
  /* ---- the opening: one conversation at a time, and it waits for you ---- */
  const beat = () => { const q = S.sc, b = q.list[q.i]; if (!b) { q.s.to = -1; S.sigs = S.sigs.filter(s => s !== q.s); S.sc = null; emit('start'); return; } if (b.f !== q.s.f || b.v !== q.s.v || b.bear !== q.s.bear) Object.assign(q.s, { heard: [], bearing: undefined, turned: 0, fix: 0 }); if (b.wait === 'turn') q.s.turned = 0; Object.assign(q.s, { f: b.f, v: b.v, bear: b.bear, say: b.say || '', bed: b.bed, drift: b.drift, ph: b.ph, lines: [b.x], i: q.i, opts: null, said: null }); q.s.lt = q.s.lt < 0 ? q.s.lt : -.1; if (b.ph && !q.list[q.i - 1]?.ph) q.s.lt = -.7; emit('beat', { b }); };
  S.open = (list) => { const s = { id: 'open', from: -1, to: 1e9, heard: [], i: 0, lt: -1.2, got: 0, turned: 0, bearing: undefined, lines: [''] }; S.sigs.push(s); S.sc = { i: 0, list: [...list], s }; S.f = 6699; beat(); };
  S.skip = () => { if (S.sc) { S.sc.i = S.sc.list.length; beat(); } };
  function pick(k) { const q = S.sc, b = q.list[q.i], o = b?.opts?.[k]; if (!o || !q.s.opts) return false; S.flags['open_' + o[2]] = 1; if (o[2] === 'told') find('vesper'); if (!b.ph || o[2] === 'told') note(`I said, “${o[0]}”`); q.list.splice(q.i + 1, 0, ...o[1].map((x, i) => ({ ...b, x, wait: null, opts: i === o[1].length - 1 ? o[3] : null }))); q.i++; speak(q.s, o[0]); beat(); return true; }
  S.pick = pick; S.pickUp = () => { if (S.sc) S.sc.up = 1; };
  function scene(dt) {
    const q = S.sc, b = q.list[q.i], s = q.s, d = b.f - S.f, near = b.ph || Math.abs(d) < .9; if (b.drift && d) S.f += Math.sign(d) * Math.min(Math.abs(d), dt * (12 + Math.abs(d) * 3)); if (s.lt < 0 || near || b.wait) s.lt += dt;
    if (s.bearing === undefined && near && !b.ph) { if (s.bear === null) { if (s.turned > 170) { s.bearing = null; emit('bearing', { s }); } } else if (s.bear !== undefined && LP.gap(S.loop, s.bear) < 8) { s.fix = (s.fix || 0) + dt; if (s.fix > .4) { s.bearing = s.bear; emit('bearing', { s }); } } }
    if (b.wait && s.lt > .3 && { tune: near && clarity(s) > .25, turn: s.turned > 170, fix: s.bearing === s.bear, answer: q.up }[b.wait]) { q.held = (q.held || 0) + dt; if (q.held > (b.wait === 'tune' ? .5 : .2)) { q.held = 0; q.i++; beat(); return; } }
    if (s.lt < length(s)) return; if (near && s.heard[s.heard.length - 1] !== b.x && !b.wait) { s.heard.push(b.x); emit('heard', { s, x: b.x }); }
    if (b.wait) { s.lt = -2.5; return; } if (b.opts) { if (!s.opts) { s.opts = b.opts; emit('choose', { b }); } return; } q.i++; beat();
  }
  /* bingo: a line only counts if you marked it and the caller really called it */
  S.lineUp = () => { const c = LP.CARD, L = [...c, ...[0, 1, 2].map(i => c.map(r => r[i])), [0, 1, 2].map(i => c[i][i]), [0, 1, 2].map(i => c[i][2 - i])], got = get('bingo').heard.map(x => +(x.match(/(\d+)\.$/) || [])[1]); return L.some(l => l.every(n => S.marks.has(n) && got.includes(n))); };
  function house() { if (S.lineUp()) { S.flags.ham = 1; find('house'); return ['HOUSE! Skerry Nine takes the ham!', 'It’s in your cupboard, love. It’s always been in your cupboard.']; } find('falsehouse'); return ['That is a FALSE HOUSE, Skerry Nine.', 'There’s a silence going round eleven lighthouses. I hope you’re pleased.']; }
  /* how many are walking up from the slip, for anybody who looks */
  S.path = () => S.door || (S.doorAt && S.t > S.doorAt - 14 && S.t < S.doorAt) ? get('heron').sent ? 4 : 1 : 0;
  S.knock = (k) => {
    const d = S.door; if (!d) return; if (k === 'ask') { d.asked = 1; emit('asked'); return; }
    S.door = null; note({ open: 'Opened the door.', ham: 'Gave away a ham.', shut: 'Kept the door shut.' }[k]); S.flags.door = k; if (k === 'open') { S.flags.letIn = 1; find('guest'); } if (k === 'ham') { S.flags.ham = 0; find('ham'); } emit('door', { k });
  };
  S.off = () => { if (S.over) return; S.flags.off = 1; find('off'); note('Switched the set off.'); finish(); };
  function selfLines() {
    const own = S.log.filter(q => !/^(Reported|Asked Command)/.test(q[1])), pick = own.length > 4 ? [own[0], ...own.slice(-3)] : own; get('self').lines = ['Skerry Nine. Night log.', ...pick.map(([t, x]) => `${LP.HOURS[Math.floor(23 + t / 60) % 24]} ${x}`), ...(own.length ? [] : ['Did nothing. Heard everything.']), ...(S.flags.letIn ? ['One visitor. Still here.'] : []), 'One minute to five. Operator turned round.'];
  }
  S.step = (dt) => { /* dt in real seconds */
    if (S.over) return; S.mic = Math.max(0, S.mic - dt); if (S.sc) { scene(dt); return; } const was = S.t; S.t += dt / LP.PACE;
    for (const s of S.sigs) {
      if (was < s.from && S.t >= s.from) { if (s.id === 'self') selfLines(); if (s.id === 'home' && (S.flags.gannet_cold || S.flags.gannet_mean)) { s.to = s.from; continue; } if (s.id === 'petrel') s.to += S.manner() === 'kind' ? 16 : S.manner() === 'cruel' ? -12 : 0; if (s.id === 'chorus' && LP.MANNER[S.manner()][2]) s.lines.push(LP.MANNER[S.manner()][2]); s.when?.(S, s); emit('new', { s }); }
      if (was < s.to && S.t >= s.to) { emit('gone', { s }); if (['heron', 'petrel'].includes(s.id) && !s.sent) drown(s.id); if (s.id === 'heron' && !s.sent) S.doorAt = 200; }
      if (!live(s) || !s.lines.length) continue; const c = clarity(s), P = LP.PEOPLE[s.id]; let held = false;
      if (P && s.heard.length) { if (c < .15) { s.awayT = (s.awayT || 0) + dt; held = s.lt <= 0 || s.awayT > 4; if (held) s.lt = Math.min(s.lt, 0); } else if (c > .5) { if (s.awayT > 9) { const b = (s.backs ||= [...P.back]).shift(); if (b) { s.lines = [...s.lines]; s.lines.splice(s.i % s.lines.length, 0, b); s.i %= s.lines.length; s.lt = -.7; s.got = 0; } } s.awayT = 0; } }
      if (!held) s.lt += dt; if (c > .5 && s.lt > 0) s.got += dt;
      if (s.lt >= length(s)) { const x = line(s); if (s.got > length(s) * .55 && x !== '♪' && x !== '...' && s.heard[s.heard.length - 1] !== x && !s.heard.slice(s.fresh || 0).includes(x)) { s.heard.push(x); if (/the gas on/.test(x)) find('gas'); if (s.id === 'marlow') find('marlow'); emit('heard', { s, x }); } s.i = (s.i + 1) % s.lines.length; s.lt = s.got = 0; if (!s.i) { s.lt = s.said && !s.more ? -9 : -1.6; if (s.more) { s.opts = s.more; s.more = s.said = null; } else if (P) { const un = s.lines.filter(q => q !== '♪' && q !== '...' && !s.heard.includes(q)); if (un.length) s.lines = un; else { const w = (s.sent ? (s.sents ||= [...(P.sent || [])]) : (s.waits ||= [...P.wait])).shift(); s.lines = [w || '...']; s.lt = w ? -5 : -10; } } } if (s.id === 'chess2' && S.flags.chess_play && s.heard.length) find('mate'); }
      if (s.bearing === undefined && c > .3) { if (s.bear === null) { if (s.turned > 130) { s.bearing = null; emit('bearing', { s }); } } else if (LP.gap(S.loop, s.bear) < 7) { s.fix = (s.fix || 0) + dt; if (s.fix > .5) { s.bearing = s.bear; emit('bearing', { s }); } } else s.fix = 0; }
    }
    const at = (m) => was < m && S.t >= m; if (at(250)) call(0, LP.RING.text, LP.RING.opts); if (at(272) && S.flags.ham) call(2, 'I am told a ham has been won on this frequency. Explain the ham.');
    const b = S.boat; if (b.state === 'out') { if (was < b.there && S.t >= b.there) depart(); else if (S.t >= b.back) { S.boat = { state: 'in' }; emit('boatback'); } }
    if (S.doorAt && was < S.doorAt && S.t >= S.doorAt) { S.door = { until: S.t + 22, four: !!get('heron').sent }; emit('knock'); } if (S.door && S.t > S.door.until) S.knock('shut');
    if (S.t >= LP.END) finish();
  };
  S.turn = (a) => { const d = LP.gap(a, S.loop); S.loop = (a % 360 + 360) % 360; const s = S.best(); if (s) s.turned += d; };
  S.quiet = () => !S.live().some(s => s.heard.length < 2 || (s.may && !s.sent && !s.said && !s.told)) && !S.door;
  /* what the paper makes of it: [kind, headline, story], most important first */
  S.morning = () => {
    const F = S.flags, n = S.saved.reduce((a, q) => a + q[1], 0), d = S.lost.reduce((a, q) => a + q[1], 0), gone = (w) => S.lost.some(q => q[0] === w), safe = (w) => S.saved.some(q => q[0] === w), A = [], add = (c, k, h, x) => { if (c) A.push([k, h, x]); };
    add(gone('the Constance'), '-', 'Lifeboat lost answering a call nobody made', 'Constance put out at four for a trawler that was tied up in harbour. Her five crew have not been found. The caller was described as “friendly”.');
    add(gone('the Heron'), '-', 'Heron lost off Black Tooth', 'She called for an hour. Three men were aboard. The harbour asks who was on the set.');
    add(gone('the Petrel'), '-', 'Yacht found empty at Cold Deep', 'Petrel was drifting at first light with her radio still switched on. A father and daughter are missing.');
    add(F.whale, '+', 'Whale returns family', 'Petrel was set down on a sandbank that is on no chart. The girl, nine, says the whale was very polite and knew somebody at Skerry Nine.');
    add(safe('the Petrel') && !F.whale, '+', 'Girl, nine, saves father by radio', 'Petrel is safe in harbour. The girl would like to know if the person on the radio is real.');
    add(safe('the Heron'), '+', F.door === 'open' ? 'Three rescued. Four at breakfast' : 'Three rescued from Heron', F.door === 'open' ? 'Everyone from Heron slept by the stove at Skerry Nine. There are four blankets, and one of them is soaked through.' : 'All three are well. None of them remembers anyone else in the boat, and none of them will talk about it.');
    add(F.door === 'open' && !safe('the Heron'), '!', 'Wet footprints at Skerry Nine', 'They go in at the door. Nobody has found any coming out.'); add(F.door === 'ham', '+', 'Ham accepted', 'A visitor to Skerry Nine left quietly with a ham and went back into the sea. “Lovely manners,” said a pigeon.');
    add(F.ida_kind, '+', 'Sisters silent for first time since 1961', 'Nobody heard the Ida Grey at two o’clock. Several old men in St Orrin stood outside to listen to nobody hearing her.'); add(S.finds.has('shillings'), '+', 'Chip shop paid in old money', 'Five fish suppers, left on the rocks at the Sisters. The plates came back washed, with three shillings and a tip.');
    add(F.chips_order && !F.ida_kind, '', 'Fish supper found on sea', 'Two cod, one haddock and a mushy peas, still hot. Police are keeping an open mind and a fork.'); add(F.voice, '!', 'Operator rings harbour, says all is well', 'St Orrin had a call at four from Skerry Nine. The voice was the operator’s. The operator did not make it.');
    add(F.row_yes, '!', 'Baby heard in nine-mile radius', 'A couple in St Orrin say the radio hut heard it too. The registrar has no record of a baby. The registrar has asked not to be rung again.'); add(F.row_no, '', 'Operator hears nothing', 'A woman in St Orrin wishes to thank Skerry Nine for not hearing what her husband hears.'); add(S.finds.has('gas'), '+', 'Man saved by wife', 'He smelled the gas in time. She has been dead two years on Sunday. There was cake.'); add(S.finds.has('watch'), '!', 'Skerry Nine has one window', 'The builder is certain. He was asked twice.');
    add(F.orbit_here && !F.off, '+', 'One light still on', 'A man who was asked to count them says there is one left, on the coast. He would not say one what. He waved.'); add(F.orbit_here && F.off, '-', 'Last light goes out', 'It went out at five. Somebody a long way up had only just found it.');
    add(F.ham, '+', 'Skerry Nine wins ham', 'It was in the cupboard. It has always been in the cupboard.'); add(F.bingo_house && !S.finds.has('house'), '!', 'False house rocks lighthouse bingo', 'Eleven keepers have written to this newspaper. One used capitals throughout.'); add(S.finds.has('mate'), '', 'Chess match ends after twenty years', 'Far Light resigns. “She went to the window,” said the keeper. “You can’t teach that.”'); add(F.whale_hush, '', 'Whale upset', 'It is not angry. It is just disappointed.');
    add(F.oyster_pigeon, '', 'Pigeon has little radio', 'It declined to comment, at length.'); add(F.ring_egg, '!', 'Two Williams, one egg', 'A caller to Skerry Nine could not say what she had for tea. The real one had egg, and would like that noted.'); add(F.aurora_cheer, '', 'Cheerful record played', 'Residents are asked to stay calm.'); add(F.off, '!', 'Set found warm', 'The operator switched it off at five. William says it was talking when she came in.');
    if (A.length < 3) add(1, '', 'Marks on door', 'They are at about the height of a hand. There was a wind, says the harbour. There was no wind.'); if (A.length < 3) add(1, '', 'Weather', 'Some.'); add(S.t > 150, '', 'Tide late', 'It went out at midnight and has not come back. The harbour master says to give it time. A telephone box has been reported on the sands.');
    return { saved: n, lost: d, lines: A, missed: S.sigs.filter(s => s.heard.length < 2 && s.from < S.t).map(s => s.say) };
  };
  return S;
};
