/* The shift itself. No DOM: node plays it in tests/verify-night.js. */
LP.END = 360; LP.PACE = 1.75; /* real seconds per minute on the clock */
LP.clock = (m) => { const x = Math.floor(23 * 60 + m) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
LP.gap = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
LP.makeShift = () => {
  const S = { t: 0, f: 6604, loop: 90, sigs: LP.SIGNALS.map(s => ({ ...s, lines: [...s.lines], heard: [], i: 0, lt: 0, got: 0, turned: 0, bearing: undefined })), log: [], ev: [], flags: {}, boat: { state: 'in' }, door: null, over: false, saved: [], lost: [], finds: new Set(), marks: new Set(), spoken: '', lamp: true, kettle: { on: 0 }, sharp: 0, bird: { at: 'away' }, coat: 0, notes: 0 };
  const get = (id) => S.sigs.find(s => s.id === id), emit = (type, o = {}) => S.ev.push({ type, ...o }), note = (text) => { S.log.push([S.t, text]); };
  const live = (s) => S.t >= s.from && S.t < s.to && !s.gone;
  const find = (k) => { if (!S.finds.has(k)) { S.finds.add(k); emit('find', { k }); } };
  const floor = (s) => S.t < S.sharp ? .62 : s.weak ? .22 : .34, deaf = () => S.kettle.whistle ? .4 : 1;
  const gain = (s) => s.bear === null ? 1 : floor(s) + (1 - floor(s)) * Math.max(0, Math.cos(LP.gap(S.loop, s.bear) * Math.PI / 180)) ** 3;
  const clarity = (s) => live(s) ? deaf() * gain(s) * Math.exp(-(((S.f - s.f) / 1.1) ** 2)) : 0;
  const line = (s) => s.lines[s.i % s.lines.length] || '', length = (s) => Math.max(2.6, 1.2 + line(s).length * .052);
  S.live = () => S.sigs.filter(live); S.gain = gain; S.clarity = clarity; S.line = line; S.length = length; S.get = get;
  S.best = () => { let b = null, c = .1; for (const s of S.sigs) { const q = live(s) ? Math.exp(-(((S.f - s.f) / 1.1) ** 2)) : 0; if (q > c) { c = q; b = s; } } return b; };
  const call = (who, text) => { if (!S.over) emit('phone', { who, text }); };
  /* the shift ends, the sea does not: settle whatever was still in the air */
  const drown = (id) => { if (id === 'petrel' && S.flags.whale_sing) { S.saved.push(['the Petrel', 2]); S.flags.whale = 1; find('whale'); } else S.lost.push(id === 'heron' ? ['the Heron', 3] : ['the Petrel', 2]); };
  const finish = () => { S.over = true; const b = S.boat, p = get('petrel'), h = get('heron'); if (b.state === 'out' && !b.at) depart(); if (!p.sent && S.t < p.to) drown('petrel'); if (!h.sent && S.t < h.to) drown('heron'); if (!S.lost.length) find('all'); emit('over'); };

  function depart() {
    const b = S.boat, id = b.to;
    if (id === 'false') { b.state = 'lost'; S.lost.push(['the Constance', 5]); S.flags.boatLost = 1; call(0, 'It’s Vesper. I’m at home, I’ve just had St Orrin on the line. Constance has stopped answering. All five of them. And they say Gannet is tied up in the harbour. Has been for an hour.'); return; }
    b.at = 'there';
    if (id === 'heron') { find('heron'); S.saved.push(['the Heron', 3]); const s = { id: 'constance', f: 6602, from: S.t, to: S.t + 38, bear: 305, v: 'mid', say: 'The lifeboat', lines: ['Constance to Skerry Nine. We have them.', 'Heron’s gone down but we got all four off. Cold, but talking.', 'We’ll put them in at your slip. They can walk up and get warm.', 'Leave the door on the latch, would you?'], heard: [], i: 0, lt: 0, got: 0, turned: 0, opts: [['Constance, say again. How many?', ['Four. I counted them in myself.', '...Four.'], 'count']] }; S.sigs.push(s); emit('new', { s }); S.doorAt = S.t + 44; }
    else if (id === 'petrel') { find('petrel'); S.saved.push(['the Petrel', 2]); call(0, 'St Orrin rang. Constance has the Petrel in tow. A man with a split head and a girl of nine who won’t let go of the radio. Well done, you.'); }
    else if (id === 'ida') call(0, 'Constance says there’s nothing on the Sisters. Flat water. They brought back a lifejacket. It’s stencilled 1961 and it’s still wet.');
    else call(0, 'Constance found them safe and very surprised. The coxswain would like a word with you some time.');
  }
  S.launch = (s) => {
    if (S.boat.state !== 'in' || s.sent || !(s.heard.length > 1)) return false; s.sent = 1; S.boat = { state: 'out', to: s.id, out: S.t, there: S.t + 48, back: S.t + 104, bear: s.bear ?? 222 }; note(`Lifeboat sent to ${{ heron: 'Heron', ida: 'Ida Grey', false: 'Gannet', petrel: 'Petrel', gannet: 'Gannet', home: 'Gannet', oyster: 'Oystercatcher', chess: 'Far Light', chess2: 'Far Light', bingo: 'the bingo', chips: 'a hungry woman', forecast: 'the weather man', whale: 'a whale' }[s.id]}`); emit('launch', { s });
    if (s.may && s.id !== 'false') { s.lines = { heron: ['Boat’s coming? She’s coming! We’ll keep the lamp lit.', 'Heron, off Black Tooth. Three aboard. Still here.'], petrel: ['There’s a boat coming? Okay. Okay.', 'I’m counting. I got to four hundred.'], ida: ['She’s coming, lads. I can see her light.', 'It’s been so long since anybody came.'] }[s.id]; s.i = s.lt = s.got = 0; s.fresh = s.heard.length; }
    if (s.id === 'false') { s.lines = ['Thank you.', 'Thank you. Thank you. Thank you.']; s.i = s.lt = 0; } return true;
  };
  S.report = (s) => {
    if (s.told || !(s.heard.length > 1)) return false; s.told = 1; note(`Reported ${s.f} kHz to Command`); emit('report', { s });
    const r = { num1: 'Numbers. Good. Do not try to read them.', num2: 'She used your station’s name. Interesting. Do not read them.', ida: 'I gave you an order about the Ida Grey. It was a short order.', false: 'Then you noticed. The last one did not. Do not send. Do not speak to it.', self: 'There is nothing on that frequency. There is nobody else on Skerry Nine. Leave the set on.', heron: 'Command does not run the lifeboat. You do.', petrel: 'Command does not run the lifeboat. You do.', aurora: 'We have been looking for that transmitter for thirty years. Did you like the song?', bingo: 'We know about the bingo. We have a card.', chess: 'Marlow owed us a bishop. Carry on.', chess2: 'Do not check the coat.', whale: 'That is a whale. Whales are not a matter for Command. Yet.', chips: 'Did you take the order? One should always take the order.', forecast: 'There has been no forecast since March. What did it say about me?', constance: 'Four, you say. The register says three. Keep your door shut.' }[s.id] || 'A fishing boat. How thorough of you.';
    S.flags['r_' + s.id] = 1; if (['num1', 'num2', 'false', 'constance'].includes(s.id)) S.flags.good = (S.flags.good || 0) + 1; call(2, r); if (S.flags.r_num1 && S.flags.r_num2) find('numbers'); return true;
  };
  S.answer = (s, k) => {
    const o = s.opts?.[k]; if (!o || s.said || !s.heard.length) return false; s.said = o[2]; S.flags[`${s.id}_${o[2]}`] = 1; const act = { sing: 'Sang to a whale', hush: 'Was short with a whale', breath: 'Held the key and said nothing' }[o[2]]; if (!act) S.spoken = /[.?!]$/.test(o[0]) ? o[0] : o[0] + '.'; note(act || `Said: “${o[0]}”`); s.lines = s.id === 'bingo' ? house() : o[1]; s.i = s.lt = s.got = 0; s.fresh = s.heard.length; if (s.id === 'ida' && o[2] === 'kind') s.to = Math.min(s.to, S.t + 14); if (S.flags.chips_order) { if (s.id === 'ida' && o[2] === 'kind') find('shillings'); } if (s.id === 'chips' && S.flags.ida_kind && o[2] === 'order') find('shillings'); if (s.id === 'ida' && o[2] === 'kind') find('ida'); if (s.id === 'false') { S.flags.voice = 1; find('echo'); } if (s.id === 'self') S.flags.selfAnswered = 1; emit('said', { s, text: o[0] }); return true;
  };
  /* bingo: a line only counts if you marked it and the caller really called it */
  S.lineUp = () => { const c = LP.CARD, L = [...c, ...[0, 1, 2].map(i => c.map(r => r[i])), [0, 1, 2].map(i => c[i][i]), [0, 1, 2].map(i => c[i][2 - i])], got = get('bingo').heard.map(x => +(x.match(/(\d+)\.$/) || [])[1]); return L.some(l => l.every(n => S.marks.has(n) && got.includes(n))); };
  function house() { if (S.lineUp()) { S.flags.ham = 1; find('house'); return ['HOUSE! Skerry Nine takes the ham!', 'It’s in your cupboard, love. It’s always been in your cupboard.']; } find('falsehouse'); return ['That is a FALSE HOUSE, Skerry Nine.', 'There’s a silence going round eleven lighthouses. I hope you’re pleased.']; }
  /* the things on the desk. Each returns what you notice */
  S.touch = (k) => {
    const K = S.kettle, B = S.bird;
    if (k === 'lamp') { S.lamp = !S.lamp; emit('lamp'); if (S.lamp) return S.flags.letIn ? 'The reflection comes back. It has moved up a chair.' : 'The room comes back. All of it, as far as you can tell.'; const n = S.path(); if (n) { find('lamp'); return n === 4 ? 'Three lanterns on the path. Four people. The last one casts no light and leaves no gap.' : 'One person on the path. No lantern. Facing the hut, waiting for the lamp to come back.'; } return S.t > 188 && S.t < 230 ? 'Somebody on the slipway is holding a lamp very still.' : 'Without the lamp you can see right out. Nothing. A good, honest nothing.'; }
    if (k === 'kettle') { if (K.whistle) { K.whistle = K.on = 0; S.sharp = S.t + 65; find('tea'); emit('pour'); return 'Tea. Everything on the dial comes in clearer for an hour.'; } if (K.on) return 'It is thinking about it.'; K.on = S.t || .01; emit('kettle'); return 'Kettle on.'; }
    if (k === 'coat') { S.coat++; if (S.flags.chess_play && S.t >= 272 && !S.flags.king) { S.flags.king = 1; find('king'); return 'A white king, soaking wet. It is wearing a very small coat.'; } if (S.coat === 1) { S.flags.biscuit = 1; return 'Marlow’s coat. In the pocket, one biscuit.'; } if (S.coat === 2) return 'A bus ticket for tomorrow. It has been clipped.'; if (S.coat === 3) return 'A photograph of this hut. You are in it.'; if (S.coat === 4) { find('pocket'); emit('dread'); return 'Something holds your hand. Only for a moment. It seemed to need it.'; } return 'You decide to leave the coat alone.'; }
    if (k === 'pigeon') { if (B.at === 'sill') { B.at = 'in'; S.flags.pigeon = 1; note('Let a pigeon in'); find('pigeon'); emit('coo'); return 'The pigeon steps in, looks at the set, and sits down as if it is late.'; } if (B.at !== 'in') return ''; emit('coo'); if (S.flags.biscuit) { S.flags.biscuit = 0; return 'It takes the biscuit without breaking eye contact.'; } const n = LP.NOTES.filter(q => q[0] <= S.t).length - 1; if (B.note === n) return ['It is on its break.', 'It pecks “REPORT” into the desk in Morse.', 'It looks at you the way Vesper did.'][S.coat % 3]; B.note = n; if (++S.notes === 3) find('notes'); return `There is a note on its leg. “${LP.NOTES[n][1]}”`; }
  };
  /* how many are walking up from the slip, for anybody who looks */
  S.path = () => S.door || (S.doorAt && S.t > S.doorAt - 14 && S.t < S.doorAt) ? get('heron').sent ? 4 : 1 : 0;
  /* the pigeon cannot be lied to */
  S.mood = () => { const s = S.best(); if (S.bird.at !== 'in' || !s || !s.heard.length) return ''; return { false: 'back', self: 'back', constance: 'back', chess2: S.flags.chess_play ? '' : 'back', ida: 'bow', whale: 'dance', aurora: 'dance', num1: 'stare', num2: 'stare' }[s.id] || ''; };
  S.knock = (k) => {
    const d = S.door; if (!d) return; if (k === 'look') { if (S.lamp) d.saw = S.touch('lamp'); emit('asked'); return; } if (k === 'ask') { d.asked = 1; emit('asked'); return; }
    S.door = null; note({ open: 'Opened the door', ham: 'Gave away a ham', shut: 'Kept the door shut' }[k]); S.flags.door = k; if (k === 'open') { S.flags.letIn = 1; find('guest'); } if (k === 'ham') { S.flags.ham = 0; find('ham'); } emit('door', { k });
  };
  S.off = () => { if (S.over) return; S.flags.off = 1; find('off'); note('Switched the set off'); finish(); };
  function selfLines() {
    const own = S.log.filter(q => !/^Reported/.test(q[1])), pick = own.length > 4 ? [own[0], ...own.slice(-3)] : own; get('self').lines = ['Skerry Nine. Night log.', ...pick.map(([t, x]) => `${LP.clock(t)}. ${x}${/”$/.test(x) ? '' : '.'}`), ...(own.length ? [] : ['23:00 to 05:00. Did nothing. Heard everything.']), ...(S.flags.letIn ? ['One visitor. Still here.'] : []), '04:59. Operator turned round.', 'Skerry Nine. Night log.'];
  }
  S.step = (dt) => { /* dt in real seconds */
    if (S.over) return; const was = S.t; S.t += dt / LP.PACE;
    for (const s of S.sigs) {
      if (was < s.from && S.t >= s.from) { if (s.id === 'self') selfLines(); s.when?.(S, s); emit('new', { s }); }
      if (was < s.to && S.t >= s.to) { emit('gone', { s }); if (['heron', 'petrel'].includes(s.id) && !s.sent) drown(s.id); if (s.id === 'heron' && !s.sent) S.doorAt = 200; }
      if (!live(s) || !s.lines.length) continue; const c = clarity(s); s.lt += dt; if (c > .5) s.got += dt;
      if (s.lt >= length(s)) { const x = line(s); if (s.got > length(s) * .55 && x !== '♪' && s.heard[s.heard.length - 1] !== x && !s.heard.slice(s.fresh || 0).includes(x)) { s.heard.push(x); emit('heard', { s, x }); } s.i = (s.i + 1) % s.lines.length; s.lt = s.got = 0; }
      if (s.bearing === undefined && c > .3) { if (s.bear === null) { if (s.turned > 130) { s.bearing = null; emit('bearing', { s }); } } else if (LP.gap(S.loop, s.bear) < 7) { s.fix = (s.fix || 0) + dt; if (s.fix > .5) { s.bearing = s.bear; emit('bearing', { s }); } } else s.fix = 0; }
    }
    const K = S.kettle, B = S.bird, at = (m) => was < m && S.t >= m; if (K.on && !K.whistle && S.t - K.on > 9) { K.whistle = S.t; emit('whistle'); } if (K.whistle && S.t - K.whistle > 25) { K.on = K.whistle = 0; emit('dry'); }
    if (B.at === 'away' && (at(18) || at(150) || at(250))) { B.at = 'sill'; emit('tap'); } if (B.at === 'sill' && (at(100) || at(215) || at(330))) B.at = 'away';
    if (at(146) && B.at === 'in') call(0, 'Me again. I forgot to say. Don’t let the pigeon in. It’s after my job.'); if (at(258) && S.flags.ham) call(2, 'I am told a ham has been won on this frequency. Explain the ham.');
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
    add(F.ham, '+', 'Skerry Nine wins ham', 'It was in the cupboard. It has always been in the cupboard.'); add(F.bingo_house && !S.finds.has('house'), '!', 'False house rocks lighthouse bingo', 'Eleven keepers have written to this newspaper. One used capitals throughout.'); add(F.king, '', 'Chess match ends after twenty years', 'Far Light resigns. “She went to the window,” said the keeper. “You can’t teach that.”'); add(F.whale_hush, '', 'Whale upset', 'It is not angry. It is just disappointed.');
    add(F.pigeon, '', 'Pigeon takes over nights', 'The new supervisor declined to comment, at length.'); add(F.off, '!', 'Set found warm', 'The operator switched it off at five. Vesper says it was talking when she came in.');
    if (A.length < 3) add(1, '', 'Marks on door', 'They are at about the height of a hand. There was a wind, says the harbour. There was no wind.'); if (A.length < 3) add(1, '', 'Weather', 'Some.');
    return { saved: n, lost: d, lines: A, missed: S.sigs.filter(s => s.heard.length < 2 && s.from < S.t).map(s => s.say) };
  };
  return S;
};
