// The tile half of the engine alone: door to door from profiles that a search has left, without a timetable.
// The rule is the engine's own code (engine.c), not a copy.
//     clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -mbulk-memory -Wl,--no-entry -Wl,--strip-all -o tiles.wasm tiles.c
#include "../engine/engine.c"
#include "unpack_walks.c"

// The profiles of the stations 0 to stations - 1: counts of pairs, and the pairs of all of them behind each other, each list
// beginning at an even number of pairs (blocks are counted in steps of 16 bytes). states: room of 32 bytes per station.
EXPORT(use_profiles) void use_profiles(int32_t direction, int32_t most_seconds_taken_off, int32_t stations, const uint32_t *counts, const Pair *pairs, StationState *states) {
    scan_direction = direction; most_taken_off = most_seconds_taken_off; station_states = states;
    size_t at = (size_t)pairs;
    for (int32_t station = 0; station < stations; station++) {
        states[station].count = counts[station]; states[station].block = (uint32_t)((at - block_base) >> 4);
        at += sizeof(Pair) * (size_t)((counts[station] + 1) & ~1u);
    }
}

// How long the traveller waits for the departure to set out for, before leaving the door: for one tile and each hour of the day the mean over
// every starting second, in seconds. The same rule as evaluate_tiles (every_second_means in engine.c); a journey that is quicker on
// foot, or takes 24 hours, waits for nothing. Asked for one tile at a time (the card), so it looks through whole lists.
static void next_ride(int32_t station, int32_t walk, int32_t second, int32_t *arrival, int32_t *through) {
    const StationState *state = &station_states[station]; const Pair *pairs = pairs_of(state); const int32_t count = (int32_t)state->count;
    *arrival = NEVER; *through = EXHAUSTED;
    if (scan_direction == DIRECTION_TO_PLACE) {
        for (int32_t at = count - 1; at >= 0; at--) { const int32_t latest = pairs[at].leave - walk + taken_off(pairs[at].arrive); if (latest >= second) { *arrival = arrival_of(pairs[at].arrive); *through = latest; return; } }
    } else for (int32_t at = 0; at < count; at++) if (-arrival_of(pairs[at].arrive) >= second) { *arrival = true_arrival(pairs, at, count) + walk; *through = -arrival_of(pairs[at].arrive); return; }
}
EXPORT(waits_of_tile) void waits_of_tile(int32_t entries, const int32_t *stations, const int32_t *walks, int32_t direct_walk_seconds, int32_t *seconds_out) {
    const int32_t limit = direct_walk_seconds < CEILING_SECONDS ? direct_walk_seconds : CEILING_SECONDS;
    for (int32_t hour = 0, second = 0; hour < 24; hour++) {
        const int32_t hour_end = (hour + 1) * 3600; long long sum = 0;
        while (second < hour_end) {
            int32_t arrival = NEVER, through = EXHAUSTED;
            for (int32_t entry = 0; entry < entries; entry++) { int32_t own, latest; next_ride(stations[entry], walks[entry], second, &own, &latest); if (own < arrival || (own == arrival && latest > through)) { arrival = own; through = latest; } }
            const int32_t last = arrival < NEVER && through < hour_end ? through : hour_end - 1, from = arrival - limit > second ? arrival - limit : second;
            if (arrival < NEVER && from <= last) { const long long count = last - from + 1; sum += count * through - (from + (long long)last) * count / 2; }
            second = last + 1;
        }
        seconds_out[hour] = (int32_t)(sum / 3600);
    }
}
#include "arrivals.c"
