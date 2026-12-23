# Smaller tile files for today's page

23 December 2026. The 1,619,098 tiles of Germany (large and small mixed), as `loadMixedTiles` in `web/tiles.js` makes them from 48.9 MB of files. Here the same tiles come from **22.3 MB**, already merged.

## Result

Chromium, processor slowed four times, empty cache, seconds from the first request until the tiles are ready, lowest to highest of 3 runs (10 Mbit/s: 2 runs):

| Connection | Now | Packed |
|---|---|---|
| 10 Mbit/s | 40.6 to 40.6 | 19.1 to 19.4 |
| 50 Mbit/s | 10.9 to 11.1 | 5.9 to 6.2 |
| 200 Mbit/s | 5.4 to 6.3 | 4.4 to 5.0 |
| not limited (same machine) | 5.4 to 6.3 | 3.5 to 4.4 |

Not slowed and not limited, one earlier version of the reader: 1.10 to 1.16 s now, 0.89 to 1.12 packed. On a fast computer with the files already there the gain is small.

**The same tiles, bit for bit:** all ten arrays (ids, middles, residents, lists, stations, seconds, small or large, order of the ids), compared in Chromium.

**Not tested:** a real phone, Safari, Firefox; the page itself with this reader. Only the tiles were loaded, nothing else beside them. The limits are Chromium's own simulation; it may not slow the browser's unpacking, which runs in threads of its own.

## Where today's time goes

Files from the same machine, slowed four times: reading and unpacking 2.3 to 2.9 s, taking out the large tiles that have small ones 0.1 s, merging both sizes 0.6 to 0.7 s. The H3 library is not asked per tile. A merge that copies whole runs of tiles was no faster. So on a normal connection most of the wait is the download.

## The files

Each part is one deflate stream. It starts with five 32-bit numbers: tiles, entries, newly named stations, regions, middles written out. Then:

1. per region (H3 cell of resolution 3, tiles in tree order): its number (base cell and three digits, 16 bits) and how many tiles, 32 bits each
2. the middles written out: tile, latitude, longitude, 32 bits each
3. per tile the step to its position in the region (18 bits: six digits of the H3 id), 3 byte planes
4. per tile residents (3 planes), 1 for a small tile, number of entries
5. per entry the station: its place in the list of the 250 stations used last, or 255 for a new one
6. per new station the step from the new one before (sign in the lowest bit), 3 planes
7. per entry the walking seconds, as a step from the entry before in the tile's list (they rise), 2 planes

A byte plane holds first the lowest byte of all numbers, then the next one of all. The middle of a tile is computed from its id (`middles.js`, explained in `../tile-regions/README.md`). 688 tiles lie so close to the edge of rounding that browsers could disagree by 1 cm; theirs are written out.

## Files here

`pack.mjs` writes the parts from a site's present files (15 s), `packed_tiles.js` with `middles.js` and `unpack_tiles.c` reads them, `compare.html` compares and times both inside a copy of the page.

    clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -mbulk-memory -Wl,--no-entry -Wl,--strip-all -Wl,--import-memory -Wl,-z,stack-size=8192 -o unpack_tiles.wasm unpack_tiles.c
    node --max-old-space-size=7000 pack.mjs <site folder> <folder of tiles.js> <target folder>

## Still to do before a page can use it

- `mixedCount` and `levels` are left to the caller.
- The set of large tiles alone (devices short of memory) still needs its own files, or a second part of these.
- The other countries: their large and small tiles stand in separate groups today, and small ones arrive later. Same form, but the files must be cut accordingly.
- The new files (22 MB) would come into the repository; the old ones could go once nothing reads them.
