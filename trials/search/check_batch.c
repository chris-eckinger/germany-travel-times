// Are the values of several places in one search the same as one by one? Compares every tile's 24 values, and says how the profiles differ.
//   check_batch INPUT_FOLDER KIND(0-3) TILE,TILE,...
#include "../../engine/engine.c"
#include "inputs.h"
#include "../../prototype/always-on/places.h"
int main(int count, char **arguments) {
    if (count < 4) return 1;
    load_inputs(arguments[1], atoi(arguments[2])); int32_t places[64]; if (parse_places(arguments[3], places, 64) < COLUMNS) return 1;
    int32_t counts[COLUMNS], starts[COLUMNS + 1] = { 0 }, all_stations[65536], all_seconds[65536]; const int32_t *stations[COLUMNS], *seconds[COLUMNS]; uint16_t *one = malloc(48 * (size_t)tile_count), *other = malloc(48 * (size_t)tile_count); long long wrong = 0;
    Pair *kept = malloc(sizeof(Pair) * 20000000); int32_t *kept_count = malloc(4 * (size_t)station_count);
    for (int at = 0; at < COLUMNS; at++) { const int32_t first = access_offsets[places[at]]; counts[at] = access_offsets[places[at] + 1] - first; stations[at] = access_stations + first; seconds[at] = access_seconds + first; memcpy(all_stations + starts[at], stations[at], 4 * (size_t)counts[at]); memcpy(all_seconds + starts[at], seconds[at], 4 * (size_t)counts[at]); starts[at + 1] = starts[at] + counts[at]; }
    for (int direction = 0; direction < 2; direction++) { if (scan_places(direction, starts, all_stations, all_seconds)) return 1;
        for (int at = 0; at < COLUMNS; at++) { walk_straight(places[at]);
            scan(direction, counts[at], stations[at], seconds[at], 1); evaluate_tiles(tile_count, access_offsets, access_stations, access_seconds, direct_walk, 0, one);
            size_t used = 0; for (int32_t station = 0; station < station_count; station++) { kept_count[station] = (int32_t)station_states[station].count; if (kept_count[station]) memcpy(kept + used, pairs_of(&station_states[station]), 8 * (size_t)kept_count[station]); used += (size_t)kept_count[station]; }
            take_place(at, direction); evaluate_tiles(tile_count, access_offsets, access_stations, access_seconds, direct_walk, 0, other);
            long long differing = 0; for (size_t value = 0; value < 24 * (size_t)tile_count; value++) differing += one[value] != other[value];
            take_place(at, direction); int32_t stations_differ = 0, shown = 0; used = 0;
            for (int32_t station = 0; station < station_count; station++) { const Pair *a = kept + used, *b = pairs_of(&station_states[station]); int32_t na = kept_count[station], nb = (int32_t)station_states[station].count; used += (size_t)na;
                if (na == nb && !memcmp(a, b, 8 * (size_t)na)) continue; stations_differ++;
                if (shown++ < 1 && at == 0) { int32_t p = 0; while (p < na && p < nb && a[p].leave == b[p].leave && a[p].arrive == b[p].arrive) p++; printf("   station %d: %d and %d pairs, from pair %d on:", station, na, nb, p); for (int32_t q = p; q < p + 3; q++) { if (q < na) printf(" one %d/%d-%d", a[q].leave, arrival_of(a[q].arrive), taken_off(a[q].arrive)); if (q < nb) printf(" both %d/%d-%d", b[q].leave, arrival_of(b[q].arrive), taken_off(b[q].arrive)); } printf("\n"); } }
            printf("%-4s place %d: %lld of %lld tile values differ; %d stations with other pairs\n", direction ? "from" : "to", places[at], differing, 24ll * tile_count, stations_differ); wrong += differing; }
    }
    return wrong != 0;
}
