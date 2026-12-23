# The packed tile files

**Set aside on 23 December 2026, not in use.** The page that joins the timetables region by region is to replace today's page soon, so today's tiles are not packed any more. The code on this branch works and was tested in Chromium. Not tested: the call inside `package_countries.py` and `package_site.py` (their libraries and source data are not on this machine), Firefox, Safari, a phone.

The tiles of a country as the page downloads them: ids, middles, residents, and for each tile the stations in walking distance with the seconds. Written by `prep/pack_tiles.mjs`, read by `web/packed_tiles.js` with `engine/unpack_tiles.c`.

## Which files

A country has two groups with the same number of parts. A part ends where a region ends (an H3 cell of resolution 3).

- **coarse**: all large tiles (H3 resolution 8). Devices short of memory load only these.
- **split**: what the small tiles (resolution 9) add. A large tile with enough residents is split into its seven children. The part with the same number of the group coarse is needed to read them.

`manifest.json` (Germany) and `countries.json` say `"form": "packed"` at a group in this form. For each part they give `tiles`, `access_entries`, `unpacked_bytes`, the file, and for split `added_entries` (the entries stored in it). Groups without `form` are containers as before; the page reads both, so countries can change one after the other.

## Inside a file

One deflate stream (zlib header). All numbers are little-endian. A **plane** holds one byte of every number: first the lowest byte of all, then the next one of all.

**coarse**
1. five 32-bit numbers: tiles, entries, new stations, regions, middles written out
2. per region its number (base cell and three digits of the H3 id, 16 bits) and how many tiles, 32 bits each
3. per middle written out: tile, latitude, longitude, 32 bits each, in 1e-7 degrees
4. per tile the step to its position in the region (three digits, 15 bits), 2 planes; it starts at 0 in each region
5. per tile residents (3 planes), 1 if it is split (1), entries (2)
6. the lists

**split**, for the six outer children of each split tile, in tree order
1. five 32-bit numbers: children, entries, new stations, residents of middle children, middles written out
2. the middles written out, numbered among all seven children of the part's split tiles
3. per child residents, 3 planes
4. residents of the middle children, 3 planes, or nothing where the seven add up to the large tile
5. per child entries, 2 planes
6. the lists

The middle child is not stored: it has the point and the list of its large tile.

**The lists**, entry by entry, sorted by walking time
1. the station, 1 byte: its place among the 250 stations used last (the latest is 0), or 255 for a new one
2. per new station the step from the new one before, 3 planes, sign in the lowest bit
3. walking seconds as a step from the entry before in the same list, 2 planes

In split, the list of the large tile counts as used just before those of its children.

## The middle of a tile

It is computed from the id (`web/tile_middles.js`): H3 draws its hexagons evenly on the 20 faces of an icosahedron, so on that plane every digit adds a fixed step. Middles that lie so close to the edge of rounding that browsers could disagree are written out.

## What the packer makes sure of

It reads every file back with the page's own reader and compares every number with the files that came in: the large tiles alone and the mixed ones. It stops at the first difference, at walks that are not sorted, and at numbers that do not fit.

    python3 prep/pack_tiles.py <site folder> [country ...]

packs a finished site in place and removes the files it replaces. `package_site.py` and `package_countries.py` do the same by themselves.

## Measured on 23 December 2026

All 18 sets of tiles (17 countries, South Tyrol and Trentino): 175.7 MB before, 76.5 MB packed; the large tiles alone 79.8 and 36.5 MB.

Seconds until Germany's tiles are ready, Chromium, processor slowed four times, lowest to highest of 4 runs (large tiles 3, 10 Mbit/s 2):

| | Before | Packed |
|---|---|---|
| 10 Mbit/s | 40.7 to 40.9 | 19.3 to 19.8 |
| 50 Mbit/s | 11.2 to 12.3 | 5.6 to 6.3 |
| 200 Mbit/s | 6.4 to 6.7 | 4.5 to 5.1 |
| files already on the device | 3.2 to 4.8 | 3.0 to 4.9 |
| large tiles only, 50 Mbit/s | 3.1 to 3.3 | 2.3 to 2.7 |
| large tiles only, already on the device | 0.9 to 1.0 | 1.1 to 1.3 |

So the large tiles alone take about 0.2 s longer on a repeat visit. Every array of the page is the same bit for bit in Chromium, for each country with small tiles and without (`checks/site/packed_tiles_check.js`). Not tested: Firefox, Safari, a real phone.
