# Tools for timing and comparing the region map in a browser

The three patches that lay here are now one commit in `web/`: neighbouring map cells to different tile workers, search worker started before the click on a computer, regions outside the view after those in it. Results and limits: `research/regions-and-shared-table.md`, last two sections.

All need Playwright and block everything outside the own computer. Do not block it by intercepting requests: that switches the browser's cache off.

- `serve.js <page folder> <port>` serves a page packed with `prototype/pack_trial.py`; put `vendor/` into the page folder. `serve_slow.js <page folder> <port> <Mbit per second>` does it over one slow line that all connections share.
- `time_view.js <port> <zoom> <output> [phone]` times one place. With NOREST=1 it does not wait until all regions are searched.
- `phone.js` adds processor time and three moves of the map (environment: STAY, seconds).
- `same_values.js <port> <output> desktop|phone <place> from|to all|deutschlandticket` keeps the values at 3,600 points in each of nine views.
- With PLACE=longitude,latitude and TO=1 `time_view.js` takes another place or direction. With METERED=1 it, `same_values.js` and `cases.js` pretend to be on mobile data.
- `cases.js <port> <output> places=3|places=14|zoomout|switches [phone]` does the same after several places, zooming out at once, or quick changes during the search.
- `same_values.py <names>` compares `M_<name>.json` with `N_<name>.json`.
- `move_at_once.js <port> [phone]`: the map moved, or a second place added, 0 to 1500 ms after a search begins. `kept_part.js <port> [phone] [to]`: a place searched only in part, over six visits.
