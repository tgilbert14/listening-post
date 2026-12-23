/* NIGHT GLASS — the relay, floor by floor.
   Tiles: # wall · o crate (creep behind it) · O container · S server rack
   m console · = pipe · | rail · ~ standing water (loud) · space = the sea
   a-h radio doors · P start · X exit · T tape · + battery · R reel · Q pigeon
   Guard waypoints are [x, z, wait, lookDegrees]; 0 = east, 90 = south. */
NG.LEVELS = [
  {
    id: 'deck', name: 'DECK NINE', sub: 'OFFSHORE RELAY // EXTERIOR', par: 90, rain: true, boxed: false,
    theme: { floor: [.17, .2, .22], wall: [.2, .25, .28], crate: [.3, .25, .17], amb: [.055, .08, .11], fog: [.012, .025, .038] },
    map: [
      '        ##########################',
      '        #........#..~.......R#...#',
      '        #.oo..T..#.oo........#...#',
      '        #.oo.....#.oo....oo..#.X.#',
      '        #........b.......oo..c...#',
      '        #...oo...b...........c...#',
      '        #...oo...#..~~...o...#.Q.#',
      '        #........#..~~...o...#...#',
      '        #####aa###################',
      '        #........................#',
      '        #..oo......OO.......~~...#',
      '        #..oo......OO.......~~...#',
      '        #..........OO....oo....R.#',
      '||||||||#....o...........oo...T..#',
      '.............o......oo...........#',
      '.P..................oo...........#',
      '.................................#',
      '||||||||#.......oo.......OO......#',
      '        #.......oo.......OO..+...#',
      '        ##########################',
    ],
    guards: [
      { n: 'MOSS', p: [[18, 10, 1.2], [18, 16, 1.2], [30, 16, 1.6], [30, 10, 1.2]] },
      { n: 'DILL', p: [[27, 4, 0, 180]] },
    ],
    speakers: [[24, 7]],
    lamps: [[13, 15, 8, 'amber', .8], [28, 13, 7, 'cold', .6], [13.5, 9.6, 5, 'cold', .8], [12, 4.5, 6, 'amber', .6], [23, 2.5, 7, 'cold', .7], [31.5, 3.5, 5, 'green', 1]],
    tapes: ['t01', 't02'],
    hints: [
      { r: [0, 13, 7, 17], t: '{MOVE} to move. Steel is loud: every step rings outward as far as it can be heard.' },
      { r: [17, 9, 32, 18], t: 'Two control reels are on this deck. The exit wants both. Red arrows point the way.' },
      { r: [8, 13, 14, 17], t: 'Hold {CREEP} to creep. Silent, and low enough to vanish behind crates.' },
      { r: [9, 8, 16, 12], t: 'The door has a frequency. {TUNE} to find it on the dial, then {KEY} to key the mic.' },
      { r: [9, 1, 16, 7], t: 'Anything on the dial can be keyed. Doors open. Speakers squeal. Guards regret their headsets.' },
      { r: [18, 1, 21, 7], t: 'DILL is facing you. Tune the SPEAKER, key it, and let him go and be curious.' },
    ],
  },
  {
    id: 'coolant', name: 'COOLANT SPINE', sub: 'SUBLEVEL 2 // PIPEWORKS', par: 100, boxed: true, steam: true,
    theme: { floor: [.13, .19, .18], wall: [.16, .25, .24], crate: [.3, .25, .17], amb: [.035, .065, .065], fog: [.01, .03, .03] },
    map: [
      '####################################',
      '#......#..........#........#.......#',
      '#.P....#..====....#...~~...#..T....#',
      '#......a..........#...~~...#.......#',
      '#......a....==....#........d...oo..#',
      '#..oo..#....==....b........d...oo..#',
      '#..oo..#..........b...oo...#......R#',
      '####################..oo..##########',
      '#..........#...~~~.........#.......#',
      '#.====...R.#...~~~.........#..SS...#',
      '#.......T..#.........==....c..SS...#',
      '#..........e.........==....c.......#',
      '#....oo....e...............#...X...#',
      '#....oo....#....oo.....~~..#.......#',
      '#.Q........#....oo.....~~..#.......#',
      '#.+........#...............#.......#',
      '####################################',
    ],
    guards: [
      { n: 'KETTLE', p: [[14, 11, 1], [14, 14, 1], [25, 15, 1.4], [25, 9, 1]] },
      { n: 'OBERLIN', p: [[4, 8, 1.5], [8, 12, 1], [4, 15, 1.5]] },
      { n: 'FINCH', p: [[29, 6, 2, 270], [33, 2, 2, 180]] },
    ],
    cams: [[17.3, 1.3, 135, 34], [26.2, 1.3, 130, 30], [26.4, 8.4, 150, 36]],
    speakers: [[13, 15]],
    lamps: [[3.5, 3, 6, 'cold', .8], [12.5, 3, 7, 'green', .7], [22.5, 4, 6, 'amber', .7], [17, 11, 8, 'green', .7], [25, 14, 6, 'amber', .6], [5, 11, 7, 'cold', .5], [31, 12, 6, 'green', 1], [31, 3, 6, 'amber', .7]],
    tapes: ['t03', 't04'],
    hints: [
      { r: [1, 1, 6, 6], t: 'You have the box. {BOX} to wear it. Stay still and you are furniture.' },
      { r: [8, 1, 12, 6], t: 'Cameras have frequencies too. Key one and it watches a loop of nothing.' },
      { r: [19, 3, 26, 6], t: 'Each key raises TRACE. Fill the bar and they will all come and ask who is calling.' },
    ],
  },
  {
    id: 'quiet', name: 'QUIET HOURS', sub: 'SUBLEVEL 3 // BARRACKS', par: 120, boxed: true,
    theme: { floor: [.2, .17, .15], wall: [.27, .22, .19], crate: [.22, .24, .2], amb: [.06, .05, .055], fog: [.03, .02, .02] },
    map: [
      '####################################',
      '#.......#.....#.....#.....#........#',
      '#.P.....#.oo..#..T..#..oo.#..oo....#',
      '#.......#.oo..#.....#..oo.#..oo....#',
      '#..oo...#.....#.....#.....#.......+#',
      '#..oo...##.#####.#####.#####..######',
      '#..................................#',
      '#..................................#',
      '#....oo......~~.......oo......~~...#',
      '####..#########a###########..#######',
      '#.......#..............#...........#',
      '#..mm...#..mm..mm..mm..#..OO...o...#',
      '#.......#..............#..OO...o...#',
      '#..mm...b..mm..mm..mm..#...........#',
      '#.......b..............c....~~..T..#',
      '#..mm...#..............c....~~.....#',
      '#.......#######..#######...........#',
      '#.Q...R.#..............#..oo...oo..#',
      '#.......#......X.......d..oo...oo..#',
      '#.......#..............d..........R#',
      '####################################',
    ],
    doors: { a: { enc: 1 }, b: { enc: 1 }, c: { enc: 1 }, d: { enc: 1 } }, code: 158.4,
    station: { x: 17, z: 13, label: 'THE LATTICE' },
    guards: [
      { n: 'PELL', p: [[10, 7, 1.5], [33, 7, 1.5]] },
      { n: 'SORREL', p: [[25, 13, 1], [33, 13, 1], [33, 19, 1.5], [25, 16, 1]] },
      { n: 'BOYLE', p: [[6, 11, 1.4], [6, 18, 1.4], [2, 14, 1]] },
      { n: 'VANCE', p: [[16, 12, 0, 270]] },
    ],
    ears: [[30, 6]],
    speakers: [[10, 10], [22, 1]],
    lamps: [[4, 3, 6, 'amber', .7], [11, 2, 4, 'cold', .5], [17, 2.5, 4, 'amber', .8], [23, 2, 4, 'cold', .5], [12, 7, 7, 'amber', .5], [24, 7, 7, 'amber', .5], [16, 12.5, 8, 'cold', .8], [4, 14, 7, 'amber', .5], [29, 14, 8, 'cold', .5], [15.5, 18, 5, 'green', 1]],
    tapes: ['t05', 't06'],
    hints: [
      { r: [1, 6, 9, 8], t: 'Inner doors are off the dial. THE LATTICE reads their frequency aloud. Lock it, listen, then tune by hand: hold {FINE}.' },
      { r: [24, 6, 34, 8], t: 'THE EAR is blind. It walks to wherever you last keyed. Key, then be elsewhere.' },
    ],
  },
  {
    id: 'archive', name: 'THE ARCHIVE', sub: 'SUBLEVEL 4 // ELEVEN SECONDS', par: 110, boxed: true, echo: true,
    theme: { floor: [.1, .12, .17], wall: [.15, .17, .26], crate: [.2, .2, .26], amb: [.035, .04, .075], fog: [.012, .014, .035] },
    map: [
      '####################################',
      '#..................................#',
      '#.P..SSSSSS..SSSSSS..SSSSSS..SSSS..#',
      '#..................................#',
      '#..................................#',
      '#..SSSS..SSSSSS..SSSSSS..SSSSSS..Q.#',
      '#..................................#',
      '#..................................#',
      '#.S..SSSS..S#####aa#####S..SSSS..S.#',
      '#.S........S#..........#S........S.#',
      '#.S..mm.R..S#....mm....#S..R.mm..S.#',
      '#..........S#..........#S..........#',
      '#.S..mm....S#....X.....#S....mm..S.#',
      '#.S...T....S#..........#S.....T..S.#',
      '#.S..SSSS..S############S..SSSS..S.#',
      '#..................................#',
      '#..................................#',
      '#....SSSSSS..SSSSSS..SSSSSS..SSSS..#',
      '#..................................#',
      '#..................................#',
      '#..SSSS..SSSSSS..SSSSSS..SSSSSS....#',
      '#.................R............+...#',
      '####################################',
    ],
    doors: { a: { reels: 1 } },
    guards: [
      { n: 'ARDEN', p: [[12, 4, .8], [32, 4, .8], [32, 7, .8], [12, 7, .8]] },
      { n: 'LOWE', p: [[4, 15, 1], [31, 15, 1], [31, 18, 1], [4, 18, 1]] },
    ],
    cams: [[17.8, 7.6, 270, 60], [17.8, 15.3, 90, 60]],
    speakers: [[34, 1], [1, 19]],
    lamps: [[4, 3, 6, 'cold', .8], [18, 4, 8, 'blue', 1], [31, 4, 7, 'blue', 1], [7, 11, 6, 'cold', .7], [28, 11, 6, 'cold', .7], [18, 11, 6, 'green', 1.1], [6, 17, 7, 'blue', .9], [19, 19, 8, 'blue', 1], [31, 18, 7, 'cold', .6]],
    tapes: ['t07', 't08'],
    hints: [{ r: [1, 1, 4, 4], t: 'Recover three control reels. Do not stand still for long. Do not cross your own path carelessly.' }],
  },
  {
    id: 'zero', name: 'DEAD CENTRE', sub: 'CORE // DIRECTOR ZERO', par: 100, boxed: true, boss: true,
    theme: { floor: [.13, .12, .13], wall: [.22, .17, .18], crate: [.24, .2, .2], amb: [.05, .03, .035], fog: [.03, .01, .012] },
    map: [
      '##############################',
      '#............................#',
      '#............................#',
      '#..mm....................mm..#',
      '#............................#',
      '#......OO....SSSS....OO......#',
      '#......OO............OO......#',
      '#............................#',
      '#.....o................o.....#',
      '#.....o.....######.....o.....#',
      '#...T.......######.......T...#',
      '#...........######...........#',
      '#.....o.....######.....o.....#',
      '#.....o................o.....#',
      '#............................#',
      '#......OO............OO......#',
      '#......OO....SSSS....OO......#',
      '#............................#',
      '#..mm....................mm..#',
      '#.............P..............#',
      '#..+......................+..#',
      '##############################',
    ],
    terms: [[4, 4.4], [26, 4.4], [4, 17.6], [26, 17.6]],
    guards: [], lamps: [[4, 4, 7, 'red', .9], [26, 4, 7, 'red', .9], [4, 18, 7, 'red', .9], [26, 18, 7, 'red', .9], [8, 11, 6, 'amber', .5], [22, 11, 6, 'amber', .5], [15, 18, 7, 'amber', .5], [15, 3, 7, 'amber', .5]],
    tapes: ['t09', 't10'],
    hints: [{ r: [10, 17, 20, 20], t: 'Four carriers, one voice. Lock each until you hear him, reach that terminal, and key it at arm’s length.' }],
  },
  {
    id: 'exfil', name: 'EXFIL', sub: 'DECK NINE // ELEVEN SECONDS EARLIER', par: 25, rain: true, boxed: true, storm: true, limit: 40,
    theme: { floor: [.17, .19, .2], wall: [.24, .22, .24], crate: [.3, .22, .16], amb: [.075, .06, .075], fog: [.04, .02, .025] },
    from: 'deck', start: [31, 2], exit: [1, 15], open: true,
    guards: [
      { n: 'DILL', p: [[27, 5, 1], [22, 2, 1]] },
      { n: 'MOSS', p: [[11, 6, 1], [11, 4, 1]] },
      { n: 'KETTLE', p: [[10, 11, .8], [24, 15, .8]] },
      { n: 'PELL', p: [[9, 16, .8], [20, 13, .8]] },
      { n: 'LOWE', p: [[30, 16, .8], [22, 18, .8]] },
    ],
    speakers: [[19, 7], [31, 17]],
    lamps: [[13, 15, 8, 'amber', .8], [28, 13, 7, 'red', .7], [13.5, 9.6, 5, 'red', .8], [12, 4.5, 6, 'red', .7], [23, 2.5, 7, 'amber', .7], [2, 15, 6, 'green', 1.3]],
    tapes: [], hints: [],
  },
];

