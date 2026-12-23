/* Plays NIGHT GLASS without a screen: map audits, unit checks on the rules, and
   a bot that finishes every sector (and a month of daily floors) under the
   same senses, batteries and guards the player gets. */
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['10-core', '20-levels', '30-sim', '55-story']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'game', f + '.js'), 'utf8'), { filename: f });
let fails = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`); if (!ok) fails++; };

/* ---- every map is well formed and everything on it can be reached ---- */
function audit(L) {
  const s = NG.makeSim(L), bad = [], sol = (x, z) => s.solid[Math.floor(z) * s.W + Math.floor(x)], map = (L.from ? NG.LEVELS.find(l => l.id === L.from) : L).map;
  if (new Set(map.map(r => r.length)).size > 1) bad.push('ragged rows');
  for (const g of s.guards) for (const w of g.way) if (sol(w[0] + .5, w[1] + .5)) bad.push(g.label + ' waypoint in a wall');
  for (const o of [...s.cams, ...s.speakers, ...s.ears, ...s.terms]) if (sol(o.x, o.z)) bad.push(o.label + ' in a wall');
  for (const d of s.doors) for (const [x, z] of d.cells) s.solid[z * s.W + x] = 0;
  const goals = [...s.items, s.exit, s.pigeon, ...s.terms].filter(Boolean).map(o => [o.x, o.z]); for (const g of s.guards) for (const w of g.way) goals.push([w[0] + .5, w[1] + .5]);
  for (const [x, z] of goals) if (!s.route(s.player, x, z).length) bad.push(`unreachable ${x},${z}`);
  const f = s.devices.filter(d => !d.enc).map(d => d.f); if (f.some(v => !v) || new Set(f).size !== f.length) bad.push('frequency clash'); return bad;
}
for (const L of NG.LEVELS) { const b = audit(L); check(`${L.id}: map audit`, !b.length, b.join('; ')); }
{ let bad = 0; for (let i = 0; i < 366; i++) if (audit(NG.dailyLevel('2027-' + i)).length) bad++; check('a year of daily floors: all connected and well formed', !bad, bad + ' bad'); }
check('daily floor is the same for everyone', JSON.stringify(NG.dailyLevel('x')) === JSON.stringify(NG.dailyLevel('x')) && JSON.stringify(NG.dailyLevel('x')) !== JSON.stringify(NG.dailyLevel('y')));
check('every tape on a map exists, and every tape is on a map', NG.LEVELS.flatMap(l => l.tapes).sort().join() === Object.keys(NG.TAPES).sort().join());

/* ---- rules ---- */
const DT = 1 / 60, room = (rows, x = {}) => ({ id: 'test', name: 'T', par: 60, boxed: true, theme: {}, lamps: [[5, 2, 20, 'cold', 1]], tapes: [], map: rows, ...x }), run = (s, sec, I = {}) => { for (let i = 0; i < sec * 60 && !s.over; i++) s.step(DT, I); };
const open = ['###########', '#P........#', '#.........#', '#.........#', '#........X#', '###########'];
{ const g = { guards: [{ n: 'A', p: [[8, 1, 0, 180]] }] }; let s = NG.makeSim(room(open, g)); run(s, 3); check('standing in a torch beam raises the alert', s.stats.alerts === 1);
  s = NG.makeSim(room(open, g)); s.step(DT, { box: true }); run(s, 6); check('a still box in the same beam does not', s.stats.alerts === 0 && s.player.box);
  s = NG.makeSim(room(['###########', '#Po.......#', '#.o.......#', '#.........#', '#........X#', '###########'], g)); run(s, 4, { creep: true }); check('creeping behind a crate hides you', s.stats.alerts === 0);
  s = NG.makeSim(room(open, g)); const o = s.guards[0]; s.step(DT, { tuneTo: o.f }); s.step(DT, { key: true }); check('keying a tuned guard stuns him and costs a cell', o.stun > 2.5 && s.battery === 2 && s.trace > 0); }
{ const s = NG.makeSim(room(['#######', '#P.a.X#', '#######'])), d = s.doors[0]; run(s, 2, { mx: 1 }); const blocked = !s.over && s.player.x < 3; s.step(DT, { tuneTo: d.f }); s.step(DT, { key: true }); run(s, 3, { mx: 1 }); check('a radio door blocks, then opens on its frequency', blocked && s.over === 'won'); }
{ const s = NG.makeSim(room(open, { guards: [{ n: 'A', p: [[5, 4, 0, 0]] }] })); s.player.x = 4.6; s.player.z = 4.5; s.step(DT, {}); s.step(DT, { act: true }); check('a guard can be hushed from behind', s.guards[0].asleep && s.stats.hush === 1); }
{ const s = NG.makeSim(room(open, { echo: true }), { difficulty: 2 }); run(s, .5, { mx: 1 }); run(s, 12); check('standing still for eleven seconds lets the echo catch you', s.over === 'caught'); const q = NG.makeSim(room(open, { echo: true }), { difficulty: 2 }); run(q, .5, { mx: 1 }); q.step(DT, { box: true }); run(q, 14); check('the box was never in the recording', !q.over); }
{ const s = NG.makeSim(room(open)); for (let i = 0; i < 400; i++) s.step(DT, { mx: Math.sin(i), mz: Math.cos(i * .7), key: i % 3 === 0, act: true, box: i % 7 === 0, seek: i % 5 ? 0 : 1, tune: Math.sin(i) }); check('mashing every control at once stays finite and in bounds', Number.isFinite(s.player.x + s.player.z + s.f + s.trace) && s.player.x > 1 && s.player.x < 10); }

/* ---- the bot ---- */
function bot(L, seed, difficulty = 1, max = 420) {
  const s = NG.makeSim(L, { difficulty, rand: NG.rng(seed), pigeon: seed % 2 }), p = s.player; let path = [], rt = 0, creepT = 0, cool = 0, wait = 0, goalKey = '', seen = 0;
  while (!s.over && s.t < max) {
    const I = {}; cool -= DT; rt -= DT; creepT -= DT; wait -= DT; const D = (o) => Math.hypot(o.x - p.x, o.z - p.z), open2 = s.solid.slice(); for (const d of s.doors) for (const [x, z] of d.cells) s.solid[z * s.W + x] = 0;
    let goal; if (s.boss) goal = s.terms.find(t => t.voice); else { const reels = s.items.filter(i => i.kind === 'reel' && !i.got).sort((a, b) => D(a) - D(b)); goal = reels[0] || s.exit; }
    if (rt <= 0 || goalKey !== goal.x + ',' + goal.z) { path = s.route(p, goal.x, goal.z); rt = .5; goalKey = goal.x + ',' + goal.z; } s.solid.set(open2); while (path.length && Math.hypot(path[0][0] - p.x, path[0][1] - p.z) < .25) path.shift();
    const threat = [...s.guards.filter(g => !g.asleep && g.stun <= 0 && (g.meter > .3 || g.state === 'chase' || (D(g) < 5.5 && s.los(g.x, 1.5, g.z, p.x, 1.2, p.z) && Math.abs(NG.wrap(Math.atan2(p.z - g.z, p.x - g.x) - g.a)) < .8))), ...s.cams.filter(c => c.stun <= 0 && c.meter > .1)].sort((a, b) => D(a) - D(b))[0];
    seen = threat ? seen + DT : 0; /* human hands: half a second to notice, another half to tune */
    const door = s.doors.find(d => !d.open && !d.reels && path[0] && d.cells.some(([x, z]) => path.slice(0, 3).some(q => Math.floor(q[0]) === x && Math.floor(q[1]) === z)));
    const zap = (d) => { if (s.lock === d) { I.key = true; cool = .4; } else { I.tuneTo = d.f; cool = .4; } };
    if (s.boss && D(goal) < 2.4) { if (cool <= 0) zap(goal); } else if (threat && seen > .5 && s.battery > 0 && cool <= 0 && s.strength(threat) > .1) zap(threat); else if (door && cool <= 0) zap(door);
    if (s.hushable) I.act = true;
    if (s.boss) { const b = s.boss, th = Math.atan2(p.z - b.z, p.x - b.x), lead = Array.from({ length: b.beams }, (_, i) => NG.wrap(th - b.beam - i * Math.PI)).filter(a => a > -.45 && a < 1.0).length; if (b.meter > .05 || lead) { if (!p.box && b.meter > .12) I.box = true; if (p.box) wait = .3; } else if (p.box && wait <= 0) I.box = true; if (p.box && s.echo && D(s.echo) > 3 && b.meter === 0 && !lead) I.box = true; }
    if (path.length && !(door && D({ x: path[0][0], z: path[0][1] }) < .7) && !(s.boss && p.box) && !(s.boss && D(goal) < 1.2)) { const dx = path[0][0] - p.x, dz = path[0][1] - p.z, m = Math.hypot(dx, dz); I.mx = dx / m; I.mz = dz / m; }
    if (s.guards.some(g => !g.asleep && g.state !== 'chase' && g.stun <= 0 && D(g) < 5) && !L.storm) I.creep = true;
    s.step(DT, I); s.events.length = 0;
  }
  return s;
}
for (const L of NG.LEVELS) { let win = 0, t = 0, al = 0; const N = 24; for (let i = 0; i < N; i++) { const s = bot(L, i + 1); if (s.over === 'won') { win++; t += s.t; } al += s.stats.alerts; } check(`${L.id}: the bot can finish it`, win >= 6, `${win}/${N} won, avg ${win ? NG.time(t / win) : '—'} (par ${NG.time(L.par)}), ${(al / N).toFixed(1)} alerts`); }
{ let win = 0, un = []; for (let i = 0; i < 30; i++) { let ok = 0; for (let k = 0; k < 6 && !ok; k++) ok = bot(NG.dailyLevel('day' + i), k + 1).over === 'won'; if (ok) win++; else un.push(i); } check('daily floors: the bot clears at least 27 of 30', win >= 27, `${win}/30 ${un.length ? 'missed ' + un : ''}`); }
console.log(fails ? `\n${fails} SIM CHECK(S) FAILED` : '\nALL SIM CHECKS PASSED'); process.exit(fails ? 1 : 0);
