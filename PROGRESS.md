# Progress

**Step:** 2 of 4 finished: the places view is live at https://chris-eckinger.github.io/germany-travel-times/ since 20 Dec 2026 (GitHub Pages, this branch, folder `docs/`). Step 1 finished and reviewed 20 Dec 2026.

**Done**
- Starter unpacked, committed, pushed. Regression check passes here (`cd starter && node checks/engine_regression.mjs`).
- Reachable from this machine: timetable feed (new version of 19 Dec), census, OpenStreetMap via the GWDG mirror, map background, the old Frankfurt repository (private; a local copy next to this one).
- Not reachable from this machine: Geofabrik directly, Photon address search (the visitor's browser reaches Photon itself; only the automated search check is affected).

- Timetable data built and verified for all four kinds of day (`prep/README.md` has commands and layouts; dates and their weak spots are in `DECISIONS.md`). 246,940 stations; site files total 22 MB.

- Walking tables on real paths built and checked for the 948 Frankfurt tiles and for all of Germany (537,215 tiles); commands and layouts in `walking/README.md`, files in `data/walking/`.

- New engine built and checked on the starter data: both directions, three day tables, access lists, exact door-to-door and shortcut for tiles, native and WebAssembly byte-identical (`checks/README.md`).

- Engine runs on the real data, all four kinds of day; symmetry and independent checks pass on real data; Frankfurt comparison done and accounted for (see `DECISIONS.md`). Friday needs 429–445 MB, Sunday 453 MB, weekday 365 MB. Native: 2.3–2.8 s per calculation.

- Site built (`web/`, `python3 -I package_site.py`, `node checks/site/site_check.js`: 60 of 60 pass locally). 35.8 MB in 30 files. Photon search tested only against a mock; "my location" untested; phone memory is the main open risk (page process 1.1–1.4 GB in headless Chromium).

- Site reviewed (see `DECISIONS.md`).

- Access lists chosen per kind of day (Saturday holes fixed); site checks 66 of 66.

- Live since 20 Dec: D-Ticket switch, fixed colours in four ranges, rank switch removed; site checks 86 of 86. A monthly workflow keeps each timetable download as a release.
- Live since 20 Dec (later): five colours in steps, lighter = shorter, green first; single tiles at every zoom, painted also while the map is dragged. Site checks not re-run since 86 of 86 and need updating (they still expect coarser hexagons when zoomed out).
- **Ready-made results for the prestored lists, and background preparation of a saved list's other views (20 Dec 2026).** `node prestore_lists.mjs` (27 min, 2 processes) writes all 16 views of the six prestored lists into `data/prestored/` (96 files, 242.4 MB, 1.7–3.8 MB each) and `package_site.py` puts them into the site; it must be run again whenever the timetable, `engine/engine.c`, the walking tables or `web/lists.json` change (packaging stops otherwise). Details in `web/README.md`, accuracy in `checks/README.md`.
- **The lean engine with the mean over every second is merged and packaged, not published (20 Dec 2026).** `engine/engine.wasm` rebuilt and identical to the engine branch's; the ready-made results were built again with it (242.4 MB); the quick check and the full page check pass on `site/`. `docs/` still holds the engine with 12 moments per hour: publishing waits for the owner. A browser that kept results from the live page drops them when it meets the new one (the engine file's name is part of the data version) and calculates again. For three places (from, Mon–Thu, default dayparts) 1.0% (Berlin Alexanderplatz), 1.2% (Frankfurt Hbf) and 1.6% (Schierke, a village) of the tiles change their colour step, the largest change of a shown value is 5.7 minutes. The Frankfurt comparison in `checks/README.md` was recorded with 12 moments and not run again.
- **Loss against size measured (21 Dec 2026), nothing changed:** table and recommendation (stay at 1%) in `DECISIONS.md`; the owner has not decided.
- **Several calculations side by side, and less work thrown away (21 Dec 2026).** Up to three engines at once on a laptop (one on phones), a worker of its own for the result store, sums of long lists kept when the view changes. An own list of 8 places from nothing took 22.7 s before and 10.5 s now, 20 places 44.7 s and 22.2 s, in headless Chromium on the build machine; the page then holds up to 2.35 GB instead of 1.2 GB while it calculates. Values unchanged. Details in `web/README.md` ("Several calculations side by side") and `DECISIONS.md`.
- **View first and central place first (21 Dec 2026).** Zoomed in, a calculation sends the tiles in view ahead and the page paints them before the rest of the map: one place added at zoom 11 shows in the view after 1.3 to 1.4 s, the whole map after 3.1 to 3.6 s (headless Chromium). At the start view nothing changes. A list starts with the place nearest its weighted middle. All tile values as before. `DECISIONS.md` has the figures and the undo for both.
- **On trial (22 Dec 2026): finer tiles.** With `…/#trials=1&tiles=fine` every tile is split into seven (3.76 million tiles, laptops only); `&tiles=mixed` splits only the tiles with at least 20 residents (1.62 million tiles). All fine is not offered on phones; mixed is, with a warning about memory (not yet tried on a real phone). Own data files, fetched only then; own results; no ready-made lists and no background preparation in these sets. `DECISIONS.md` has what it costs and how to end it.
- **On trial (21 Dec 2026), only with `trials` in the address (`…/#trials=1`, or `#list=esn-germany&trials=1`):** tile strength 68 / 75 / 80% and five kinds of lines between tiles. Not decided; the page's own look is unchanged. `DECISIONS.md` says how to end a trial.
- **Look (21 Dec 2026).** Tiles 80% solid at every slider position; a page icon (three hexagons); title "Germany Travel Times" with the list name first when a ready-made list is shown; description and link-preview tags with a picture.
- **Direct links to the ready-made lists (21 Dec 2026).** `…/#list=esn-germany` (also `esn-south-west`, `esn-west`, `esn-north`, `esn-south-east`, `esn-east`) opens that list from its ready-made file, on a first visit too; direction, kind of day, ticket setting and a standard daypart travel along when they are not the standard. "Copy link" next to the list choice; the address bar shows the link while the list is unchanged. Own lists cannot be linked (they exist in one browser only).
- **Coarse first, the sharpening preview (21 Dec 2026).** With the whole country in view, a place added paints the whole map from one tile in seven about 0.2 s after its search and sharpens when the rest is in: first picture after 1.2 to 1.7 s instead of 1.6 to 2.5 s, complete 0.2 to 0.5 s later than without (headless Chromium, which paints slowly). A list of 8 shows its first picture after 3.5 s instead of 5.1 s, total unchanged. Zoomed in, the view is exact first and the rest of the map gets the preview. All finished values as before. Switch: `coarseFirstResolution: 0`. Not built: a preview of a whole list from kept search outputs; `DECISIONS.md` says why and what it would take.
- **Kept results with a small loss (21 Dec 2026).** Single-place results are kept in the compact layout (1.5 min / 1%): 2.2 to 2.7 MB each instead of 10 to 13 MB; every list of two places or more also keeps its sums, and a reload shows the picture from that one file (12 places: 3.3 to 3.5 s instead of 4.4 to 4.8 s after the page is ready). Packing is slow (5 s a result), so it waits for the calculations and everything is kept 11 to 31 s after a list is complete. `DECISIONS.md` has the figures, the prices and the undo.

**Next**
- To publish again: `python3 -I package_site.py`, `node checks/site/site_check.js quick` (about two minutes; the full check takes about 12 minutes), copy `site/` to `docs/` (keep `docs/.nojekyll`), commit, push; then check the public address, not only the local copy (the first publish missed `docs/data` because of an ignore rule).
- Untested on the live site: the Photon address search (unreachable from the build machine), "my location", a real phone.
- Only the owner can do: fill in the legal notice and privacy pages before passing the address on; try phone and laptop.
- Ranking (steps 3 and 4): nice-to-have, after the site is live.

**Where things are:** decisions in `DECISIONS.md`; data in `data/` (not committed; rebuilt by the scripts in `prep/` and `walking/`).
