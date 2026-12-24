# The Listening Post

![A lit radio hut on a dark, rainy shore](og-card.jpg)

**Play:** https://tgilbert14.github.io/listening-post/

Night one is a single ten-minute shift alone at the radio. Tune in, turn the loop to see where a
voice is really coming from, check it against the list of boats, ask Command when unsure, and
decide who gets the only lifeboat.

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

## Build and test

`node build.js` joins `src/night/` into `index.html`, one page that needs nothing else.

```
node tests/verify-night.js       # bots with different habits, plus the story's own logic
node tests/verify-night-page.js  # the real controls, on a desk and two phone shapes (needs playwright)
```

CI rebuilds, fails if the committed pages drift from source, and runs both. `tests/capture-og.js`
reshoots the share card.

Two earlier versions, the stealth game Night Glass and the original shortwave receiver, were removed.
They are in git history: Night Glass at `9cf35a1`, the receiver at `9a1bded`.
