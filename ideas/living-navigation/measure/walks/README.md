# Trial: smaller files for the walks (section 16 of the note)

Run from the root of a checkout, with `D` a work folder that has `t/` (`coarse-*.bin`, `split-*.bin` and `stations.bin` of Germany from `country-data/germany`), `raw/` and `site/` (`web/` and `docs/vendor/` of the page).

1. `sizes.py`: where the bytes go; writes `all.npz`. `parts.py`: writes `codec.in`.
2. `gcc -O2 -ffp-contract=off -o codec codec.c -lm`, then `OUT=$D/raw ./codec $D/codec.in 1 3 4`: packs, unpacks and compares. The second number is the step in seconds (10: walks in steps of 10 s).
3. `clang --target=wasm32 -O3 -DWASM -nostdlib -ffreestanding -msimd128 -mbulk-memory -ffp-contract=off -Wl,--no-entry -Wl,--strip-all -o $D/site/web/walks.wasm codec.c`; `pack.py` writes the part files; `walkworker.js` and `new.js` go into `site/web/`, where `buildLevels` in `tiles.js` has to be exported.
4. `node bench.js compare`: every array against the page's own loading. `node bench.js 0 20 100`: seconds at these Mbit/s.
5. `always_on_format.c` (`codec.in`, step): the same walks in the format of the always-on page. `units.py`: that page's own region files (in `$D/reg/`) with coarser steps.
6. `rounded.c`: travel times with rounded walks (like `faults.c`, last argument the step).
7. `first_visit.js PHONE MBIT FOLDER`: what a first visit to the always-on page downloads, by kind (`FOLDER` holds `docs/`). Do not intercept requests in the test browser: that switches its cache off and files seem to load twice.
8. `names_loading.js FOLDER`: station names one by one or all at once. `names.py FILES`: smaller station files.
9. `first_colours.js FOLDER PHONE MBIT PLACE`: when the first colours stand and what has arrived by then, with the line slowed at the server.
