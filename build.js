#!/usr/bin/env node
// THE LISTENING POST — single-file concatenation build (MITHRIL playbook §2.13).
// node build.js         →  index.html (the game) + receiver.html (the shortwave set)
// node build.js --dist  →  also dist/, a folder ready to zip for itch.io and similar
// Fails loudly if any __PLACEHOLDER__ survives.
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'src');
/* THE manifest: the one load-bearing fragment list. */
const parts = [
  '01-tokens.css',
  '02-shell.css',
  '03-body.html',
  '10-boot.js',
  '15-title.js',
  '20-band.js',
  '30-audio.js',
  '40-waterfall.js',
  '50-sstv.js',
  '55-wefax.js',
  '60-interact.js',
  '70-log.js',
  '75-comms.js',
  '76-easter.js',
  '77-mission.js',
  '80-arrival.js',
];

const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

const css = parts.filter(f => f.endsWith('.css')).map(read).join('\n\n');
const body = parts.filter(f => f.endsWith('.html')).map(read).join('\n\n');
const js = parts.filter(f => f.endsWith('.js')).map(read).join('\n\n');

/* ---- 1. the game: index.html, one self-contained file ---- */
const GAME = ['10-core', '20-levels', '30-sim', '40-gl', '45-scene', '50-audio', '55-story', '60-ui', '70-main'];
const gread = (f) => fs.readFileSync(path.join(SRC, 'game', f), 'utf8');
const cast = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(SRC, 'game', 'cast.jpg')).toString('base64');
const SITE = 'https://tgilbert14.github.io/listening-post/';
const DESC = 'A stealth game where the radio is your only weapon. Tune in guards, cameras and doors, key the mic, and get off the relay before it finishes writing about you.';
const gameJs = GAME.map((f) => gread(f + '.js')).join('\n\n');
const game = (single) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>NIGHT GLASS</title>
<meta name="description" content="${DESC}">
<meta name="theme-color" content="#04090b">
${single ? '' : `<meta property="og:title" content="NIGHT GLASS">
<meta property="og:description" content="${DESC}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}">
<meta property="og:image" content="${SITE}og-card.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A lone operative with a radio pack creeps past torchlight on a rain-soaked offshore platform.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}og-card.jpg">
<link rel="canonical" href="${SITE}">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
`}<style>
${gread('game.css')}
</style>
</head>
<body>
${gread('game.html')}
<script>
globalThis.NG = { CAST: '${cast}'${single ? ', single: true' : ''} };
${gameJs}
</script>
</body>
</html>`;

/* ---- 2. the receiver: receiver.html, the original shortwave set ---- */
const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Listening Post · a Desert Data Labs experience</title>
<meta name="description" content="NIGHT GLASS: a playable tactical codec operation. Answer encrypted calls, choose an infiltration route, evade the trace, and do not trust the pigeon.">
<meta property="og:title" content="NIGHT GLASS · The Listening Post">
<meta property="og:description" content="The call is for you. Answer encrypted contacts, choose your route, question command, and do not trust the pigeon.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://tgilbert14.github.io/listening-post/">
<meta property="og:image" content="https://tgilbert14.github.io/listening-post/og-card.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="NIGHT GLASS tactical codec command deck with low-poly operatives, a live surveillance camera crossing, and mission data.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://tgilbert14.github.io/listening-post/og-card.jpg">
<meta name="twitter:image:alt" content="NIGHT GLASS tactical codec command deck with low-poly operatives, a live surveillance camera crossing, and mission data.">
<meta name="theme-color" content="#050807">
<link rel="canonical" href="https://tgilbert14.github.io/listening-post/">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect x='6' y='22' width='52' height='30' rx='4' fill='none' stroke='%236fdd8b' stroke-width='4'/%3E%3Cpath d='M14 36 h6 M26 36 h10 M42 36 h8' stroke='%236fdd8b' stroke-width='4' stroke-linecap='round'/%3E%3Cpath d='M32 22 L48 8' stroke='%23d9a441' stroke-width='4' stroke-linecap='round'/%3E%3C/svg%3E">
<style>
${css}
</style>
</head>
<body>
${body}
<script>
${js}
</script>
</body>
</html>`;

// Placeholder failsafe (§2.13)
const leftover = (page + game(false).replace(cast, '')).match(/__[A-Z][A-Z0-9_]+__/g);
if (leftover) {
  console.error('BUILD FAILED — surviving placeholders:', [...new Set(leftover)].join(', '));
  process.exit(1);
}

fs.writeFileSync(path.join(__dirname, 'index.html'), game(false));
fs.writeFileSync(path.join(__dirname, 'receiver.html'), page);
const kb = (n) => (Buffer.byteLength(n, 'utf8') / 1024).toFixed(1) + ' KB';
console.log(`built: index.html ${kb(game(false))} (game js ${kb(gameJs)}) · receiver.html ${kb(page)}`);
if (process.argv.includes('--dist')) {
  fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), game(true));
  console.log('built: dist/index.html — one file, no requests. Zip it and upload.');
}
