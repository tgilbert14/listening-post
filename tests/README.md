# tests

```
npm i playwright            # once; set CHROME_PATH if the bundled browser isn't installed

node verify-night.js        # plain node: bots with different habits, plus the story's own logic
node verify-night-page.js   # Chromium: the real controls, on a desk and two phone shapes
```

`capture-og.js` reshoots the share card. CI runs both suites on every push and pull request, and
fails if the committed pages have drifted from a fresh `node build.js`.
