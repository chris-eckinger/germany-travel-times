// Prototype: the engine with one more way to search, for several places at once (batch.h), as WebAssembly.
//   clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -msimd128 -mbulk-memory -Wl,--no-entry -Wl,--strip-all -DCOLUMNS=4 -o engine_batch.wasm trials/search/engine_batch.c
#include "../../engine/engine.c"
#include "batch.h"
EXPORT(columns) int32_t columns(void) { return COLUMNS; }
// Place number p has the list stations/seconds[offsets[p] .. offsets[p+1]). Then take_place(p) makes it the place evaluate_tiles answers for.
EXPORT(scan_places) int32_t scan_places(int32_t direction, const int32_t *offsets, const int32_t *stations, const int32_t *seconds) {
    int32_t counts[COLUMNS]; const int32_t *station_lists[COLUMNS], *second_lists[COLUMNS];
    for (int32_t place = 0; place < COLUMNS; place++) { counts[place] = offsets[place + 1] - offsets[place]; station_lists[place] = stations + offsets[place]; second_lists[place] = seconds + offsets[place]; }
    return wide_scan(direction, counts, station_lists, second_lists);
}
EXPORT(take_place) int32_t take_place(int32_t place, int32_t direction) { return wide_column(place, direction, 1); }
