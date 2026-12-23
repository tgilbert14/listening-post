# NIGHT GLASS

**A stealth game where the radio is your only weapon.**

![The operative keys a guard's headset in the coolant spine](og-card.jpg)

**Play:** https://tgilbert14.github.io/listening-post/glass.html (any browser with WebGL2, desktop or phone)

The front page of the site, https://tgilbert14.github.io/listening-post/, is now **night one** (see below).

You are alone on an offshore listening platform in the rain. You have no gun. You have a radio
pack, and everything on the platform is listening to something. Find what it listens to, tune to
it, and key the mic.

| Tune to | Key the mic and |
|---|---|
| a guard | his headset screams and he is out of it for a few seconds. Less each time |
| a camera | it loops |
| a radio door | it opens, if a numbers station has told you its frequency |
| a loudspeaker | everyone walks over to see who is there |
| an Ear | the thing that hunts by sound goes deaf |

Every transmission costs one of three cells and raises the **trace**. Fill the trace and they
sweep the sector for you. Transmitting is the strongest thing you can do and the loudest.

There is also a cardboard box. Thunder covers your footsteps. In one sector, something repeats
everything you did eleven seconds ago. There is a pigeon, and you can report to it.

- **Six sectors**, a boss you fight by out-talking him, and three endings
- **The Numbers Floor**: a new generated floor every day, the same one for everybody, with a
  result you can paste to a friend
- **Ten tapes**, letter grades, a final rank, three difficulties
- Keyboard, mouse, touch and gamepad. Reduced motion is respected
- One HTML file of about 235 KB. No engine, no libraries, no audio files, no network calls

## Controls

| | Keyboard and mouse | Touch | Gamepad |
|---|---|---|---|
| Move / creep | `WASD`, hold `Shift` to creep | left stick, halfway to creep | left stick, `RT` |
| Tune | `Q` / `E`, mouse wheel, or click a thing | arrows, or drag the dial | `LB` / `RB` |
| Key the mic | `Space` | KEY | `A` |
| Hush a guard from behind | `F` | HUSH | `X` |
| Cardboard box | `B` | BOX | `Y` |
| Pause / mute | `Esc` / `M` | II | `Start` |

## Releasing it

```
node build.js --dist
```

`dist/index.html` is the whole game in one file that requests nothing. Zip it and upload it to
itch.io as an HTML project ("This file will be played in the browser", 1280 x 720, fullscreen and
mobile friendly on). `og-card.jpg` works as the cover. The Pages site is also an installable PWA.

## How it is built

`src/game/` concatenates in number order:

| File | What it is |
|---|---|
| `10-core` `20-levels` `30-sim` | rules and maps. No DOM, so node can play them |
| `40-gl` `45-scene` | the WebGL2 renderer and the models |
| `50-audio` | every sound and all the music, synthesised |
| `55-story` `60-ui` `70-main` | calls, menus, input, saving |

The renderer casts torchlight by walking the same height grid the guards look along. If a torch
is lighting you, its owner can see you. If you are in shadow, he cannot.

`tools/make-assets.js` bakes the portraits and icons.

## Tests

```
node tests/verify-sim.js      # map audits, rules, and a bot that plays every sector and 30 daily floors
node build.js --dist && node tests/verify-game.js   # the game in a real browser
node tests/verify-phase0.js   # receiver: state honesty, a11y, storage poisoning (also phase1-3)
node tests/verify-regress.js  # receiver: the live paths static checks miss
```

CI rebuilds, fails if the committed pages drift from source, and runs all of them. See
[`tests/README.md`](tests/README.md).

---

# Night one (prototype)

`index.html` is night one, the front door of the site: one ten-minute shift alone at the radio. Tune in, turn the loop to see
where a voice is really coming from, check it against the list of boats, ask Command when unsure,
and decide who gets the only lifeboat. Source is in `src/night/`.

The game is the radio. The last operator, Marlow, left a tape, and the night opens on it. The day
man, William, explains the job and avoids explaining anything else. Everybody on the air is spoken
except you: you have no voice, only a manner, and the night answers to it. Callers are people. Leave
one and come back and they noticed; keep one waiting and they say something new, never the same
line twice. Static, tuning, music and sea are made in the browser. Small choices come back later in
the night, the morning paper reports what you did, and 24 secrets are kept in the browser.

To change what anybody says, edit `src/night/10-story.js`, then record the new lines:
`node tools/night-lines.js > lines.json`, then `tools/make-voices.py` (setup is at the top of that
file). A line that is already on the tape keeps its recording; new ones are spoken by
[Kokoro-82M](https://github.com/hexgrad/kokoro) (Apache 2.0). `tests/verify-night.js` fails if any
line has no recording. Most of the cast was performed by ElevenLabs preset voices, and the cover,
the tape and six sound effects (`src/night/sfx/`) were generated, all through
Higgsfield. They are not recordings or pictures of anyone in particular, and neither the build nor
the page needs any of those services.

---

# The Listening Post

`receiver.html` is the original: a working shortwave set, and the one Vesper sits at. It has its
own small mission, and afterwards you can simply listen. One signal model drives both the
waterfall and the sound, so what you see is what you hear.

The band is **inhabited**. Under the named stations runs an underbrush of dozens of minor
signals — weak CW ragchews, drifting carriers, splatter — seeded fresh each day, never named,
never logged. They exist so the named stations are discoveries in a crowd, not exhibits in an
empty hall. The traffic runs on the wall clock whether anyone is listening or not:

- **Beacons** keying real morse, all night, forever
- **THE LATTICE** — a buzzer that reads five groups of five in tone-digits; the groups change
  daily, and they are not random — they are an enciphered message, solvable if you keep notes
- **THE FORECAST** — real 45.45-baud ITA2 Baudot RTTY carrying the weather for places without
  weather stations. Point a decoder at the speaker and it prints; the on-screen sub-line decodes
  the same bitstream you hear
- **AURORA** — someone, somewhere, is playing records through 2,000 miles of ionosphere
- **POSTCARD** — an SSTV station transmitting **real Robot 36**: a VIS header, then 240 scan
  lines of sync, luma, and chroma, every six minutes. Point a phone running an SSTV decoder at
  the speaker and see what develops. Tune it badly and the picture pays for it. Sit with one to
  the end and the finished card is **pinned into your log** as a keepsake
- **WEFAX** — HF radiofax at 120 lines/minute: a procedurally-drawn synoptic weather chart —
  coastline, isobars, pressure centres, fronts — whose systems track the day's real space
  weather (a storm draws a deeper low). Sit with one to the end and the finished chart pins to
  your log beside the postcards
- **HOMECOMING** — eleven tones, only transmitted after dark, your local dark
- **THE CROSSING** — some nights, a bell far away over 6660. About one night in four, seeded by
  the date. Hearing it at all is the event
- **THE PIPS** — a time station: five short, one long, on the minute, every minute, forever
- and if you hold a quiet frequency long enough, something notices. It drifts toward your dial,
  falls to zero-beat, and asks who was there. Once.

Some listeners keep further notes: a weak signal that never fades while everything around it
breathes; a room faintly audible behind the buzzer; a station that once keyed its sister's name;
morse hands that wobble like hands — and one that doesn't. Some days the numbers arrive two
kilohertz high, shouldering past a wall of rasp that wasn't there yesterday. Some nights, the
same night for every listener on Earth, a stranger crosses the sky and is gone by morning. And
a few keep notes they don't show anyone: a band that repeats what it just heard, seconds late
and a shade low; a mayday that stops sounding like one if you stay; breathing where only
machines should be. None of this is announced, none of it is explained, and all of it ends.
Watch the needle.

**Zoom** the window from 48 kHz down to 12 kHz and the keying resolves in the raster — dits and
dahs become individually legible. The **dial has mass**: fling it and the weighted flywheel coasts,
shedding speed against friction. Switching bands throws a **relay** you can hear.

Hold a named signal and it gets pencilled into the **station log** the way an operator keeps one —
UTC timestamp, band, and a signal report in RST computed from what the set is actually hearing
(the book survives the night). Click a pencilled line to **retune straight back to it**. The log
exports as **ADIF** — the real amateur-radio interchange format, openable in any ham logger — or
as a **QSL card** image. Log enough of the band and, once, every station keys the same sign-off
in unison — the net acknowledging a new listener.

A **volume** knob rides beside the chips, and its setting
is remembered.

### Receiver controls

| Verb | Pointer | Keys |
|---|---|---|
| Tune | drag the glass or the dial strip; wheel for fine work; fling the dial to coast | arrows (±0.1 / ±1), PgUp/PgDn (±5), Home/End |
| Jump across the band | tap the ribbon at the top of the glass | — |
| Zoom the window | 48/24/12 kHz chip | `Z` |
| Sideband (flips the CW pitch sense) | USB/LSB chip | `S` |
| Change band | GROUND / SKY / HIGH chips | `1` `2` `3` |
| Station log (retune / export from it) | LOG chip | `L` |
| Sound on/off · volume | SOUND chip · volume slider | — |
| Operator's card | CARD chip | `Esc` closes |

The keyboard map works from anywhere on the page, not just the dial. Every chip is a real button
with `aria-pressed` / `aria-expanded`; the dial is a real slider that speaks its frequency and any
locked signal; a polite live region announces tuning, locks, and log entries.

**Developers:** append `?dev` to the receiver URL for a clock-warp slider with live flags for the
day's seeded events. Night-only traffic is otherwise unauditable by day.

### House rules the receiver honours

- THE JOURNEY IS VISUAL (and audible). The room holds one headline and a handful of chips;
  the only prose the fiction allows itself is what the stations transmit.
- One model, two renderings: every station's keying function drives both the spectrum paint
  and the audio voice. Nothing is faked separately.
- All traffic is anchored to the wall clock: the numbers change daily, the SSTV cycle is
  shared by every listener, the night station keeps YOUR local night (nine to six) — and the ionosphere is real: the low band carries after dark, the high band by day.
- No JS = a complete brochure. Reduced motion = the scroll becomes a still spectrum graph,
  redrawn gently. Forced colors keep chip state on borders.
- Every interaction is keyboard-reachable; the dial is a real slider with value text; a polite
  live region announces tuning, locks, and log entries.
- The sound chip never claims ON until the AudioContext is truly running; an explicit opt-out
  is remembered; hidden tabs are silent — and the ghost refuses to stalk them, or to spend its
  one appearance on a page nobody has touched.
- DPR capped at 2, one rAF ticker (one throwing task can never brick it), one 512-column raster
  scrolled with a single self-blit.

## The record

This build was critically evaluated by an adversarial review panel, then rebuilt against every
finding across five phases and re-graded by the same panel. The write-ups live in
[`docs/`](docs): the original [`EVALUATION.md`](docs/EVALUATION.md), the
[`PROPOSAL.md`](docs/PROPOSAL.md) that planned the work, and the
[`EVALUATION-AFTER.md`](docs/EVALUATION-AFTER.md) that grades the result and is honest about what
is still deferred.

Forged by the MITHRIL guild (Desert Data Labs' web-experience crew), July 2026.
