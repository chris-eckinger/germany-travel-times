# The start map in the page

`page.patch` applies to commit `7d237fdb` of `claude/equal-countries-ui` (`git apply`). Picture: `research/start-map/page.png`.

- `web/startmap.js` (new): reads the file, gives colours and minutes. `web/main.js`: when it shows, legend, card, box beside the mouse. `web/regionmap.js`: paints it while there is no place. Colours, borders: `startMap` in `web/settings.js`.
- `start-map.bin` (0.36 MB, today's numbers): one number per large tile, 5 minutes a step below 23 hours, 2 minutes above. **After the new walks:** sample.py, times_to_destinations.c, rank.py, make_file.py again, and this one file is exchanged; nothing in the page changes.
- Packing: `python3 -I prototype/add_start_map.py start-map.bin <region folder>`, after `split_shapes.mjs` and before `pack_trial.py`. It refuses a file made for other regions. Without this step the page starts with grey tiles, as before.
- It needs nothing of the Berlin example (`wantsExample` and what belongs to it): the map opens on all countries.
