/* NIGHT GLASS — the simulation. One visibility function (NG.los) decides what
   a guard can see; the shader in 40-gl.js runs the same walk per pixel to
   decide what his torch lights. If you are lit by a torch, he can see you. */
NG.HEIGHT = { '#': 2.1, O: 1.9, S: 1.9, o: .95, m: .9, '=': .85 };
NG.BAND = { lo: 140, hi: 170, lock: .4 };

NG.losRaw = (W, H, hgt, ax, ay, az, bx, by, bz) => {
  const dx = bx - ax, dz = bz - az;
  let cx = Math.floor(ax), cz = Math.floor(az);
  const sx = Math.sign(dx), sz = Math.sign(dz);
  const ix = 1 / Math.max(Math.abs(dx), 1e-5), iz = 1 / Math.max(Math.abs(dz), 1e-5);
  let tx = (cx + Math.max(sx, 0) - ax) * sx * ix, tz = (cz + Math.max(sz, 0) - az) * sz * iz;
  if (!sx) tx = 9; if (!sz) tz = 9;
  let t0 = 0;
  for (let i = 0; i < 64; i++) {
    const t1 = Math.min(tx, tz, 1);
    if (cx < 0 || cz < 0 || cx >= W || cz >= H) return true;
    const y = Math.min(ay + (by - ay) * t0, ay + (by - ay) * t1);
    if (y < hgt[cz * W + cx]) return false;
    if (t1 >= 1) return true;
    if (tx < tz) { tx += ix; cx += sx; } else { tz += iz; cz += sz; }
    t0 = t1;
  }
  return true;
};

