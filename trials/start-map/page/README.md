# The start map in the page

`page.patch` applies to commit `d1a2c8c1` of `claude/equal-countries-ui` (`git apply`). Picture: `research/start-map/page.png`.

- `web/startmap.js` (new): reads the file, gives colours and minutes. `web/main.js`: when it shows, legend, card, box beside the mouse. `web/regionmap.js`: paints it while there is no place. Colours, borders: `startMap` in `web/settings.js`.
- `start-map.bin` (0.36 MB, today's numbers): one number per large tile, 5 minutes a step below 23 hours, 2 minutes above. **After the new walks:** sample.py, times_to_destinations.c, rank.py, make_file.py again, and this one file is exchanged; nothing in the page changes.
- Packing: `python3 -I prototype/add_start_map.py start-map.bin <region folder>`, after `split_shapes.mjs` and before `pack_trial.py`. It refuses a file made for other regions. Without this step the page starts with grey tiles, as before.
- It replaces the example with Berlin: `startsWithExample: false` in `web/settings.js` keeps the example out, and the map opens on all countries. If the start map stays, the example's own parts can go (`wantsExample` to `endExample` in `main.js`, `bringExample` in `regionmap.js`, `examplePlace`, `prototype/make_example.mjs`, `checks/site/example_check.js`, which fails with the switch off).

`equal-hours.patch` applies to 8a8fb0ea of `claude/redesign-trial`: `checks/site/words_check.js` works out the longest trip with the hours from 6:00 to 20:59, all alike, and two passages of `web/README.md` say how the hours count now.
