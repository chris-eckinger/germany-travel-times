# Prototype: all countries always on

The aim: every country is on for everybody, and the page is as quick and light as Germany alone is today. Nothing here is on the public page.

## The idea

Today nearly everything grows with the area that is switched on: every tile of every country is downloaded, held three times, and worked out for every place. Here the work is limited by the screen:

1. The search over the timetable stays as it is. Its complete result for one place (the profile of every station: when to leave, when one arrives) is kept, packed.
2. Only the tiles in view are loaded and worked out from that result, and only as finely as the screen shows them. Zooming and moving the map needs no new search and no timetable in memory.
3. No file and no line of code knows a border. Germany is not treated apart, with one exception that is still to be decided (below).

The values are not approximated: the tile rule is the engine's own code (`tiles.c` includes `engine/engine.c`).

## Regions

A region is an H3 cell of resolution 3, about 12,400 square kilometres. With the 14 countries there are 458 regions with tiles or stations; those with tiles have about 17,000 tiles in the middle, at most about 100,000.

The tiles of a region stand in the order of their H3 ids (digits 4 to 9) and fall into three classes:

| Class | Which tiles | Used from |
|---|---|---|
| a | the first tile in every cell of resolution 7 | always; alone it is the picture for small zooms |
| b | the first tile in every other cell of resolution 8 | middle zooms, with a |
| c | the rest | when tiles of resolution 9 are about two screen points wide, with a and b |

A cell drawn for a small zoom has exactly the value of one real tile in it (the middle one, where it exists), not a mean.

**Stations** are numbered through all of Europe, sorted by region, so the stations of a region are one unbroken range. A station that several countries have has one number. What today's page works out at every start ("canonical" stations, what links add to the tiles near a border) is done once, when the files are built.

## Files

All in the container layout of the other data files, each stream compressed.

