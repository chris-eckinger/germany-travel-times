# Is one worker always the last?

The page gives every region of the map to one worker, so that each has about as many tiles nearby as the others. Is the time shared evenly too? Text and results: `ideas/genetics-search.md`, "As slow as the slowest".

1. Unpack `docs/` of the interface branch to `site/docs`. In `site/docs/trial/tileworker.js`, function `work`, send the start and end of the calculation to a `BroadcastChannel("spans")` as `{ me, region, tiles, from, to }`, before `engine.release_from(floor)` and before the answer `minutes`.
2. `node spans.mjs phone` and `node spans.mjs laptop` add six cities twice each (always in the page's own section of the map; the number after "zoom" only counts the runs) and write `spans-<kind>.jsonl`. Playwright is needed.
3. Put the regions' `index.json` beside it; `python3 shares.py` compares ways of sharing. It needs numpy.