/* THE NUMBERS FLOOR — one generated floor per calendar day, the same for
   everybody. Rooms on a grid, a spanning tree so it always connects, extra
   openings so there is always a second way round. */
NG.dailyLevel = (key) => {
  const R = NG.rng(NG.hash('numbers-floor-' + key));
  const ri = (n) => Math.floor(R() * n), pick = (a) => a[ri(a.length)];
  const cols = 4, rows = 3, cw = 9, ch = 7, W = cols * cw + 1, H = rows * ch + 1;
  const g = Array.from({ length: H }, (_, z) => Array.from({ length: W }, (_, x) => (x % cw === 0 || z % ch === 0) ? '#' : '.'));
  const id = (c, r) => r * cols + c, parent = Array.from({ length: cols * rows }, (_, i) => i);
  const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
  const links = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (c < cols - 1) links.push([c, r, 1, 0]);
    if (r < rows - 1) links.push([c, r, 0, 1]);
  }
  for (let i = links.length - 1; i > 0; i--) { const j = ri(i + 1); [links[i], links[j]] = [links[j], links[i]]; }
  let doorN = 0;
  for (const [c, r, dc, dr] of links) {
    const a = find(id(c, r)), b = find(id(c + dc, r + dr)), tree = a !== b;
    if (!tree && R() > .45) continue;
    parent[a] = b;
    const ch2 = tree && doorN < 4 && R() < .3 ? 'abcd'[doorN++] : '.';
    if (dc) { const x = (c + 1) * cw, z = r * ch + 2 + ri(3); g[z][x] = g[z + 1][x] = ch2; }
    else { const z = (r + 1) * ch, x = c * cw + 2 + ri(5); g[z][x] = g[z][x + 1] = ch2; }
  }
  const stamps = [['oo', 'oo'], ['OO'], ['o', 'o', 'o'], ['SSS'], ['mm'], ['===='], ['~~', '~~'], ['O', 'O'], ['ooo']];
  const room = (c, r) => [c * cw + 1, r * ch + 1];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const [x0, z0] = room(c, r);
    for (let k = 0; k < 2; k++) {
      const s = pick(stamps), x = x0 + 2 + ri(4), z = z0 + 1 + ri(3);
      s.forEach((row, dz) => [...row].forEach((t, dx) => { if (x + dx < x0 + 7 && z + dz < z0 + 5 && g[z + dz][x + dx] === '.') g[z + dz][x + dx] = t; }));
    }
  }
  const corner = (c, r, ch3) => { const [x0, z0] = room(c, r); g[z0 + (R() < .5 ? 0 : 5)][x0 + (R() < .5 ? 0 : 7)] = ch3; };
  const sr = ri(rows), xr = ri(rows);
  { const [x0, z0] = room(0, sr); g[z0][x0] = 'P'; }
  { const [x0, z0] = room(cols - 1, xr); g[z0 + 5][x0 + 7] = 'X'; }
  const rest = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!(c === 0 && r === sr) && !(c === cols - 1 && r === xr)) rest.push([c, r]);
  for (let i = rest.length - 1; i > 0; i--) { const j = ri(i + 1); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  corner(...rest[0], 'R'); corner(...rest[1], 'R'); corner(...rest[2], '+'); corner(...rest[3], 'Q');
  const names = ['MOSS', 'DILL', 'KETTLE', 'OBERLIN', 'FINCH', 'PELL', 'SORREL', 'BOYLE', 'VANCE', 'ARDEN', 'LOWE'];
  const guards = [];
  for (let k = 0; k < 5; k++) {
    const [c, r] = rest[(k * 2 + 1) % rest.length], [x0, z0] = room(c, r), n = names.splice(ri(names.length), 1)[0];
    guards.push({ n, p: [[x0, z0, 1], [x0 + 7, z0, 1], [x0 + 7, z0 + 5, 1], [x0, z0 + 5, 1]] });
  }
  const cams = [4, 6].map((i) => { const [c, r] = rest[i], [x0, z0] = room(c, r); return [x0 + 7.4, z0 + .4, 135, 36]; });
  const cx = ri(cols), cz = ri(rows), hues = ['amber', 'cold', 'green', 'blue'];
  const lamps = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) lamps.push([c * cw + 4.5, r * ch + 3.5, 5.5, pick(hues), .45 + R() * .4]);
  const h = R(), tint = [.13 + .07 * h, .15 + .05 * R(), .15 + .07 * (1 - h)];
  return {
    id: 'daily', daily: key, name: 'NUMBERS FLOOR', sub: `SERIAL ${key}`, par: 100, boxed: true,
    theme: { floor: tint, wall: tint.map(v => v * 1.4), crate: [.3, .25, .17], amb: [.04, .05, .06], fog: [.012, .02, .03] },
    map: g.map(r => r.join('')), guards, cams, lamps, ears: R() < .6 ? [[cx * cw + 4, cz * ch + 6]] : [],
    speakers: [[1, H - 2], [W - 2, 1]], tapes: [], hints: [], exitNeeds: true,
  };
};
