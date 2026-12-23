// Counts where the work of a calculation lies, without timing anything.
//   count INPUT_FOLDER KIND(0-3) TILE,TILE,...
#include "../../engine/engine.c"
#include "inputs.h"
static int by_value(const void *a, const void *b) { int32_t x = *(const int32_t *)a, y = *(const int32_t *)b; return (x > y) - (x < y); }
int main(int count, char **arguments) {
    if (count < 4) return 1;
    load_inputs(arguments[1], atoi(arguments[2])); int32_t places[64]; int place_count = parse_places(arguments[3], places, 64);
    // tiles: entries, runs of tiles with the same set of stations, groups of 8 neighbours and the union of their stations
    long long entries = access_offsets[tile_count], unions = 0, groups = 0; int32_t *seen = calloc((size_t)station_count, 4); int histogram[41] = { 0 };
    for (int32_t tile = 0; tile < tile_count; tile += 8) { groups++; int here = 0; for (int32_t entry = access_offsets[tile]; entry < access_offsets[tile + 8 < tile_count ? tile + 8 : tile_count]; entry++) if (seen[access_stations[entry]] != groups) { seen[access_stations[entry]] = (int32_t)groups; here++; } unions += here; histogram[here > 40 ? 40 : here]++; }
    printf("tiles %d, entries %lld (%.2f a tile), groups of 8: %.2f different stations a group\n", tile_count, entries, (double)entries / tile_count, (double)unions / groups);
    for (int day = 0; day < 3; day++) { const DayCopy *copy = &day_copies[day]; printf("day %d: %d hops read;", day, copy->end - copy->first); for (int hour = day == 2 ? 24 : 0; hour <= 48; hour += 2) { const int32_t at = first_hop_before(copy->table, hour * 3600 - copy->shift); int32_t before = copy->end - (at < copy->first ? copy->first : at); if (before > 0) printf(" <%d:%.2fM", hour, before / 1e6); } printf("\n"); }
    int32_t *values = malloc(4 * (size_t)station_count);
    for (int index = 0; index < place_count; index++) for (int direction = 0; direction < 2; direction++) {
        const int32_t place = places[index], first = access_offsets[place]; scan(direction, access_offsets[place + 1] - first, access_stations + first, access_seconds + first, 1);
        // the arrival when leaving at 24:00: nothing that arrives later can matter for this station
        int32_t known = 0, empty = 0, late = 0; long long today = 0, tomorrow = 0;
        for (int32_t station = 0; station < station_count; station++) { const StationState *state = &station_states[station]; const Pair *pairs = pairs_of(state); if (!state->count) { empty++; continue; }
            for (uint32_t at = 0; at < state->count; at++) { int32_t when = direction ? -arrival_of(pairs[at].arrive) : pairs[at].leave + taken_off(pairs[at].arrive); if (when <= DAY_SECONDS) today++; else tomorrow++; }
            int32_t arrival = earliest_arrival(station, DAY_SECONDS); if (arrival == NEVER) late++; else values[known++] = arrival; }
        qsort(values, (size_t)known, 4, by_value);
        printf("%s %d: %d stations without a pair, %d with none at 24:00; pairs for today %.2fM, for tomorrow %.2fM; arrival when leaving at 24:00:", direction ? "from" : "to", place, empty, late, today / 1e6, tomorrow / 1e6);
        for (int part = 0; part < 7; part++) { static const double at[7] = { .1, .5, .9, .95, .99, .999, 1 }; printf(" %.1f%%=%.1fh", at[part] * 100, values[(int32_t)(at[part] * (known - 1))] / 3600.0); } printf("\n");
        // work of the tile step: pairs of today at the stations of every tile
        long long read = 0; for (long long entry = 0; entry < entries; entry++) read += station_states[access_stations[entry]].count; printf("   pairs at the stations of a tile, on average: %.0f\n", (double)read / tile_count);
    }
    return 0;
}