NG.makeSim = (L, opt = {}) => {
  if (L.from) L = { ...NG.LEVELS.find(l => l.id === L.from), hints: [], cams: [], ears: [], ...L };
  const diff = opt.difficulty ?? 1; /* 0 assisted · 1 operative · 2 no record */
  const rand = opt.rand || Math.random;
  const H = L.map.length, W = Math.max(...L.map.map(r => r.length));
  const tile = new Array(W * H), hgt = new Float32Array(W * H), solid = new Uint8Array(W * H);
  const S = {
    L, W, H, tile, hgt, solid, t: 0, over: '', events: [],
    guards: [], cams: [], ears: [], doors: [], speakers: [], items: [], terms: [], devices: [],
    f: 146, lock: null, lockT: 0, battery: 3, charge: 0, trace: 0,
    alert: 'calm', alertT: 0, deaf: 0, flash: 0, nextBolt: 9, reels: 0, need: 0,
    stats: { alerts: 0, hush: 0, keys: 0, box: 0, tapes: 0, pigeon: 0, breaks: 0, steps: 0, listened: 0 },
    grace: diff === 0 ? 3 : diff === 1 ? 1 : 0, limit: L.limit ? L.limit + (opt.bonusTime || 0) : 0,
    light: 0, echo: null, boss: null, hintsSeen: new Set(),
  };
  const ev = (type, d) => { S.events.push({ type, ...d }); };
  const p = S.player = { x: 2, z: 2, a: 0, vx: 0, vz: 0, creep: false, box: false, moving: false, stride: 0, inv: 0, walk: 0, keyT: 0 };
  const at = (x, z) => (x < 0 || z < 0 || x >= W || z >= H) ? -1 : Math.floor(z) * W + Math.floor(x);

  /* ---- read the map ---- */
  const doorCells = {};
  let tapeN = 0;
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    let c = L.map[z][x] || ' ';
    const i = z * W + x, here = { x: x + .5, z: z + .5 };
    if (/[a-h]/.test(c)) { (doorCells[c] ||= []).push([x, z]); c = '.'; }
    else if (c === 'P') { if (!L.start) Object.assign(p, here); c = '.'; }
    else if (c === 'X') { if (!L.exit) S.exit = here; c = '.'; }
    else if (c === 'T') { if (L.tapes[tapeN]) S.items.push({ kind: 'tape', id: L.tapes[tapeN], ...here }); tapeN++; c = '.'; }
    else if (c === '+') { S.items.push({ kind: 'battery', ...here }); c = '.'; }
    else if (c === 'R') { if (!L.storm) { S.items.push({ kind: 'reel', ...here }); S.need++; } c = '.'; }
    else if (c === 'Q') { if (!L.storm) S.pigeon = { ...here, a: 2, met: false }; c = '.'; }
    tile[i] = c; hgt[i] = NG.HEIGHT[c] || 0;
    solid[i] = c === ' ' || c === '|' || hgt[i] > 0 ? 1 : 0;
  }
  if (L.start) { p.x = L.start[0] + .5; p.z = L.start[1] + .5; }
  if (L.exit) S.exit = { x: L.exit[0] + .5, z: L.exit[1] + .5 };
  const los = (ax, ay, az, bx, by, bz) => NG.losRaw(W, H, hgt, ax, ay, az, bx, by, bz);
  S.los = los;

  /* ---- everything with a frequency ---- */
  const slots = []; for (let f = 141.2; f < 169.5; f += 1.3) if (!L.code || Math.abs(f - L.code) > 1.4) slots.push(+f.toFixed(1));
  const order = NG.rng(NG.hash(L.id + (L.daily || '')));
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(order() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  const device = (kind, label, o, f) => { Object.assign(o, { kind, label, f: f || slots.pop() }); S.devices.push(o); return o; };
  for (const [k, cells] of Object.entries(doorCells)) {
    const cfg = L.doors?.[k] || {};
    const d = { id: k, cells, open: false, y: 0, x: cells.reduce((s, c) => s + c[0] + .5, 0) / cells.length, z: cells.reduce((s, c) => s + c[1] + .5, 0) / cells.length, ...cfg };
    for (const [x, z] of cells) { solid[z * W + x] = 1; hgt[z * W + x] = 2.1; }
    if (cfg.reels) { d.kind = 'door'; d.label = 'REEL LOCK'; } else device('door', cfg.enc ? 'ENCRYPTED DOOR' : 'DOOR ' + k.toUpperCase(), d, cfg.enc ? L.code : 0);
    S.doors.push(d);
    if (L.open) openDoor(d, true);
  }
  for (const def of L.guards || []) {
    const [x, z, , look] = def.p[0];
    S.guards.push(device('guard', def.n, {
      x: x + .5, z: z + .5, a: (look ?? 90) * Math.PI / 180, ta: 0, way: def.p, wi: 0, wait: 0, state: 'patrol', meter: 0, stun: 0, asleep: false,
      route: [], goal: null, rt: 0, look: 0, lost: 0, walk: 0, known: 0, chat: 0, sees: false,
    }));
  }
  for (const [x, z, a, sweep] of L.cams || []) S.cams.push(device('cam', 'CAMERA ' + (S.cams.length + 1), { x, z, base: a * Math.PI / 180, sweep: sweep * Math.PI / 180, a: a * Math.PI / 180, meter: 0, stun: 0, ph: S.cams.length * 1.7 }));
  for (const [x, z] of L.speakers || []) S.speakers.push(device('speaker', 'SPEAKER ' + 'ABCD'[S.speakers.length], { x: x + .5, z: z + .5, on: 0 }));
  for (const [x, z] of L.ears || []) S.ears.push(device('ear', 'THE EAR', { x: x + .5, z: z + .5, a: 0, stun: 0, goal: null, route: [], rt: 0, walk: 0, angry: 0 }));
  if (L.station) S.station = device('station', L.station.label, { x: L.station.x, z: L.station.z });
  if (L.terms) {
    L.terms.forEach(([x, z], i) => S.terms.push(device('term', 'CARRIER ' + 'ABCD'[i], { x, z, hit: 0 })));
    S.boss = { hp: 3, live: 0, hop: 16, beam: -Math.PI / 2, round: 1, hurt: 0, beams: 1, x: W / 2, z: H / 2, meter: 0 };
  }
  const trail = [];

  /* ---- movement ---- */
  function openDoor(d, silent) {
    if (d.open) return;
    d.open = true;
    for (const [x, z] of d.cells) { solid[z * W + x] = 0; hgt[z * W + x] = 0; }
    S.occDirty = true;
    if (!silent) ev('door', { x: d.x, z: d.z });
  }
  function collide(o, r) {
    for (let z = Math.floor(o.z - r); z <= Math.floor(o.z + r); z++) for (let x = Math.floor(o.x - r); x <= Math.floor(o.x + r); x++) {
      const i = (x < 0 || z < 0 || x >= W || z >= H) ? -1 : z * W + x;
      if (i >= 0 && !solid[i]) continue;
      const nx = NG.clamp(o.x, x, x + 1), nz = NG.clamp(o.z, z, z + 1), dx = o.x - nx, dz = o.z - nz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-6) { o.x = nx + dx / d * r; o.z = nz + dz / d * r; }
    }
  }
  function route(o, gx, gz) {
    const s = at(o.x, o.z); let g = at(gx, gz);
    if (s < 0 || g < 0) return [];
    if (solid[g]) { /* aim beside an obstacle, on whichever side is nearer */
      let best = -1, bd = 1e9;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        const j = at(gx + dx, gz + dz); if (j < 0 || solid[j]) continue;
        const d = dx * dx + dz * dz + Math.hypot(gx + dx - o.x, gz + dz - o.z) * .02; if (d < bd) { bd = d; best = j; }
      }
      if (best < 0) return []; g = best;
    }
    const prev = new Int32Array(W * H).fill(-1), q = [s]; prev[s] = s;
    for (let h = 0; h < q.length && prev[g] < 0; h++) {
      const c = q[h], x = c % W, z = (c / W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
        const n = nz * W + nx; if (solid[n] || prev[n] >= 0) continue;
        if (dx && dz && (solid[z * W + nx] || solid[nz * W + x])) continue;
        prev[n] = c; q.push(n);
      }
    }
    if (prev[g] < 0) return [];
    const out = []; for (let c = g; c !== s; c = prev[c]) out.push([c % W + .5, ((c / W) | 0) + .5]);
    return out.reverse();
  }
  S.route = route;
  /* walk o toward (gx,gz); true on arrival */
  function go(o, gx, gz, spd, dt, turn = 5) {
    o.rt -= dt;
    if (!o.goal || Math.hypot(o.goal[0] - gx, o.goal[1] - gz) > .6 || o.rt <= 0) { o.goal = [gx, gz]; o.route = route(o, gx, gz); o.rt = 1.2 + rand() * .4; }
    while (o.route.length && Math.hypot(o.route[0][0] - o.x, o.route[0][1] - o.z) < .12) o.route.shift();
    if (!o.route.length) return true;
    const [tx, tz] = o.route[0], d = Math.hypot(tx - o.x, tz - o.z), a = Math.atan2(tz - o.z, tx - o.x);
    o.a = NG.turn(o.a, a, turn * dt);
    const k = Math.abs(NG.wrap(a - o.a)) > 1 ? .25 : 1, m = Math.min(d, spd * k * dt);
    o.x += (tx - o.x) / d * m; o.z += (tz - o.z) / d * m; o.walk += m;
    return false;
  }

  /* ---- noise and suspicion ---- */
  function noise(x, z, r, kind) {
    if (kind !== 'step' || r > 3) ev('noise', { x, z, r, kind });
    if (S.deaf > 0 && kind !== 'sweep') return;
    for (const g of S.guards) {
      if (g.asleep || g.stun > 0 || g.state === 'chase') continue;
      let d = Math.hypot(g.x - x, g.z - z); if (!los(g.x, 1.5, g.z, x, 1, z)) d *= 1.45;
      if (d > r) continue;
      if (g.state === 'patrol') ev('huh', { g });
      if (kind === 'step') { g.meter = Math.max(g.meter, .4); g.target = [x, z]; if (g.state !== 'invest') { g.state = 'look'; g.look = 1.1; } }
      else { g.target = [x, z]; g.state = 'invest'; g.look = 4.2; g.goal = null; g.lure = kind; }
    }
  }
  function raise(x, z, who) {
    if (S.alert !== 'alert') { S.stats.alerts++; ev('alert', { x, z, who }); }
    S.alert = 'alert'; S.alertT = 7; S.last = [x, z];
    const pool = S.guards.filter(g => !g.asleep && g.stun <= 0 && g.state !== 'chase').sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    for (const g of pool.slice(0, diff === 2 ? 3 : 2)) if (Math.hypot(g.x - x, g.z - z) < 13) { g.state = 'invest'; g.target = [x, z]; g.look = 3; g.goal = null; }
  }
  const bodyY = () => p.box ? .55 : p.creep ? .7 : 1.25;
  /* 0 when unseen, otherwise closeness 0..1 */
  function seesPlayer(x, y, z, a, half, range) {
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
    if (d > range || Math.abs(NG.wrap(Math.atan2(dz, dx) - a)) > half) return 0;
    return los(x, y, z, p.x, bodyY(), p.z) ? 1 - d / range * .85 : 0;
  }
  const fill = (c) => (0.55 + 2.9 * c * c) * (.5 + .5 * S.light) * (p.creep ? .8 : 1) * [.6, 1, 1.4][diff];
  S.half = .53; S.range = 8;

  function caught(how) {
    if (S.over || p.inv > 0) return;
    if (S.grace > 0) {
      S.grace--; S.stats.breaks++; p.inv = 2.2; p.box = false;
      for (const g of S.guards) if (Math.hypot(g.x - p.x, g.z - p.z) < 3) { g.stun = 2.6; }
      ev('break', { how, left: S.grace });
    } else { S.over = 'caught'; ev('caught', { how }); }
  }

  /* ---- keying the mic ---- */
  const strength = (d) => {
    const r = Math.hypot(d.x - p.x, d.z - p.z);
    return d.kind === 'station' || d.kind === 'term' ? .8 : NG.clamp(1.15 - r / 15, 0, 1);
  };
  S.strength = strength;
  const live = (d) => !(d.kind === 'guard' && d.asleep) && !(d.kind === 'door' && d.open);
  S.visibleDevices = () => S.devices.filter(d => live(d) && !d.enc && strength(d) > .05);
  function findLock() {
    let best = null, bs = 0;
    for (const d of S.devices) {
      if (!live(d) || strength(d) <= .05) continue;
      const off = Math.abs(d.f - S.f); if (off > NG.BAND.lock) continue;
      const s = strength(d) * (1 - off * .4); if (s > bs) { bs = s; best = d; }
    }
    return best;
  }
  function trace(n) {
    S.trace += n * [.7, 1, 1.3][diff];
    if (S.trace < 100) return;
    S.trace = 40; ev('sweep', {}); noise(p.x, p.z, 99, 'sweep');
  }
  function key() {
    const d = S.lock; p.keyT = .5;
    if (!d) { ev('dead', { why: 'NO CARRIER' }); return; }
    const costs = { guard: 1, cam: 1, speaker: 1, ear: 1, door: 0, station: 0, term: 0 }[d.kind];
    if (d.kind === 'term' && Math.hypot(d.x - p.x, d.z - p.z) > 2.8) { ev('dead', { why: d.voice ? 'GET CLOSER TO THE TERMINAL' : 'DEAD AIR' }); return; }
    if (S.battery < costs) { ev('dead', { why: 'BATTERY LOW' }); return; }
    S.battery -= costs; if (costs) S.stats.keys++;
    ev('key', { d });
    for (const e of S.ears) if (d !== e && e.stun <= 0) { e.hunt = [p.x, p.z]; e.goal = null; e.angry = 7; }
    if (d.kind === 'guard') { d.stun = 3; d.meter = 0; if (d.state === 'chase') d.lost = 2; d.jams = (d.jams || 0) + 1; d.stun = Math.max(1.2, 3.6 - d.jams * .6); trace(16); }
    else if (d.kind === 'cam') { d.stun = 7.5; d.meter = 0; trace(10); }
    else if (d.kind === 'ear') { d.stun = 9; d.hunt = null; }
    else if (d.kind === 'speaker') { d.on = 3.2; noise(d.x, d.z, 12, 'speaker'); trace(7); }
    else if (d.kind === 'door') { openDoor(d); trace(3); noise(d.x, d.z, 3.2, 'door'); }
    else if (d.kind === 'station') ev('dead', { why: 'IT KEYED BACK' });
    else if (d.kind === 'term') strike(d);
  }
  function strike(d) {
    const b = S.boss;
    if (!d.voice) { b.hop = Math.min(b.hop, 1); trace(25); ev('decoy', { d }); return; }
    b.hp--; b.hurt = 2.4; b.round++; b.meter = 0; d.hit = 3; ev('strike', { d, hp: b.hp });
    if (b.hp <= 0) { S.over = 'won'; ev('won', {}); return; }
    if (b.round === 2) S.echoOn = true;
    if (b.round === 3) b.beams = 2;
    hop();
  }
  function hop() { const b = S.boss; const o = [0, 1, 2, 3].filter(i => i !== b.live); b.live = o[Math.floor(rand() * o.length)]; b.hop = 20; S.terms.forEach((t, i) => { t.voice = i === b.live; }); ev('hop', {}); S.lockT = 0; }
  if (S.boss) { S.boss.live = 1; S.terms[1].voice = true; }

  function act() {
    if (S.pigeon && !S.pigeon.met && Math.hypot(S.pigeon.x - p.x, S.pigeon.z - p.z) < 1.5) { S.pigeon.met = true; S.stats.pigeon = 1; ev('pigeon', {}); return; }
    const g = S.hushable; if (!g) return;
    g.asleep = true; g.state = 'patrol'; g.meter = 0; g.stun = 0; S.stats.hush++; ev('hush', { g });
  }

  /* ---- per-actor updates ---- */
  function stepPlayer(dt, I) {
    p.inv = Math.max(0, p.inv - dt); p.keyT = Math.max(0, p.keyT - dt);
    if (I.box && L.boxed) { p.box = !p.box; if (p.box) S.stats.box++; ev('box', { on: p.box }); }
    let mx = I.mx || 0, mz = I.mz || 0, m = Math.hypot(mx, mz);
    if (m > 1) { mx /= m; mz /= m; m = 1; }
    p.creep = !!I.creep || (m > .05 && m < .55);
    const top = p.box ? 1.35 : p.creep ? 1.75 : 3.7, on = m > .12;
    const k = 1 - Math.exp(-dt * 14), n = on ? 1 / m : 0;
    p.vx += (mx * n * top - p.vx) * k; p.vz += (mz * n * top - p.vz) * k;
    const ox = p.x, oz = p.z; p.x += p.vx * dt; p.z += p.vz * dt; collide(p, .3);
    const d = Math.hypot(p.x - ox, p.z - oz); p.moving = d > .004; p.walk += d;
    if (on) p.a = NG.turn(p.a, Math.atan2(mz, mx), 12 * dt);
    p.stride += d;
    if (p.stride > (p.creep ? .9 : 1.25)) {
      p.stride = 0; S.stats.steps++;
      const wet = tile[at(p.x, p.z)] === '~', r = (p.creep || p.box ? (wet ? 2.4 : 0) : (wet ? 7 : 4.3)) * [.8, 1, 1.1][diff];
      ev('step', { r, wet, creep: p.creep, box: p.box }); if (r) noise(p.x, p.z, r, 'step');
    }
    /* how brightly the fixed lamps catch you */
    let l = S.flash * .8;
    for (const [x, z, r, , w = 1] of L.lamps) { const q = Math.hypot(p.x - x, p.z - z); if (q < r && los(x, 2.6, z, p.x, bodyY(), p.z)) l += w * (1 - q / r) * 1.3; }
    S.light = NG.clamp(l, .12, 1);
    for (const it of S.items) if (!it.got && Math.hypot(it.x - p.x, it.z - p.z) < .75) {
      if (it.kind === 'battery' && S.battery >= 3) continue;
      it.got = true;
      if (it.kind === 'battery') S.battery = 3;
      if (it.kind === 'tape') S.stats.tapes++;
      if (it.kind === 'reel' && ++S.reels >= S.need) { for (const q of S.doors) if (q.reels) openDoor(q); }
      ev('pick', { it });
    }
    S.charge += dt; if (S.battery >= 3) S.charge = 0; else if (S.charge > [10, 15, 20][diff]) { S.charge = 0; S.battery++; ev('charged', {}); }
    S.trace = Math.max(0, S.trace - dt * 1.5);
    S.hushable = null;
    for (const g of S.guards) {
      if (g.asleep || (g.state === 'chase' && g.stun <= 0) || p.box) continue;
      const q = Math.hypot(g.x - p.x, g.z - p.z);
      if (q < 1.25 && (g.stun > 0 || Math.abs(NG.wrap(Math.atan2(p.z - g.z, p.x - g.x) - g.a)) > 1.6)) S.hushable = g;
    }
    if (S.exit && Math.hypot(S.exit.x - p.x, S.exit.z - p.z) < .9) {
      if (S.reels < S.need) { if (!S.nagT || S.t - S.nagT > 5) { S.nagT = S.t; ev('dead', { why: `REELS ${S.reels} / ${S.need}` }); } }
      else { S.over = 'won'; ev('won', {}); }
    }
  }

  function stepGuard(g, dt) {
    g.sees = false;
    if (g.asleep) return;
    if (g.stun > 0) { g.stun -= dt; if (g.stun <= 0 && g.state !== 'patrol') { g.state = 'invest'; g.target = S.last || [g.x, g.z]; g.look = 2.5; } return; }
    const chase = g.state === 'chase';
    let c = seesPlayer(g.x, 1.5, g.z, g.a, chase ? .9 : S.half, chase ? 10.5 : S.range);
    const near = Math.hypot(p.x - g.x, p.z - g.z);
    if (!c && near < .85 && !p.box) c = 1;
    if (p.inv > 0) c = 0;
    if (p.box && !chase) { /* the box: furniture when still, a question when it walks */
      if (c && p.moving) { if (g.state !== 'invest' || g.lure !== 'box') { ev('boxhuh', { g }); g.state = 'invest'; g.lure = 'box'; g.look = 1.8; g.goal = null; } g.target = [p.x, p.z]; g.meter = Math.min(.8, g.meter + dt * .3); if (near < 1.6) g.meter += dt * 1.5; }
      else { g.meter = Math.max(0, g.meter - dt * .4); c = 0; }
      if (g.meter < 1) c = 0;
    }
    if (c) {
      g.sees = true; if (!p.box) g.meter += fill(c) * dt;
      if (g.meter > .35 && g.state === 'patrol') { g.state = 'look'; g.look = 1.2; ev('huh', { g }); }
      if (g.state === 'look') g.target = [p.x, p.z];
      if (g.meter >= 1) { if (!chase) { g.state = 'chase'; g.goal = null; } g.meter = 1; g.lost = 0; raise(p.x, p.z, g); }
    } else g.meter = Math.max(chase ? 1 : 0, g.meter - dt * .28);

    if (g.state === 'patrol') {
      const w = g.way[g.wi];
      if (S.alert === 'calm' || S.alert === 'caution') for (const o of S.guards) if (o.asleep && o !== g && Math.hypot(o.x - g.x, o.z - g.z) < 5 && Math.abs(NG.wrap(Math.atan2(o.z - g.z, o.x - g.x) - g.a)) < S.half && los(g.x, 1.5, g.z, o.x, .4, o.z)) { g.state = 'wake'; g.pal = o; ev('body', { g, o }); return; }
      if (g.wait > 0) {
        g.wait -= dt; const look = w[3];
        if (look !== undefined) g.a = NG.turn(g.a, look * Math.PI / 180 + (g.way.length < 2 ? Math.sin(S.t * .7 + g.f) * .5 : 0), 3 * dt); else g.a += Math.sin(g.wait * 4) * dt * 1.1;
        if (g.wait <= 0) g.wi = (g.wi + 1) % g.way.length;
      } else if (go(g, w[0] + .5, w[1] + .5, 1.55, dt, 4)) g.wait = g.way.length < 2 ? 1e9 : Math.max(.2, w[2] || .8);
    } else if (g.state === 'look') {
      g.a = NG.turn(g.a, Math.atan2(g.target[1] - g.z, g.target[0] - g.x), 5 * dt); g.look -= dt;
      if (g.look <= 0) { g.state = 'invest'; g.look = 2.6; g.goal = null; g.lure = ''; }
    } else if (g.state === 'invest') {
      if (go(g, g.target[0], g.target[1], 2.3, dt) || (g.lure === 'box' && Math.hypot(g.target[0] - g.x, g.target[1] - g.z) < 1.2)) {
        if (g.lure === 'speaker') g.a = NG.turn(g.a, Math.atan2(g.target[1] - g.z, g.target[0] - g.x), 5 * dt); else g.a += Math.sin(g.look * 2.2) * dt * 2.4;
        g.look -= dt; if (g.look <= 0) { ev('shrug', { g, lure: g.lure }); g.state = 'patrol'; g.wait = 0; g.goal = null; g.lure = ''; }
      }
    } else if (g.state === 'wake') {
      if (!g.pal.asleep) { g.state = 'patrol'; g.wait = 0; } else if (go(g, g.pal.x, g.pal.z, 2.4, dt) || Math.hypot(g.pal.x - g.x, g.pal.z - g.z) < 1) {
        g.look = (g.look > 0 && g.look < 2 ? g.look : 1.6) - dt;
        if (g.look <= .1) { g.pal.asleep = false; g.pal.state = 'invest'; g.pal.target = [g.pal.x, g.pal.z]; g.pal.look = 2; g.state = 'patrol'; g.wait = 0; g.goal = null; if (S.alert === 'calm') { S.alert = 'caution'; S.alertT = 12; } ev('woke', { g }); }
      }
    } else if (g.state === 'chase') {
      if (c) { g.target = [p.x, p.z]; g.lost = 0; if (near < 1.8) { g.a = NG.turn(g.a, Math.atan2(p.z - g.z, p.x - g.x), 9 * dt); } } else g.lost += dt;
      const end = go(g, g.target[0], g.target[1], [2.8, 3.35, 3.75][diff], dt, 9);
      if (near < .78 && p.inv <= 0) caught(g);
      if (!c && (end || g.lost > 4)) { g.state = 'invest'; g.look = 3.6; g.goal = null; g.meter = .5; g.lure = ''; }
    }
  }
  function stepCam(c, dt) {
    if (c.stun > 0) { c.stun -= dt; c.meter = 0; return; }
    c.ph += dt * .55; c.a = c.base + Math.sin(c.ph) * c.sweep;
    let s = seesPlayer(c.x, 2.05, c.z, c.a, .4, 8.5); if (p.box && !p.moving) s = 0; if (p.inv > 0) s = 0;
    if (s) { if (c.meter === 0) ev('camsee', { c }); c.meter += fill(s) * .8 * dt; if (c.meter >= 1) { c.meter = .6; raise(p.x, p.z, c); } } else c.meter = Math.max(0, c.meter - dt * .4);
  }
  function stepEar(e, dt) {
    if (e.stun > 0) { e.stun -= dt; return; }
    e.angry = Math.max(0, e.angry - dt);
    const t = e.hunt;
    if (t && go(e, t[0], t[1], 2.5, dt)) { e.a += dt * 2.5; if (e.angry <= 0) e.hunt = null; }
    else if (!t) e.a += dt * .6;
    if (Math.hypot(e.x - p.x, e.z - p.z) < (p.creep || p.box || !p.moving ? .8 : 2.1) && p.inv <= 0 && !(p.box && !p.moving)) { if (!e.cool) { e.cool = 4; ev('earhit', { e }); raise(p.x, p.z, e); } }
    e.cool = Math.max(0, (e.cool || 0) - dt);
  }
  function stepEcho(dt) { /* yourself, eleven seconds late */
    if (!L.echo && !S.echoOn) return;
    if (!trail.length && !p.moving) return;
    trail.push([p.x, p.z, p.a, p.creep, p.walk, p.box]);
    const lag = Math.round(11 / dt);
    if (trail.length > lag) {
      const e = trail[trail.length - lag];
      if (!S.echo) ev('echo', {});
      S.echo = { x: e[0], z: e[1], a: e[2], creep: e[3], walk: e[4], box: e[5] };
      if (!p.box && Math.hypot(e[0] - p.x, e[1] - p.z) < .55) caught('echo');
      if (trail.length > lag * 2) trail.splice(0, trail.length - lag);
    }
  }
  function stepBoss(dt) {
    const b = S.boss; b.hurt = Math.max(0, b.hurt - dt); b.hop -= dt; if (b.hop <= 0) hop();
    if (b.hurt <= 0) b.beam += dt * [.42, .5, .5][Math.min(2, b.round - 1)] * [.8, 1, 1.25][diff];
    let lit = 0;
    for (let i = 0; i < b.beams && b.hurt <= 0; i++) lit = Math.max(lit, beamSees(b.beam + i * Math.PI));
    if (p.inv > 0 || (p.box && !p.moving)) lit = 0;
    if (lit) { b.meter += dt * [.9, 1.35, 1.9][diff] * (.6 + lit * .6); if (b.meter >= 1) { b.meter = 0; caught('beam'); } } else b.meter = Math.max(0, b.meter - dt * .5);
  }
  function beamSees(a) { /* the lamp sits on the rim of the tower so its own block never shadows it */
    const x = S.boss.x + Math.cos(a) * 3.7, z = S.boss.z + Math.sin(a) * 3.7;
    return seesPlayer(x, 1.8, z, a, .26, 16);
  }

  S.step = (dt, I = {}) => {
    if (S.over) return;
    S.t += dt;
    if (I.tuneTo) S.f = I.tuneTo;
    if (I.tune) S.f = NG.clamp(S.f + I.tune * dt * 5, NG.BAND.lo, NG.BAND.hi);
    if (I.seek) {
      const fs = S.visibleDevices().map(d => d.f).sort((a, b) => a - b), n = I.seek > 0 ? fs.find(f => f > S.f + .25) ?? fs[0] : [...fs].reverse().find(f => f < S.f - .25) ?? fs[fs.length - 1];
      if (n) S.f = n; ev('seek', {});
    }
    const lk = findLock(); if (lk !== S.lock) { S.lock = lk; S.lockT = 0; if (lk) ev('lock', { d: lk }); }
    if (lk) { S.lockT += dt; if (lk.kind === 'guard') { S.stats.listened += dt; lk.known += dt; } if (lk.kind === 'term' && S.lockT > .9) lk.id = lk.voice ? 'ZERO' : 'DEAD'; }
    for (const t of S.terms) if (t !== lk) t.id = '';
    if (I.key) key();
    if (I.act) act();
    stepPlayer(dt, I); if (S.over) return;
    for (const g of S.guards) stepGuard(g, dt);
    for (const c of S.cams) stepCam(c, dt);
    for (const e of S.ears) stepEar(e, dt);
    for (const s of S.speakers) s.on = Math.max(0, s.on - dt);
    for (const d of S.doors) d.y = NG.clamp(d.y + (d.open ? dt * 2.4 : 0), 0, 1);
    stepEcho(dt); if (S.boss) stepBoss(dt);
    if (S.over) return;
    if (S.guards.some(g => g.state === 'chase' && g.sees && g.stun <= 0)) S.alertT = 7;
    else if (S.alert !== 'calm') {
      S.alertT -= dt;
      if (S.alertT <= 0) { if (S.alert === 'alert') { S.alert = 'caution'; S.alertT = 9; ev('evade', {}); } else { S.alert = 'calm'; ev('calm', {}); } }
    }
    if (L.rain) {
      S.deaf = Math.max(0, S.deaf - dt); S.flash = Math.max(0, S.flash - dt * 2.2); S.nextBolt -= dt;
      if (S.nextBolt <= 0) { S.nextBolt = (L.storm ? 6 : 13) + rand() * 9; S.flash = 1; S.deaf = 3; ev('bolt', {}); }
    }
    if (opt.pigeon && L.storm) { S.pg = (S.pg ?? 3) - dt; if (S.pg <= 0) { const g = S.guards.filter(q => q.stun <= 0 && !q.asleep).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (g && Math.hypot(g.x - p.x, g.z - p.z) < 10) { g.stun = 4; g.meter = 0; g.splat = 1; S.pg = 5.5; ev('splat', { g }); } else S.pg = .5; } }
    if (S.limit) { S.limit = Math.max(0, S.limit - dt); if (!S.limit) { S.over = 'caught'; ev('caught', { how: 'time' }); } }
    for (const [i, h] of (L.hints || []).entries()) if (!S.hintsSeen.has(i) && p.x >= h.r[0] && p.x <= h.r[2] + 1 && p.z >= h.r[1] && p.z <= h.r[3] + 1) { S.hintsSeen.add(i); ev('hint', { t: h.t }); }
  };
  /* sector grade: a score out of 1000 and one letter */
  S.grade = () => {
    const s = S.stats, over = Math.max(0, S.t - L.par);
    const score = Math.round(NG.clamp(1000 - s.alerts * 120 - s.breaks * 100 - over * 2 - s.hush * 15 + s.tapes * 50 + s.pigeon * 50, 50, 1100));
    return { score, letter: score >= 1000 ? 'S' : score >= 850 ? 'A' : score >= 650 ? 'B' : score >= 400 ? 'C' : 'D' };
  };
  return S;
};
