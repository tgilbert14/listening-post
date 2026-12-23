/* Night one, played in node by operators with different habits. */
require('../src/night/10-story.js'); require('vm').runInThisContext(require('fs').readFileSync(__dirname + '/../src/night/20-shift.js', 'utf8'));
let bad = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`); if (!ok) bad++; };
/* an operator with hands: retunes at 14 kHz/s, turns the loop at 70 degrees/s, reads before deciding */
const play = (act, prefer) => {
  const S = LP.makeShift(), dt = 1 / 20; let cur = null, seen = [], since = 0;
  while (!S.over) {
    S.step(dt); seen.push(...S.ev.splice(0).map(e => ({ ...e, t: S.t }))); since += dt;
    const open = S.live().filter(s => s.lines.length && !s.done); if (!cur || !S.live().includes(cur) || cur.done) { const c = open.sort((a, b) => (b.may || 0) - (a.may || 0) || a.from - b.from)[0]; if (c !== cur) { cur = c; since = 0; } }
    if (cur && since > 1.2) { S.f += Math.max(-14 * dt, Math.min(14 * dt, cur.f - S.f)); const w = cur.bear ?? S.loop + 60, g = ((w - S.loop) % 360 + 540) % 360 - 180; if (cur.bearing === undefined) S.turn(S.loop + Math.max(-70 * dt, Math.min(70 * dt, g))); if (cur.heard.length >= 3 && cur.bearing !== undefined) { act(S, cur); cur.done = 1; } } if (S.door) act(S, { door: 1 });
  } return { S, seen, m: S.morning() };
};
const good = play((S, s) => { if (s.door) return S.knock('shut'); if (s.may && s.bearing !== null && s.id !== 'ida') { if (s.opts) S.answer(s, 0); S.launch(s); } else if (s.id === 'ida' || s.id === 'gannet') S.answer(s, 0); else if (s.v === 'num' || s.bearing === null) S.report(s); });
check('a careful operator brings everyone home', good.m.saved === 5 && good.m.lost === 0, JSON.stringify([good.S.saved, good.S.lost])); check('and can hear nearly everything in one night', good.m.missed.length <= 2, 'missed: ' + good.m.missed.join(', '));
const eager = play((S, s) => { if (s.door) return S.knock('open'); S.answer(s, 0); if (s.may) S.launch(s); }); check('believing every caller costs the lifeboat and the Petrel', eager.S.flags.boatLost && eager.m.lost === 7 && eager.S.flags.letIn, JSON.stringify([eager.S.saved, eager.S.lost]));
const idle = play(() => {}); check('doing nothing loses both real boats', idle.m.saved === 0 && idle.m.lost === 5); const late = LP.makeShift(); while (late.t < 323) late.step(.05); late.off(); check('switching off early does not save anyone', late.morning().lost === 5);
check('someone knocks whatever you did', [good, eager, idle].every(r => r.seen.some(e => e.type === 'knock')));
for (const [n, r] of Object.entries({ good, eager, idle })) { const w = r.seen.find(e => e.type === 'new' && e.s.id === 'num2').t, k = r.seen.find(e => e.type === 'knock').t; check(`${n}: the warning about the door airs before the knock`, w < k, `${LP.clock(w)} then ${LP.clock(k)}`); }
const D = (s) => s.lines.join(' ').match(/\b\d\d\b/g).map(q => LP.CODE[q]).join(' '); check('both numbers messages decode', D(LP.SIGNALS[1]).startsWith('do not answer third mayday') && D(LP.SIGNALS[4]).startsWith('do not open door who comes not true'), D(LP.SIGNALS[4]));
check('the false call is the third mayday', LP.SIGNALS.filter(s => s.may).sort((a, b) => a.from - b.from)[2].wrong === 1);
check('the last station reads back your own log', eager.S.get('self').heard.some(l => /Lifeboat sent to|Opened the door|Said/.test(l)), eager.S.get('self').heard.slice(0, 3).join(' | '));
for (const s of LP.SIGNALS) if (s.bear !== null) { const p = LP.PLACES.find(q => LP.gap(q[1], s.bear) < 3); if (!p) check(`${s.id} comes from somewhere on the map`, false); }
let worst = 0; for (let t = 5; t < 360; t++) { const n = LP.SIGNALS.filter(s => s.from <= t && s.to > t).length; worst = n ? 0 : worst + 1; if (worst > 25) { check('no long dead air', false, LP.clock(t)); break; } }
let clash = 0; for (const a of LP.SIGNALS) for (const b of LP.SIGNALS) if (a !== b && Math.abs(a.f - b.f) < 5 && a.from < b.to && b.from < a.to) clash++; check('no two stations sit on top of each other', !clash);
console.log(bad ? `\n${bad} CHECK(S) FAILED` : '\nALL NIGHT CHECKS PASSED'); process.exit(bad ? 1 : 0);
