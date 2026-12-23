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
EXPORT(seed_places) void seed_places(const int32_t *offsets, const int32_t *stations, const int32_t *leave, const int32_t *arrival) { wide_seed_offsets = offsets; wide_seed_stations = stations; wide_seed_leave = leave; wide_seed_arrival = arrival; }
EXPORT(take_place) int32_t take_place(int32_t place, int32_t direction) { return wide_column(place, direction, 1); }

// One place with values known at some stations, as the regions design searches (its set_seeds and scan): the rival of scan_places with seed_places.
EXPORT(scan_seeded) int32_t scan_seeded(int32_t direction, int32_t access_count, const int32_t *access_stations, const int32_t *access_seconds, int32_t seed_count, const int32_t *stations, const int32_t *leave, const int32_t *arrival) {
    out_of_memory = 0; scan_direction = direction; hourly_minutes_ready = 0; if (!profile_memory_start) profile_memory_start = heap_top;
    discard_profiles();
    for (int32_t station = 0; station < station_count; station++) walk_to_place[station] = NEVER;
    for (int32_t word = 0; word < (station_count + 31) / 32; word++) walk_marks[word] = 0;
    for (int32_t day = 0; day < 3; day++) for (int32_t trip = 0; trip < day_copies[day].trip_count; trip++) day_copies[day].seats[trip] = NEVER;
    for (int32_t index = 0; index < access_count; index++) {
        const int32_t station = access_stations[index], seconds = access_seconds[index]; if (seconds < walk_to_place[station]) walk_to_place[station] = seconds;
        for (int32_t footpath = footpath_offsets[station]; footpath < footpath_offsets[station + 1]; footpath++) { const int32_t neighbour = footpath_targets[footpath], through = seconds + footpath_seconds[footpath]; if (through < walk_to_place[neighbour]) walk_to_place[neighbour] = through; }
    }
    for (int32_t station = 0; station < station_count; station++) if (walk_to_place[station] != NEVER) walk_marks[station >> 5] |= (uint32_t)1 << (station & 31);
    for (int32_t seed = 0; seed < seed_count; seed++) profile_insert(&station_states[stations[seed]], leave[seed], pack_arrival(arrival[seed], 0));
    if (direction == DIRECTION_TO_PLACE) scan_hops_to_place(); else scan_hops_from_place();
    return out_of_memory ? -1 : 0;
}
