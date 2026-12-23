# Three small patches for the region map: the whole view sooner

For `web/` of commit 527a2ae1 (also b27e255), on top of `ideas/perception/patches/first-colours.patch` (commit af298024, branch ideas-perception). Apply in this order with `patch -p1`; each works without the later ones.

1. `1-spread-cells.patch`: the page has three tile workers, but gave out the map cells by the load of the whole map. In the Rhine-Main view one worker had six of eight cells and one had none. Now a cell goes to the worker with the fewest tiles nearby.
2. `2-search-ahead.patch`: on a computer the search program starts once the map stands, not at the click, and makes the shared table and the regions with additional timetables (Paris, Lyon) ready.
3. `3-rest-waits.patch`: the search does the regions the view needs and then waits. A move of the map asks for the regions it needs. On a computer the rest follows once the view is complete, on a phone only when something needs it.

Results, limits and open questions: `research/regions-and-shared-table.md`, last section.

Checks (need Playwright; everything outside the own computer is blocked): `serve.js <folder> <port>` serves a copy of the site; `time_view.js <port> <zoom> <output> [phone]` times one place; `phone.js` (environment: STAY, seconds) adds processor time and three moves of the map; `same_values.js <port> <output> desktop|phone <place> from|to all|deutschlandticket` keeps the values at 3,600 points in each of nine views, `same_values.py` compares two such files, named `eA_<name>.json` and `eP_<name>.json`.