- `index.json`: per region its cell, number of tiles, first station and number of stations, its files, and `needs`: the regions whose stations its tiles use.
- `shapes.bin`: per region which tiles there are: a byte per tile (bit 0: resolution 9, bit 1: German) and the steps from one tile to the next (3 byte planes). Coordinates are not stored: they are exactly the middle of the H3 cell. The page loads it in pieces: `split_shapes.mjs` cuts it into one file per H3 cell of resolution 1 (`shapes-*.bin`), named in `index.json` as `shape` of each region.
- `a-*.bin`: class a, a stream per region, a file per H3 cell of resolution 1. `b-*.bin` and `c-*.bin`: one file per region.
- A stream holds: three numbers (tiles, entries, newly named stations; as byte planes), residents (3 planes), entries per tile (1), stations (1: the position in a list in which the station used last stands first; 255: a new one, whose number follows as a step in 3 planes), walking seconds (3 planes, as steps within the tile's list).

Size with 14 countries, 6,365,859 tiles and 38,501,461 entries: shapes 0.9 MB, a 6.6 MB, b 29.8 MB, c 39.2 MB.

## Additional sets (Paris and Lyon)

They have a licence of their own, so nothing of them stands in the general files: `build_regions.mjs` leaves them out, and the general files are the same with and without a set on the site. `build_set_regions.mjs` makes files of their own for the same folder:

    node --max-old-space-size=9000 prototype/build_regions.mjs <site folder> <region folder>
    node --max-old-space-size=9000 prototype/build_set_regions.mjs <site folder> <region folder> <region folder> paris-lyon

In the browser (`web/regionsets.js`) the set's stops come behind all others in the index, as regions with stations and no tiles; so profiles, packing, kept searches and long lists work for them as for any region. The tiles are drawn without waiting for the set; only work for a place waits.
With 19 countries: 19,381 stops in 10 cells, walks from 147,664 tiles in 11 regions, 2.1 MB; the walks are loaded only where Paris or Lyon is in view.

Checked with 19 countries (`checks/site/region_map_sets_check.js`), every tile in views of Paris and Lyon, 24 hours, both directions, against today's search: places Paris, Lyon and Frankfurt on all four kinds of day (Saturday at phone size), no value different; 13 places "from" on a weekday (a long list: means of four single hours), none different; a missing file of the set: the same as without the set.
If a file of the set fails while the page works, the page starts once more without the set (`checks/site/set_failure_check.js`).
Not tested: a real phone, Firefox and Safari.

## The kept search

Per place and region: for every station the number of pairs, then per pair the step in the leaving time and in the arrival, in numbers of seven bits a byte, and the change time taken off where it differs from the pair before; then compressed. Berlin, all countries, a weekday: 6.6 million pairs, 52 MB as they lie in the engine, 10.4 MB packed; a village in the Prignitz: 5.6 MB.

## The search

The search runs over timetables cut into search regions (branch `claude/always-on-timetables`, `web/regionsearch.js`). These have nothing to do with the regions of the tiles: `stations-map.bin` gives today's number of each station here, `partOfStation` of the search gives its search region, and from both the page puts together the profiles of a tile region. A tile region waits only for the search regions in which stations of its `needs` lie; those in view are asked for first. The surroundings of the place, which the search hands over early and which can still improve, are not shown, so no value changes on the screen. After the last search the engines are ended.

Checked on 23 December 2026 with the 14 countries, weekday, all connections, one place, with the fast reader below: 6,365,859 tiles x 24 hours the same as on today's page, for Berlin "from" and Malmö "to".

The values shown (average over the counted hours) were wrong in the first published trial: it counted all 24 hours alike and showed "no connection" as soon as one hour had none; up to 121 minutes off from Berlin. Now it uses the page's own `combine.js`, and all 6,365,859 values from Berlin are right, compared with averages worked out separately from the page's minutes.

Measured on this computer (4 cores, local server, Berlin), from opening the page: first colours after 4.7 to 5.6 s at laptop size and 3.0 to 3.7 s at phone size, first view complete after 5.1 to 6.0 s and 4.0 to 4.9 s (three runs each). Later views after jumps across Europe: mostly 0.1 to 2.7 s.

Memory of the page's process, in megabytes:

| | until the first view | highest in a tour | tour |
|---|---|---|---|
| Chromium, phone size | 829 to 910 | 1,084 | 40 s |
| Chromium, phone size | | 1,448 | 108 s, about 70 jumps |
| Chromium, laptop size | 972 to 1,074 | 1,406 | 40 s |
| WebKit for Linux, phone size | 1,361 | 1,471 | 60 s |

The street map alone takes 340 to 490 of it. **Memory still climbs slowly** on a long tour; the cause is not found. An earlier version, whose workers never forgot a region, reached 1,569 in about the same time. Part of what is left is short-lived: the canvas painting makes new large arrays for every picture. Not tested: a real phone, several places, other kinds of day.

## Files of the prototype

`build_regions.mjs` writes the region files from the site's data. `assemble.py` puts the page together, with the search from a checkout of the timetables branch; both must come from the same data (`docs/` of commit bfde2e3), and the page refuses to mix them. `page.js` is the page, `tileworker.js` works out tiles. `middles.js` and `unpack_walks.c` are the fast reader of the region files from branch `claude/storage-format` (trials/tile-regions, with its measurements): middles of the tiles without a library call each, and the lists of walks unpacked in compiled code.

## From new timetables to the page

One command does everything between a site with new timetables and the packed page, in about two minutes with 9 GB of memory:

    prototype/pack_all.sh <site folder> <new folder for the region files> <new folder for the packed page>

- **First, on a copy of the freshly packaged site:** `trials/useless-walks/thin_site.sh <site folder> <empty work folder>` takes out the walks from tiles to stops that can never win (3 min 18 s with 22 countries). It changes only tile files and their entries in `manifest.json` and `countries.json`; `regions.json`, its files and those of the sets stay as they are. `pack_all.sh` stops if this step is missing.
- **Site folder:** `docs/` of the state with the new timetables. It must hold `regions.json`, and `regions-set-<key>.json` for every additional set.
- **Steps:** tiles of all regions (`build_regions.mjs`), walks to the stops of each set (`build_set_regions.mjs`), names of the stops by region and, in files of their own, the cities to put before them (`names_by_region.mjs`, with `web/cities.json`; only for new cities `city_outlines.py` with `cities_by_hand.json`), the tiles at the centre of every town for the list of towns (`town_tiles.mjs`, from `web/alltowns.json`; run it again whenever that file changes; it also writes the people within 1 km into that file, by the same count as the filter, `people_around.mjs`), then `pack_trial.py`, which also writes `trains.json` for the order of the station search.
- **Afterwards:** the packed page goes to `docs/trial` of a commit, and `update_page.sh` takes it from there.

**What visitors load after an update.** The tile files are named by their content and lie in `tiles/`, which all versions share: a file that has not changed is not loaded again. The lists that name them lie in a folder of their own for every version, `regions-<mark>-<mark of the sets>/`, so a page that was open during the update goes on with its own list. Files that no list names any more leave the browser once a visit, five seconds after the first complete picture.

**Paris and Lyon** can no longer vanish silently: `pack_all.sh` ends with `checks/sets_are_in.mjs`, which asks the page's own code whether it would use every additional set, and stops if not.

**Publishing new timetables:** `update_page.sh` with `WITH_LEGAL_NOTICE=1`, because the credits change with the timetables; it stops if the MVV is not named. Licences kept on the site (`licences-*.txt`) come with the packed page, and the credits lead to them there.

**Size of the site.** Until the next update the files of the version before stay, for pages that are open. Changed tiles therefore count twice; look at the size before publishing.

## To be decided

- **Walks across water.** Decided: one rule everywhere, Germany included, together with the next German timetable, because the ready-made lists are calculated again only once. Until then the prototype keeps the exception (bit 1 of the shapes). Open: countries that have no tiles yet count as water, for example the Austrian and Swiss shore of Lake Constance.
- **The ready-made lists** (272 MB, tiles of Germany only) need a form that holds for all countries, for example the kept searches of their places, or sums per region.
- **Results kept between visits:** allowed by the owner (DECISIONS.md), not built. The packed searches take the place of the packed results. They are smaller and lose nothing.
