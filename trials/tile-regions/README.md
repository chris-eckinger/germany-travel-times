# Unpacking the tile regions faster

23 December 2026. For the region files of the tiles prototype (branch `claude/always-on-tiles`, `prototype/`). The files stay as they are; only their reader changes.

## Result

All 460 regions, 6,551,696 tiles, 39,124,622 walks, one thread, Node, milliseconds, lowest and highest of 3 rounds:

| Part | Before | Now |
|---|---|---|
| Undo the compression | 602 to 699 | the same |
| Middles of the tiles | 4,285 to 5,286 | 1,075 to 1,249 |
| Lists of walks | 1,858 to 2,076 | 780 to 876 |
| Together | 6,745 to 8,061 | 2,457 to 2,824 |

In Chromium with every tenth region (33 regions, 774,448 tiles), processor slowed four times, 4 rounds: 4.2 to 4.8 s before, 2.0 to 2.3 s now. Not slowed: 0.9 to 1.1 s before, 0.4 to 0.5 s now. (These sums mix the lowest of each part and the highest of each part.)

**Same values:** every walk, every station, every offset. Of the middles, 8 of 6,551,696 tiles differ, by one unit in the seventh decimal of a degree (1 cm), where the value lies on the edge of rounding.

**Not tested:** a real phone, Safari, Firefox, and the prototype page itself with this reader built in.

## How

- **Middles** (`middles.mjs`): H3 draws its hexagons on the 20 flat faces of an icosahedron. There the middle of a tile is the middle of the region plus one fixed step per digit of its number. Seven library calls per region give all steps, instead of one to three calls per tile. Where a region reaches over an edge, the neighbouring face is folded flat first. Around the twelve corners that is impossible; `planeOf` then returns null and the caller asks the library as before (5 regions).
- **Lists** (`unpack_walks.c`): the same loop in compiled code, 979 bytes. It refuses a damaged block instead of reading past it.

Build and compare:

    cd trials/tile-regions
    clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -msimd128 -mbulk-memory -Wl,--no-entry -Wl,--strip-all -Wl,--import-memory -Wl,-z,stack-size=8192 -o unpack_walks.wasm unpack_walks.c
    node --max-old-space-size=6000 compare.mjs <folder written by prototype/build_regions.mjs>

To use it in `tileworker.js`: `middleOf` per tile becomes one `middles(...)` per resolution (positions of resolution 8 with the last digit set to 0, of resolution 7 with the last two), and the loop over the entries becomes one call of `unpack_walks`, which can be compiled into `tiles.wasm`.

## Smaller files: little left to gain

Of 77.7 MB, the walking seconds are 53 MB and the choice of stations 16 MB. The coordinates are already left out. Tried on the walking seconds of all files (compressed, MB):

| Seconds stored as | MB |
|---|---|
| step from the walk before in the list (as now) | 52.3 |
| difference to the same station's walk from the tile before | 56.1 |
| difference to the straight line | 58.5 |
| difference to the tile before, corrected by the straight line | 56.6 |
| the same, also corrected by the walk before | 56.0 |

The walks follow real paths, and what is left is close to chance. Storing the stations of a tile as a set saves 0.7 of 1.8 MB there and costs 0.5 MB in the seconds: 2% in all (every eighth block), for a slower reader. Dropped. An earlier trial of this session gave 40% less, but against today's tile files of the public page, which still hold coordinates; the prototype has that gain already.
