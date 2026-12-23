/* NIGHT GLASS — the scene. Turns a simulation into boxes, torches and rain. */
NG.HUE = { amber: [1, .62, .26], cold: [.55, .8, 1], green: [.25, 1, .72], blue: [.3, .45, 1], red: [1, .2, .14] };
NG.makeScene = (G) => {
  let S = null, rings = [], cam = { x: 0, z: 0, k: 1 }, shake = 0, glitch = 0, alert = 0, bodies = new Map(), t = 0, intro = 0, last = null, sparks = [];
  const { add, limb } = G, rm = () => NG.settings?.still;
  function load(sim) {
    S = sim; rings = []; sparks = []; bodies = new Map(); G.clearStatic(); G.setOcc(S.W, S.H, S.hgt); S.occDirty = false;
    const T = S.L.theme, s = G.stat, R = NG.rng(NG.hash(S.L.id)), v = (c, k) => c.map(q => q * k);
    if (S.L.rain) { add(s, 'box', S.W / 2, -3.2, S.H / 2, 150, .1, 120, [.02, .04, .05], { m: 11 }); for (let x = 3; x < S.W; x += 8) for (let z = 10; z < S.H + 1; z += 9) if (S.tile[Math.min(S.H - 1, z) * S.W + x] !== ' ') add(s, 'cyl', x, -2, z, .7, 4, .7, v(T.wall, .5)); }
    for (let z = 0; z < S.H; z++) for (let x = 0; x < S.W; x++) {
      const c = S.tile[z * S.W + x], X = x + .5, Z = z + .5, r = R(); if (c === ' ') continue;
      if (c === '#') { const h = NG.HEIGHT['#']; add(s, 'box', X, h / 2 - .15, Z, 1, h + .3, 1, T.wall, { m: 2 }); if (S.L.rain && r > .965) { add(s, 'cyl', X, h + .9, Z, .06, 1.8, .06, T.wall); add(s, 'box', X, h + 1.85, Z, .1, .1, .1, [1, .1, .05], { m: 8, e: 1.4 }); } continue; }
      add(s, 'box', X, -.15, Z, 1, .3, 1, T.floor, { m: c === '~' ? 6 : 1 });
      if (c === '|') { add(s, 'box', X, .55, Z, 1, .06, .06, [.55, .45, .2]); add(s, 'box', X, .28, Z, 1, .04, .04, [.45, .38, .2]); add(s, 'box', X, .28, Z, .06, .56, .06, [.4, .35, .2]); }
      if (c === 'o') { add(s, 'box', X, .46, Z, .9, .92, .9, v(T.crate, .8 + r * .5), { yaw: 0 }); add(s, 'box', X, .46, Z, .96, .1, .96, v(T.crate, .5)); if (r > .7) add(s, 'box', X, .95, Z, .5, .05, .5, v(T.crate, 1.4), { yaw: r * 3 }); }
      if (c === 'O') { add(s, 'box', X, .95, Z, 1, 1.9, 1, r > .5 ? [.32, .16, .1] : [.13, .23, .26], { m: 10 }); for (let k = 0; k < 4; k++) add(s, 'box', X - .375 + k * .25, .95, Z, .06, 1.8, 1.04, [.1, .11, .12]); }
      if (c === 'S') add(s, 'box', X, .95, Z, .98, 1.9, .82, v(T.wall, .75), { m: 4 });
      if (c === 'm') { add(s, 'box', X, .4, Z, .96, .8, .7, v(T.wall, .9)); add(s, 'box', X, 1.02, Z - .1, .62, .46, .4, [.12, .13, .13]); add(s, 'box', X, 1.03, Z + .105, .5, .36, .02, [.3, .9, .75], { m: 5 }); }
      if (c === '=') { add(s, 'box', X, .32, Z, 1.02, .5, .5, [.2, .3, .3]); add(s, 'box', X, .66, Z, 1.02, .3, .34, [.34, .2, .13]); if (r > .5) add(s, 'cyl', X, .8, Z, .3, .12, .3, [.6, .12, .08]); }
      if (c === '.' && !S.L.rain && r > .985) add(s, 'box', X + .2, .02, Z, .3, .02, .22, [.5, .5, .42], { yaw: r * 60 });
    }
    for (const [x, z, , hue] of S.L.lamps) { const c = NG.HUE[hue]; add(s, 'box', x, 2.75, z, .5, .07, .16, c, { m: 8, e: .8 }); }
    if (S.boss) { const b = S.boss; add(s, 'box', b.x, 1.85, b.z, 5.9, 3.7, 3.9, [.16, .13, .14], { m: 2 }); }
    G.uploadStatic(); cam.x = S.player.x; cam.z = S.player.z; last = null;
  }
  const phase = (o) => Math.sin(o.walk * 3.6);
  function man(D, o, c, { creep = 0, dead = 0, lamp = null, hood = 0, stun = 0 } = {}) {
    const A = { x: o.x, z: o.z, a: o.a, y: 0 };
    if (dead) { /* asleep: sat down against nothing in particular */
      limb(D, 'box', A, .3, .1, -.12, .6, .17, .17, c.leg, { m: 12 }); limb(D, 'box', A, .3, .1, .12, .6, .17, .17, c.leg, { m: 12 }); limb(D, 'box', A, -.05, .36, 0, .28, .55, .44, c.body, { m: 12, pitch: .35 }); limb(D, 'box', A, .02, .75, 0, .27, .27, .27, c.head, { m: 12, pitch: -.6 }); return; }
    const w = phase(o) * (creep ? .45 : .75), dn = creep ? .2 : 0, ln = creep ? -.55 : stun ? Math.sin(t * 30) * .12 : -.06, h = .78 - dn;
    limb(D, 'box', A, 0, h, -.12, .17, h, .17, c.leg, { m: 12, pitch: w, oy: -h / 2 }); limb(D, 'box', A, 0, h, .12, .17, h, .17, c.leg, { m: 12, pitch: -w, oy: -h / 2 });
    limb(D, 'box', A, 0, h, 0, .27, .58, .46, c.body, { m: 12, pitch: ln, oy: .27 });
    const sh = h + .5, sf = -Math.sin(ln) * .5; const arm = stun ? 2.6 : 0;
    limb(D, 'box', A, sf, sh, -.3, .14, .52, .14, c.arm, { m: 12, pitch: arm || -w * .8, oy: -.22 }); limb(D, 'box', A, sf, sh, .3, .14, .52, .14, c.arm, { m: 12, pitch: arm || (lamp ? 1.25 : w * .8), oy: -.22 });
    const hy = sh + .24, hf = sf * 1.35 + .02;
    limb(D, 'box', A, hf, hy, 0, .29, .3, .29, c.head, { m: 12 });
    if (hood) { /* the listener: headset, whip aerial, a set on the back with its valves lit */
      limb(D, 'box', A, hf - .02, hy + .16, 0, .12, .06, .4, [.08, .09, .1]); for (const r of [-.19, .19]) limb(D, 'cyl', A, hf, hy, r, .17, .17, .07, [.2, .95, .85], { e: .9, m: 8 });
      limb(D, 'box', A, sf - .24, h + .3, 0, .18, .42, .36, [.16, .18, .16], { pitch: ln }); limb(D, 'box', A, sf - .34, h + .38, 0, .02, .1, .22, [1, .55, .18], { m: 8, e: o.keyT > 0 ? 3 : .9 }); limb(D, 'cyl', A, sf - .28, h + 1, .13, .025, 1, .025, [.5, .55, .55], { pitch: .15 });
    } else { limb(D, 'box', A, hf - .02, hy + .13, 0, .35, .15, .35, c.helm, { m: 12 }); limb(D, 'box', A, hf + .15, hy + .02, 0, .03, .08, .24, c.visor, { m: 8, e: 1.1 }); }
    if (lamp) limb(D, 'box', A, .42, sh - .12, .3, .2, .09, .09, lamp, { m: 8, e: 1.3 });
  }
  function boxman(D, o) { const A = { x: o.x, z: o.z, a: o.a }, y = .42 + Math.abs(phase(o)) * (o.moving ? .07 : 0), c = [.55, .38, .2]; limb(D, 'box', A, 0, y, 0, .86, .74, .86, c, { m: 12 }); limb(D, 'box', A, 0, y + .38, 0, .88, .02, .12, [.75, .62, .4]); limb(D, 'box', A, .432, y + .08, 0, .01, .1, .34, [.02, .02, .02]); limb(D, 'box', A, .433, y - .18, .2, .01, .14, .2, [.2, .12, .07]); }
  function bird(D, o, y = 0) { const A = { x: o.x, z: o.z, a: o.a, y: y + Math.max(0, Math.sin(t * 5)) * .03 }, g = [.34, .37, .42]; limb(D, 'box', A, 0, .2, 0, .32, .18, .2, g, { m: 12, pitch: .2 }); limb(D, 'box', A, -.2, .19, 0, .2, .05, .14, [.2, .22, .26]); limb(D, 'box', A, .13, .36, 0, .13, .22, .13, [.2, .42, .36], { m: 12 }); limb(D, 'box', A, .22, .4, 0, .08, .04, .05, [.95, .6, .3]); limb(D, 'cyl', A, .13, .42, .08, .07, .07, .03, [1, .6, .2], { m: 8, e: 1 }); for (const r of [-.05, .05]) limb(D, 'box', A, 0, .06, r, .03, .12, .03, [.9, .45, .25]); }
  const V3 = (f, u) => { const l = Math.hypot(1, u); return [Math.cos(f) / l, u / l, Math.sin(f) / l]; };
  /* the visible volume of a torch: rays walked through the same height grid */
  function fan(x, y, z, a, half, range, c, k, ty = .5) {
    const N = 18; let px = 0, pz = 0;
    for (let i = 0; i <= N; i++) {
      const q = a - half + 2 * half * i / N, cx = Math.cos(q), cz = Math.sin(q); let lo = range;
      for (let d = .5; d <= range; d += .35) if (!S.los(x, y, z, x + cx * d, ty + (y - ty) * Math.max(0, 1 - d / range), z + cz * d)) { lo = d - .2; break; }
      const X = x + cx * lo, Z = z + cz * lo, e = k * (1 - lo / range) * .5;
      if (i) { G.tris.push(x, y - .1, z, ...c, k, px, .25, pz, ...c, e, X, .25, Z, ...c, e); } px = X; pz = Z;
    }
  }
  function dots(pts, c, k) { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) * 2)); for (let j = 0; j < n; j += 1) { const p = (j + (t * 1.5) % 1) / n, q = p + .4 / n; G.lines.push(ax + (bx - ax) * p, .06, az + (bz - az) * p, ...c, k, ax + (bx - ax) * q, .06, az + (bz - az) * q, ...c, k); } } }

  const GUARD = { leg: [.19, .19, .22], body: [.42, .37, .26], arm: [.35, .31, .23], head: [.6, .45, .35], helm: [.27, .28, .3], visor: [1, .55, .2] };
  const YOU = { leg: [.12, .17, .19], body: [.17, .34, .36], arm: [.15, .28, .3], head: [.14, .2, .22] };
  const ECHO = { leg: [.35, .1, .12], body: [.5, .14, .16], arm: [.4, .1, .12], head: [.5, .14, .16] };
  function draw(dt, view = {}) {
    t += dt; if (!S) return; const D = G.dyn, X = G.xray, p = S.player, T = S.L.theme, lk = view.title ? null : S.lock;
    for (const q of [D, X]) { q.box.clear(); q.cyl.clear(); } if (S.occDirty) { G.setOcc(S.W, S.H, S.hgt); S.occDirty = false; }
    const lights = [], L = (o) => { o.d = Math.hypot(o.x - cam.x, o.z - cam.z); o.pri ||= 0; if (o.d < 24) lights.push(o); };
    S.L.lamps.forEach(([x, z, r, hue, w], i) => { const fl = !rm() && Math.sin(t * 9 + i * 7) * Math.sin(t * 3.1 + i) > .93 ? .4 : 1; L({ x, y: 2.65, z, r: r * 1.25, c: NG.HUE[hue].map(q => q * w * 1.05 * fl) }); });
    /* the operative */
    if (!view.title) {
      if (p.box) boxman(D, p); else man(D, p, YOU, { creep: p.creep, hood: 1 });
      if (!(p.inv > 0 && Math.floor(t * 14) % 2)) L({ x: p.x, y: 1.9, z: p.z, r: 3.2, c: [.16, .32, .32], noShadow: 1, pri: 3 });
      if (p.keyT > 0) L({ x: p.x, y: 1.5, z: p.z, r: 5, c: [1, .6, .2].map(q => q * p.keyT * 2), pri: 2 });
    }
    if (S.echo) { const e = S.echo; if (e.box) boxman(D, e); else man(D, { ...e, x: e.x + (Math.random() - .5) * .05 }, ECHO, { creep: e.creep, hood: 1 }); L({ x: e.x, y: 1, z: e.z, r: 3.4, c: [1, .1, .12], noShadow: 1, pri: 2 }); if (!rm()) for (let i = 0; i < 3; i++) { const y = Math.random() * 1.6; G.lines.push(e.x - .5, y, e.z, 1, .2, .2, .6, e.x + .5, y, e.z, 1, .2, .2, .2); } }
    for (const g of S.guards) {
      const hot = g.state === 'chase', sus = g.state !== 'patrol', c = g.stun > 0 ? [.2, .8, 1] : hot ? [1, .2, .1] : sus ? [1, .75, .15] : [1, .82, .55], mine = lk === g || g.known > 5;
      man(D, g, g.splat && g.stun > 0 ? { ...GUARD, helm: [.8, .8, .75], body: [.7, .7, .66] } : GUARD, { dead: g.asleep, lamp: g.stun > 0 || g.asleep ? null : c, stun: g.stun > 0 });
      if (g.asleep) continue;
      if (mine) { man(X, g, GUARD, {}); if (g.way.length > 1 && g.state === 'patrol') dots([...g.way, g.way[0]].map(w => [w[0] + .5, w[1] + .5]), [.2, .9, .85], .5); }
      if (g.stun <= 0) { const dir = V3(g.a, -.13), fx = g.x + Math.cos(g.a) * .3, fz = g.z + Math.sin(g.a) * .3; L({ x: g.x, y: 1.5, z: g.z, r: hot ? 13 : 10.5, dir, cos: Math.cos(hot ? .62 : S.half), c: c.map(q => q * 1.5), pri: 1 }); fan(fx, 1.45, fz, g.a, hot ? .6 : S.half, S.range, lk === g ? [.3, .9, .85] : c, .085); }
    }
    for (const c of S.cams) { const A = { x: c.x, z: c.z, a: c.a, y: 0 }, on = c.stun <= 0, col = on ? (c.meter > 0 ? [1, .2, .1] : [1, .35, .3]) : [.2, .8, 1]; limb(D, 'box', A, 0, 2.1, 0, .44, .2, .22, [.4, .42, .42], { pitch: -.35 }); limb(D, 'box', A, .24, 2, 0, .04, .1, .1, col, { m: 8, e: 1.6 }); add(D, 'cyl', c.x, 2.35, c.z, .08, .4, .08, [.2, .2, .22]); if (on) { L({ x: c.x, y: 2.05, z: c.z, r: 9.5, dir: V3(c.a, -.3), cos: Math.cos(.42), c: [1.1, .3, .22], pri: 1 }); fan(c.x, 2, c.z, c.a, .4, 8, lk === c ? [.3, .9, .85] : [1, .25, .2], .08); } if (lk === c) limb(X, 'box', A, 0, 2.1, 0, .44, .2, .22, [1, 1, 1]); }
    for (const e of S.ears) { const y = .95 + Math.abs(Math.sin(e.walk * 4)) * .06, A = { x: e.x, z: e.z, a: e.a, y: 0 }, c = e.stun > 0 ? [.2, .8, 1] : e.hunt ? [1, .25, .12] : [.9, .8, .4]; for (let k = 0; k < 3; k++) { const q = e.a + k * 2.1 + .5, w = Math.sin(e.walk * 6 + k * 2) * .12; add(D, 'box', e.x + Math.cos(q) * .28, .45 + w * .3, e.z + Math.sin(q) * .28, .07, .9, .07, [.35, .36, .38]); } limb(D, 'cyl', A, 0, y, 0, .5, .3, .5, [.4, .42, .44]); limb(D, 'cyl', A, .22, y + .38, 0, 1, .06, 1, [.62, .64, .66], { pitch: 1.2 }); limb(D, 'box', A, .4, y + .38, 0, .1, .1, .1, c, { m: 8, e: 1.6 }); L({ x: e.x, y: 1.2, z: e.z, r: 4, c: c.map(q => q * .7), pri: 1 }); if (lk === e) limb(X, 'cyl', A, 0, y, 0, .5, .6, .5, [1, 1, 1]); }
    for (const d of S.doors) if (d.y < 1) for (const [x, z] of d.cells) { const h = 2, y = h / 2 - d.y * h; const horiz = d.cells.length > 1 ? d.cells[0][1] === d.cells[1][1] : S.solid[z * S.W + x - 1] && S.solid[z * S.W + x + 1]; add(D, 'box', x + .5, y, z + .5, horiz ? 1 : .5, h, horiz ? .5 : 1, [.42, .44, .42], { m: 9 }); add(D, 'box', x + .5, h + .06 - d.y * h, z + .5, .3, .06, .3, d.enc ? [1, .6, .15] : d.reels ? [1, .2, .15] : [.25, .9, .8], { m: 8, e: 1.2 }); }
    for (const s of S.speakers) { const k = s.on > 0 ? 1 + Math.sin(t * 60) * .12 : 1; add(D, 'box', s.x, .55, s.z, .5 * k, .8 * k, .5 * k, [.2, .21, .22]); add(D, 'cyl', s.x, .97 * k, s.z, .34 * k, .06, .34 * k, s.on > 0 ? [1, .7, .2] : [.25, .7, .65], { m: 8, e: s.on > 0 ? 1.6 : .55 }); if (s.on > 0) L({ x: s.x, y: 1.5, z: s.z, r: 5, c: [1, .6, .2], pri: 1 }); }
    if (S.station) { const s = S.station; add(D, 'cyl', s.x, 1.2, s.z, .5, 2.4, .5, [.24, .26, .28]); for (let k = 0; k < 4; k++) add(D, 'cyl', s.x, .7 + k * .5, s.z, .56, .09, .56, Math.floor(t * 3) % 4 === k ? [1, .7, .25] : [.3, .25, .15], { m: 8, e: 1 }); L({ x: s.x, y: 2.2, z: s.z + .7, r: 4, c: [1, .6, .25], noShadow: 1 }); }
    for (const it of S.items) if (!it.got) { const y = .55 + Math.sin(t * 2.4 + it.x) * .08, c = it.kind === 'tape' ? [1, .72, .3] : it.kind === 'reel' ? [1, .3, .25] : [.3, 1, .7]; if (it.kind === 'reel') { limb(D, 'cyl', { x: it.x, z: it.z, a: t * 1.3 }, 0, y, 0, .5, .1, .5, c, { pitch: 1.57, e: .5 }); limb(D, 'cyl', { x: it.x, z: it.z, a: t * 1.3 }, 0, y, 0, .2, .14, .2, [.1, .1, .1], { pitch: 1.57 }); } else if (it.kind === 'tape') { add(D, 'box', it.x, y, it.z, .42, .27, .08, [.14, .13, .12], { yaw: t }); add(D, 'box', it.x, y, it.z, .3, .1, .1, c, { yaw: t, m: 8, e: .9 }); } else { add(D, 'cyl', it.x, y, it.z, .2, .36, .2, [.15, .18, .17]); add(D, 'cyl', it.x, y + .05, it.z, .22, .14, .22, c, { m: 8, e: .9 }); } L({ x: it.x, y: 1, z: it.z, r: 2.6, c: c.map(q => q * .55), noShadow: 1 }); }
    if (S.pigeon) { bird(D, S.pigeon); L({ x: S.pigeon.x, y: 1.2, z: S.pigeon.z, r: 2.2, c: [.5, .4, .2], noShadow: 1 }); }
    if (S.pg !== undefined && !rm()) bird(D, { x: p.x + Math.cos(t * 1.4) * 1.6, z: p.z + Math.sin(t * 1.4) * 1.6, a: t * 1.4 + 1.57 }, 1.7);
    if (S.exit) { const open = S.reels >= S.need; const c = open ? [.25, 1, .7] : [1, .25, .15]; add(D, 'cyl', S.exit.x, .03, S.exit.z, 1.5, .04, 1.5, c, { m: 8, e: .35 + .25 * Math.sin(t * 3) }); L({ x: S.exit.x, y: 1, z: S.exit.z, r: 4, c: c.map(q => q * .8), noShadow: 1 }); for (let i = 0; i < 10; i++) { const a = i / 10 * NG.TAU + t * .4; G.lines.push(S.exit.x + Math.cos(a) * .72, .05, S.exit.z + Math.sin(a) * .72, ...c, .5, S.exit.x + Math.cos(a) * .72, 1.7, S.exit.z + Math.sin(a) * .72, ...c, 0); } }
    if (S.boss) { const b = S.boss, hu = b.hurt > 0; for (const [x, z, sx, sz] of [[0, 2.02, 3.3, .1], [0, -2.02, 3.3, .1], [3.02, 0, .1, 3.3], [-3.02, 0, .1, 3.3]]) add(D, 'box', b.x + x, 1.95, b.z + z, sx, 3.3, sz, hu ? [1, .25, .2] : [1, .72, .6], { m: 3, q: hu && Math.floor(t * 12) % 2 ? 0 : 2, e: 1.15 });
      add(D, 'cyl', b.x, 4, b.z, 1, .6, 1, [.2, .2, .22]); if (!hu) for (let i = 0; i < b.beams; i++) { const a = b.beam + i * Math.PI, x = b.x + Math.cos(a) * 3.7, z = b.z + Math.sin(a) * 3.7; L({ x, y: 1.8, z, r: 20, dir: V3(a, -.06), cos: Math.cos(.28), c: [2.2, 1.6, 1.3], pri: 4 }); fan(x, 1.8, z, a, .26, 16, [1, .7, .55], .16, .6); } L({ x: b.x, y: 3.6, z: b.z + 4.4, r: 11, c: hu ? [1.4, .2, .1] : [.7, .22, .2], noShadow: 1, pri: 1 }); }
    for (const q of S.terms) { const c = q.hit > 0 ? [1, 1, 1] : q.id === 'ZERO' ? [1, .25, .15] : q.id === 'DEAD' ? [.3, .35, .4] : [1, .6, .2]; add(D, 'cyl', q.x, .03, q.z, 3.4, .03, 3.4, c, { m: 8, e: .035 + .02 * Math.sin(t * 4) }); add(D, 'cyl', q.x, 1.7, q.z + (q.z < 11 ? -.9 : .9), .1, 3, .1, [.3, .3, .32]); add(D, 'box', q.x, 3.2, q.z + (q.z < 11 ? -.9 : .9), .3, .3, .3, c, { m: 8, e: 1.3 }); }
    if (S.L.steam && !rm()) for (let i = 0; i < 26; i++) { const q = (t * .35 + i * .37) % 1, bx = [10, 14.5, 23.5, 30, 5][i % 5], bz = [6, 9, 3, 5, 9.4][i % 5]; add(D, 'box', bx + Math.sin(i * 9 + t) * .4 * q, q * 2.4, bz + Math.cos(i * 5) * .3 * q, .1 + q * .3, .1 + q * .3, .1 + q * .3, [.2, .26, .26].map(v => v * (1 - q)), { yaw: t + i }); }
    /* noise you make, sparks you cause */
    rings = rings.filter(r => (r.age += dt) < r.life); const RR = rings.map(r => ({ x: r.x, z: r.z, r: r.max * (1 - Math.pow(1 - r.age / r.life, 2.4)), a: (1 - r.age / r.life) * r.k }));
    if (view.title !== 1 && !view.title) RR.push({ x: p.x, z: p.z, r: .42, a: .28 });
    if (lk && lk.kind !== 'station') G.lines.push(p.x, 1.2, p.z, .2, 1, .9, .55, lk.x, 1.4, lk.z, .2, 1, .9, .1);
    sparks = sparks.filter(s => (s.l -= dt) > 0); for (const s of sparks) { s.vy -= 9 * dt; s.x += s.vx * dt; s.y = Math.max(.05, s.y + s.vy * dt); s.z += s.vz * dt; G.lines.push(s.x, s.y, s.z, ...s.c, s.l * 2, s.x - s.vx * .04, s.y - s.vy * .04, s.z - s.vz * .04, ...s.c, 0); }
    /* the lens */
    shake = Math.max(0, shake - dt * 2.2); glitch = Math.max(0, glitch - dt * 1.7); intro = Math.max(0, intro - dt);
    alert += ((S.alert === 'alert' ? .8 : S.alert === 'caution' ? .18 : 0) - alert) * Math.min(1, dt * 5);
    let eye, at, fov = .72;
    const portrait = innerWidth < innerHeight, dist = (portrait ? 1.3 : 1) * (S.boss ? 1.3 : 1);
    if (view.title) { const a = t * .05 + 2.2; at = [19 + Math.sin(t * .07) * 5, .4, 13]; eye = [at[0] + Math.cos(a) * 13, 5.4 + Math.sin(t * .11) * 1.2, at[2] + Math.abs(Math.sin(a)) * 11 + 3]; cam.x = at[0]; cam.z = at[2]; fov = .8; }
    else {
      const k = 1 - Math.exp(-dt * 5); cam.x += (p.x + Math.cos(p.a) * 1.1 - cam.x) * k; cam.z += (p.z + Math.sin(p.a) * .8 - cam.z) * k;
      const q = rm() ? 0 : Math.pow(intro / 2.6, 2), s = shake * shake * .35 * (NG.settings?.shake === false || rm() ? 0 : 1), sx = Math.sin(t * 61) * s, sz = Math.cos(t * 53) * s, talk = view.talk ? .72 : 1;
      at = [cam.x + sx, .5, cam.z + sz]; eye = [cam.x + sx + q * 9, (11.6 * talk) * dist - q * 6.4, cam.z + 8 * talk * dist + sz + q * 3];
    }
    G.render({ t, eye, at, fov, lights, rings: RR, amb: T.amb.map(v => v * (NG.settings?.bright ?? 1) * 2.5), fog: T.fog, focus: view.title ? [at[0], 0, at[2]] : [p.x, 0, p.z], wet: S.L.rain ? 1 : 0, flash: rm() ? S.flash * .25 : Math.pow(S.flash, 1.6) * (.7 + .3 * Math.sin(t * 50)), rain: S.L.rain && !rm(), alert, glitch: rm() ? 0 : Math.min(1, glitch + (S.echo ? NG.clamp(1 - Math.hypot(S.echo.x - p.x, S.echo.z - p.z) / 5, 0, 1) * .5 : 0)), cut: !view.title, still: rm(), desat: view.desat || 0 });
  }
  return {
    load, draw, get cam() { return cam; },
    ring(x, z, max, k = .5, life = .7) { rings.push({ x, z, max, k, life, age: 0 }); if (rings.length > 7) rings.shift(); },
    kick(s = 1, g = 0) { shake = Math.max(shake, s); glitch = Math.max(glitch, g); },
    burst(x, y, z, c, n = 18) { for (let i = 0; i < n; i++) { const a = Math.random() * NG.TAU, v = 1 + Math.random() * 3; sparks.push({ x, y, z, vx: Math.cos(a) * v, vy: 1 + Math.random() * 3.5, vz: Math.sin(a) * v, l: .3 + Math.random() * .4, c }); } },
    intro() { intro = 2.6; },
  };
};
