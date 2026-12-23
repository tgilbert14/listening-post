#!/usr/bin/env node
// THE LISTENING POST — single-file concatenation build (MITHRIL playbook §2.13).
// node build.js         →  index.html (night one) + glass.html (Night Glass) + receiver.html (the shortwave set)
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

const jpg = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(SRC, f)).toString('base64');
const css = `:root { --vesper: url("${jpg('vesper.jpg')}"); --raven: url("${jpg('raven.jpg')}"); }\n` + parts.filter(f => f.endsWith('.css')).map(read).join('\n\n');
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
<meta property="og:url" content="${SITE}glass.html">
<meta property="og:image" content="${SITE}og-card.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A lone operative with a radio pack creeps past torchlight on an offshore platform.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}og-card.jpg">
<link rel="canonical" href="${SITE}glass.html">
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
<title>The Listening Post · a working shortwave set</title>
<meta name="description" content="A haunted shortwave receiver in a browser tab. Three bands, real Baudot, real Robot 36, and one unauthorised pigeon.">
<meta property="og:title" content="The Listening Post">
<meta property="og:description" content="A haunted shortwave receiver in a browser tab. The set Vesper sits at in NIGHT GLASS.">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}receiver.html">
<meta property="og:image" content="${SITE}og-card.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A lone operative with a radio pack creeps past torchlight on an offshore platform.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#050807">
<link rel="canonical" href="${SITE}receiver.html">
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
const leftover = (page.replace(/base64,[^")]+/g, '') + game(false).replace(cast, '')).match(/__[A-Z][A-Z0-9_]+__/g);
if (leftover) {
  console.error('BUILD FAILED — surviving placeholders:', [...new Set(leftover)].join(', '));
  process.exit(1);
}

fs.writeFileSync(path.join(__dirname, 'glass.html'), game(false));
fs.writeFileSync(path.join(__dirname, 'receiver.html'), page);
/* ---- 3. night one: index.html, the front door. night.html only forwards to it ---- */
const nread = (f) => fs.readFileSync(path.join(SRC, 'night', f), 'utf8');
const nimg = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(SRC, 'night', f)).toString('base64');
const night = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>The Listening Post: night one</title>
<meta name="description" content="One night alone at a coastal radio post. Tune in, take a bearing, and decide who gets the lifeboat.">
<link rel="canonical" href="${SITE}">
<meta name="theme-color" content="#080c12">
<style>
${nread('night.css')}
</style>
</head>
<body>
${nread('night.html')}
<script>
globalThis.LP = { ART: { key: '${nimg('key.jpg')}', tape: '${nimg('tape.jpg')}' }, SFX: ${JSON.stringify(Object.fromEntries(fs.readdirSync(path.join(SRC, 'night/sfx')).sort().map((f) => [f.replace('.mp3', ''), fs.readFileSync(path.join(SRC, 'night/sfx', f)).toString('base64')])))}, CLIPS: ${JSON.stringify(JSON.parse(nread('voices.json')))}, TAPE: '${fs.readFileSync(path.join(SRC, 'night/voices.mp3')).toString('base64')}' };
${['10-story', '20-shift', '30-sound', '40-room', '50-main'].map((f) => nread(f + '.js')).join('\n\n')}
</script>
</body>
</html>`;
fs.writeFileSync(path.join(__dirname, 'index.html'), night);
fs.writeFileSync(path.join(__dirname, 'night.html'), '<!doctype html><meta charset="utf-8"><title>The Listening Post: night one</title><meta http-equiv="refresh" content="0; url=./"><a href="./">Night one</a>\n');
const kb = (n) => (Buffer.byteLength(n, 'utf8') / 1024).toFixed(1) + ' KB';
console.log(`built: index.html ${kb(night)} (night one) · glass.html ${kb(game(false))} (game js ${kb(gameJs)}) · receiver.html ${kb(page)}`);
if (process.argv.includes('--dist')) {
  fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), game(true));
  console.log('built: dist/index.html — one file, no requests. Zip it and upload.');
}
