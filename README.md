# The Listening Post

**The call is for you.**
**A tactical codec operation hidden inside a haunted shortwave receiver.**

An interactive showcase by [Desert Data Labs](https://desertdatalabs.com), now rebuilt around
**Operation Night Glass**: a compact, branching command-deck mission inspired by the visual and
dramatic grammar of late-1990s and early-2000s stealth games. Answer priority calls, choose an
infiltration route, decide which handler to trust, spoof an identity, break visual contact, and
file an after-action report that may have been written before you arrived.

The default experience is no longer a tuning exercise. It is a three-panel tactical interface:
live surveillance feed, full codec console, and a dossier that records trace exposure and contradictory
evidence. Four original low-poly contacts occupy the memory slots — Vesper, Raven, Director Zero,
and a pigeon with implausible administrative clearance. Calls branch, ambient advice gets stranger,
the commander notices the page around the mission, and the cardboard box remains objectively
perfect camouflage.

The director's-cut pass turns that atmosphere into play. A four-scene, deliberately crunchy
surveillance atlas follows the operation from the rain-soaked relay through the coolant corridor,
camera airlock, and impossible archive. The player must cross a live sweeping camera in three
timed moves, or force an opening with a jammer, timing assist, or one-use **BOX CRAWL**. Trace now
changes the scan rhythm and presentation. A priority call rings while the player is still inside
the box; Director Zero later mirrors the operator portrait, quotes the viewport, remembers prior
runs, and opens a future-dated **SAVE / DO NOT SAVE / TURN OFF CONSOLE** interruption. TRANSMIT,
BURN, and PIGEON now end with different callers and visual states.

The sound language is generated at runtime with WebAudio: contact-specific looping codec rings,
handshake tones, text ticks, choice chirps, box thumps, alerts, save tones, and an adaptive mission
bed that tightens with trace exposure. It all runs through the remembered sound and volume path.
There are no sampled game sounds.

The original receiver survives as the optional **SIGINT LAB** and as post-mission free listening.
It is still rendered procedurally in canvas and WebAudio. One signal model drives both waterfall
and sound, so what you see is what you hear: CW beats against the BFO, sideband flips the pitch
sense, ionospheric conditions change with the day, and broadband lightning crosses the glass and
speaker together.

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

The receiver **installs**: it is a PWA with a service worker, so you can add it to a home screen
and it runs at 3 AM with the wire cut. A **volume** knob rides beside the chips, and its setting
is remembered.

**Live:** https://tgilbert14.github.io/listening-post/

## Mission controls

| Verb | Pointer | Keys |
|---|---|---|
| Answer a priority call | ANSWER panel | `Enter` |
| Choose a response or field action | response / action button | arrows, then `Enter` |
| Cross a surveillance window | HOLD / MOVE / JAM / BOX CRAWL | arrows, then `Enter` |
| Call Vesper / return from SIGINT | codec memory / RETURN button | `C` / `Esc` |
| Equip the cardboard box | CARDBOARD / TYPE A | `B` |
| Toggle generated sound | SOUND // ON/OFF | — |
| Enter optional receiver | SIGINT LAB | — |

## SIGINT lab controls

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

## Build & test

```
node build.js                 # src/ fragments -> index.html (+ fragment.html, headless)
node tests/verify-phase0.js   # 17 checks: fling regression, state honesty, a11y, storage poisoning
node tests/verify-phase1.js   # real ITA2 Baudot round-trip, 170 Hz shift, space weather
node tests/verify-phase2.js   # the cipher decode, THE PIPS/JAMMER/WARNING, ADIF, retune
node tests/verify-phase3.js   # Robot 36 frame law, the warp clock, the ?dev workshop
node tests/verify-regress.js  # the live paths static checks miss (SSTV scheduler, ticker, ghost gate)
node tests/verify-command.js  # codec mission branches, box, debrief, SIGINT lab, mobile reflow
```

Fragments concatenate in order: tokens → shell → command deck → body → boot → title → band →
audio → waterfall → SSTV → WEFAX → interact → log → comms → Easter eggs → mission → command
story → arrival. The build fails loudly if any `__PLACEHOLDER__` survives. CI
(`.github/workflows/verify.yml`) rebuilds, fails on any drift from the committed `index.html`,
and gates on all six suites. See [`tests/README.md`](tests/README.md).

**Developers:** append `?dev` to the URL for a workshop bar — a clock-warp slider (night-only and
rare-seeded traffic is otherwise unauditable by day) with live flags for the day's seeded events
(K-index, flare, sporadic-E, jammer, echo night, and the rest). Real listeners never see it.

## House rules it honors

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
