# Going on with a broken download instead of starting again

- `data.js.patch`: the change to `docs/page/data.js` of the branch `common-rebuild` (23 December 2026). `docs/data.js` was not tried.
- `ride.mjs`: one first visit on a ride with tunnels, as one JSON line. Runs in Node, whose requests never go on by themselves.
- `browser.mjs <folder with data.js and settings.js>`: hard cases in Chromium: the file changed meanwhile, the server ignores the request for the rest, or sends the wrong part. Take `?v=...` out of the import of `data.js` first.
- `look.py`: the table of `ideas/genetics-search.md`, "One slow answer in a hundred". Each line of `ride.mjs` needs `"v"` (old or new) and `"case"` added.
