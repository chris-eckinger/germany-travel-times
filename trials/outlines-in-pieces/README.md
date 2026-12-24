# The outlines of the tiles in pieces

`shapes.bin` says where the tiles lie: 1.9 MB, one packed stream per region, always loaded whole. A map of one city uses few of them.

- `outlines_in_pieces.patch`, for `web/`, `prototype/` and one check (made on 9ecfc044, fits bf719b06, also beside `pasted_places.patch` and `town_names.patch`). `prototype/split_shapes.mjs` cuts the file into 24, one per large area. With the whole map in view the page takes the one file as before.
- `first_look.mjs`: how soon the map stands for someone who comes back with one place, over a slow line.

What came out: `ideas/genetics-search.md`, "Only the part that is needed".
