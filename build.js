#!/usr/bin/env node
// THE LISTENING POST: joins src/night/ into index.html, one self-contained page. night.html only forwards to it.
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'src');
const SITE = 'https://tgilbert14.github.io/listening-post/';
const DESC = 'One night alone at a coastal radio post. Tune in, find out where each voice is really coming from, and decide who gets the only lifeboat.';

const nread = (f) => fs.readFileSync(path.join(SRC, 'night', f), 'utf8');
const nimg = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(SRC, 'night', f)).toString('base64');
const night = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>The Listening Post: night one</title>
<meta name="description" content="${DESC}">
<meta property="og:title" content="The Listening Post: night one">
<meta property="og:description" content="${DESC}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}">
<meta property="og:image" content="${SITE}og-card.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A lit radio hut on a dark, rainy shore. Five figures with lanterns stand in line at a phone box in the shallows.">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${SITE}">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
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
const kb = (x) => (Buffer.byteLength(x, 'utf8') / 1024).toFixed(1) + ' KB';
console.log(`built: index.html ${kb(night)}`);
