# The faster walks step (rank lookup): left out

`trials/rank-lookup/walks.patch` (branch claude/ideas-genetics-search) changes only `engine/walks.c`. The new page does not use that file: its tile program is `prototype/tiles.c`
with `engine/engine.c`. Compiled with and without the patch, `tiles.wasm` is the same byte for byte (and the same as the packed one), so the page can gain nothing from it.
Only the previous version of the page calls `evaluate_walks` (`web/worker.js`). There it was not tried here: that page is only the way back.
