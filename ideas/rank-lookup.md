# Rank lookup: the step to the tiles, up to a third faster

From web search. 23 December 2026. Nothing here is on the page; the change is a patch of about ten lines, `trials/rank-lookup/walks.patch`.

**In short.** After a search the engine works out all tiles, block by block (`engine/walks.c`). With one lookup table this step gives **the same values** in less time:

| Whole step, engine alone, ms (middle of 5, WebAssembly in Node) | From the place | Times as fast | To the place | Times as fast |
|---|---|---|---|---|
| Germany, Berlin | 688 -> 537 | **1.28** | 745 -> 656 | 1.14 |
| Germany, Trier | 532 -> 436 | 1.22 | 589 -> 543 | 1.08 |
| Germany, 4 random places (3 runs) | 433-483 -> 363-399 | 1.18 to 1.21 | 401-491 -> 393-459 | 1.02 to 1.07 |
| Netherlands, Utrecht | 194 -> 144 | **1.35** | 256 -> 215 | 1.19 |
| Netherlands, 6 random places | | 1.18 | | 1.06 |
| Sweden, Stockholm | 329 -> 273 | 1.20 | 371 -> 328 | 1.13 |
| Sweden, 4 random places | 182-211 -> 168-192 | 1.08 to 1.13 | 187-243 -> 188-235 | 1.00 to 1.03 |
| Spain, Madrid | 204 -> 187 | 1.09 | 258 -> 269 | 0.96 |
| Spain, 4 random places | | 1.05 | | 1.00 |
| Luxembourg, 12 random places | | 1.27 | | 1.14 |
| Germany, every 7th tile, Berlin | 335 -> 232 | 1.45 | 325 -> 280 | 1.16 |
| Germany, every 49th tile, Berlin | 145 -> 142 | 1.02 | 170 -> 170 | 1.00 |

It helps most where much runs, and from the place more than to it. In Spain there is hardly any gain.

## How it works

A block lays the connections of all its stops on one common axis of seconds. Each stop is a staircase and has to be written out as a row along that axis. Until now every number asked "is it this step's turn yet?" and had to wait for the answer before it; about 8 processor cycles each. That was a third of the whole step for Berlin (from), more than comparing the walks.

Search engines answer "at which place does this value stand?" with a prepared rank instead of walking there. So: when the axis is read, each second on it notes its place in a table. A staircase then knows where each step ends, and the run up to there is filled four numbers at a time. The table is never cleared, because only seconds of the present axis are looked up.

Cost: 346 KB of memory per engine.

## Checked

- 1.4 billion hourly values on real data (the searches of the table, five countries, both directions, weekday): 0 different.
- `checks/walks_small_cases.c`, the engine's own check with extreme made-up cases: 1,500 cases, 25 million values equal; 250 cases with the compiler's checks for memory errors and undefined behaviour.
- The comparison's "before" is compiled from the unchanged source and is the same file as the shipped `engine/engine.wasm`, byte for byte.

**Not tested:** the page itself, a phone, Safari and Firefox, several countries at once, D-Ticket lists. The gain is in the tile step only; the search before it stays as it is.

## What failed

| Idea | Result |
|---|---|
| **Distances from a common base in 16 bits, eight at a time** ("frame of reference"; [a paper of 2026](https://arxiv.org/abs/2602.02883), read in part, doubles its numbers per instruction this way) | Same values, but 0.36 to 0.92 times as fast. A block's axis has only about 40 places for a random German place and 65 for Berlin, 24 of them the ends of the hours. Too short for wide arithmetic, and making every hour a multiple of eight stretched it to 192 |
| Pass over four axis places at once when the last of them adds nothing (to the place) | 4 to 5% slower |
| Hours to minutes four at a time (from the place) | 3 to 6% faster on top; small, not in the patch |

**Where the time of the step goes** (Berlin from / to, found by leaving parts out, so rough): rows 32 / 23%, reading the staircases 20 / 18%, comparing the walks 18 / 26%, fetching 9 / 7%, the rest is sums and minutes. Before the count everybody, this note included, had expected the comparing to be the largest part.

Also read: [Block-Max Pruning](https://arxiv.org/abs/2405.01117) (2024, full text). Its bounds per block are the subject of idea 3 in `genetics-search.md` and of `research/walks-and-tiles.md`; nothing new to try from it.
