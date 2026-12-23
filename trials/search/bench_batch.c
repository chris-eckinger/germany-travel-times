// Several places in one search against the same places one after the other: times, and whether every station's profile is the same.
//   bench_batch INPUT_FOLDER KIND(0-3) ROUNDS TILE,TILE,...      (the first COLUMNS tiles are used)
#include "../../engine/engine.c"
#include "inputs.h"
#include "../../prototype/always-on/places.h"
static uint64_t profile_sum(void) { uint64_t sum = 0; for (int32_t station = 0; station < station_count; station++) sum = sum * 1099511628211ull + station_states[station].count + (station_states[station].count ? checksum(pairs_of(&station_states[station]), 8 * (size_t)station_states[station].count) : 0); return sum; }
int main(int count, char **arguments) {
    if (count < 5) return 1;
    load_inputs(arguments[1], atoi(arguments[2])); const int rounds = atoi(arguments[3]); int32_t places[64]; if (parse_places(arguments[4], places, 64) < COLUMNS) return 1;
    int32_t counts[COLUMNS], starts[COLUMNS + 1] = { 0 }, all_stations[65536], all_seconds[65536]; const int32_t *stations[COLUMNS], *seconds[COLUMNS];
    for (int at = 0; at < COLUMNS; at++) { const int32_t first = access_offsets[places[at]]; counts[at] = access_offsets[places[at] + 1] - first; stations[at] = access_stations + first; seconds[at] = access_seconds + first; memcpy(all_stations + starts[at], stations[at], 4 * (size_t)counts[at]); memcpy(all_seconds + starts[at], seconds[at], 4 * (size_t)counts[at]); starts[at + 1] = starts[at] + counts[at]; }
    for (int direction = 0; direction < 2; direction++) {
        double single = 99, together = 99, column_time = 99; uint64_t sums[COLUMNS]; long long pairs = 0, rows = 0; size_t row_bytes = 0; int same = 1;
        for (int round = 0; round < rounds; round++) {
            double started = now_seconds(), checking = 0;
            for (int at = 0; at < COLUMNS; at++) { scan(direction, counts[at], stations[at], seconds[at], 1); if (!round) { double begun = now_seconds(); sums[at] = profile_sum(); pairs += profile_pairs(); checking += now_seconds() - begun; } }
            double taken = now_seconds() - started - checking; if (taken < single) single = taken;
            started = now_seconds(); if (scan_places(direction, starts, all_stations, all_seconds)) return 1; taken = now_seconds() - started; if (taken < together) together = taken; row_bytes = heap_top - wide_start;
            started = now_seconds(); for (int at = 0; at < COLUMNS; at++) { take_place(at, direction); if (!round) same &= profile_sum() == sums[at]; } taken = now_seconds() - started; if (taken < column_time) column_time = taken;
        }
        for (int32_t station = 0; station < station_count; station++) rows += wide_states[station].count;
        printf("%-4s %d places: one by one %.2f s, together %.2f s (%.2f times as fast), taking the columns apart %.2f s; %.1fM pairs, %.1fM rows (%.0f MB); profiles %s\n", direction ? "from" : "to", COLUMNS, single, together, single / together, column_time, pairs / 1e6, rows / 1e6, row_bytes / 1048576.0, same && !out_of_memory ? "the same" : "DIFFERENT"); fflush(stdout);
    }
    return 0;
}
