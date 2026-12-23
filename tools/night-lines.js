/* Every clip night one can ask for, as JSON on stdout: { "voice|words": 1 }. Walks the script, then plays random nights to catch lines
   that are only put together while playing. tools/make-voices.py records whatever is missing. */
const path = require('path'), fs = require('fs'), R = path.join(__dirname, '../src/night/');
if (!globalThis.LP?.makeShift) { require(R + '10-story.js'); require('vm').runInThisContext(fs.readFileSync(R + '20-shift.js', 'utf8')); }
module.exports = (nights = 300, seed = 1) => {
  const K = new Set(), rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, put = (v, x) => LP.parts(v, x).forEach(k => K.add(k)), tree = (v, o) => { for (const q of o || []) { put('you', q[0]); q[1].forEach(x => put(v, x)); tree(v, q[3]); } };
  for (const b of [...LP.OPEN, ...LP.AGAIN]) { put(b.v, b.x); tree(b.v, b.opts); } for (const s of LP.SIGNALS) { s.lines.forEach(x => put(s.v, x)); tree(s.v, s.opts); } put('ves', LP.RING.text); tree('ves', LP.RING.opts); Object.values(LP.DOOR).flat().forEach(x => put('mid', x)); LP.OFF.forEach(x => put('ves', x)); Object.values(LP.HOURS).forEach(x => put('you', x));
  for (let n = 0; n < nights; n++) { const S = LP.makeShift(); let next = 0; while (!S.over) { S.step(.2); for (const e of S.ev.splice(0)) if (e.type === 'phone') put(['ves', 'rav', 'cmd'][e.who], e.text); for (const s of S.live()) put(s.v, S.line(s));
    if (S.door && rnd() < .05) S.knock(rnd() < .5 ? 'open' : S.flags.ham && rnd() < .7 ? 'ham' : 'shut'); if (S.t > next) { next = S.t + 2 + rnd() * 7; const L = S.live(), s = L[Math.floor(rnd() * L.length)]; if (s) { S.f = s.f; S.turn(s.bear ?? S.loop + 90); for (let i = 0; i < 40; i++) S.step(.1); if (s.id === 'bingo') LP.CARD.flat().forEach(q => rnd() < .8 && S.marks.add(q)); const q = rnd(); if (q < .6 && s.opts) S.answer(s, Math.floor(rnd() * s.opts.length)); else if (q < .75) S.launch(s); else S.report(s); } } if (S.t > 335 && rnd() < .004) S.off(); } }
  return [...K];
};
if (require.main === module) { const a = module.exports(), b = a.filter(k => k.startsWith('you0|')).map(k => k.replace('you0|', 'you1|')); console.log(JSON.stringify([...a, ...b])); }
