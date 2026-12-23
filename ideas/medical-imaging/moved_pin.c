// moved_pin INPUT KIND DIRECTION PLACES_FILE [OUT]: the pin is moved a little; how much of the finished search stays the same? (idea 5ze)
// For every place: another tile about 0.3, 1, 3 and 10 km away. Counts the entries of the stations' lists (one vehicle worth taking each)
// that the finished search of the first place already had. Also the time of a search and of one that reads all rides and finds nothing (the floor).
// With OUT: for each pair the pictures (every 81st tile, u16 [place][distance][3][tile][24]): calculated for the new spot, old picture left as it is,
// and old search with new ends: every entry keeps its vehicles, only the walk to the first (last) stop is exchanged. No timetable is read for that but the departures at the stops near the pin.
#include "engine/engine.c"
#include "trials/search/inputs.h"
static int32_t *keys, *starts;
static void run(int dir, int t) { int f = access_offsets[t]; if (scan(dir, access_offsets[t + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", ""); }
static void keep(void) { int n = 0; for (int s = 0; s < station_count; s++) { starts[s] = n; const int32_t *d = profile_data(s); for (int i = 0, c = profile_length(s); i < c; i++) keys[n++] = d[2 * i]; } starts[station_count] = n; }
#define LEAST (-2 * DAY_SECONDS)
#define SPAN (6 * DAY_SECONDS)
static int32_t swap[SPAN];
// For every second at which the first place is left (reached) by some vehicle: the second for the new place, by the same vehicle, or by walking over to the first place.
static void table_of_ends(int dir, const int32_t *before, const int32_t *after, int32_t between) {
    for (int i = 0; i < SPAN; i++) swap[i] = NEVER;
    for (int day = 0; day < 3; day++) { const DayCopy *copy = &day_copies[day];
        for (int i = copy->first; i < copy->end; i++) { const uint32_t *hop = copy->hops + 3 * (size_t)i; int station = (int)((dir ? hop[0] : hop[1]) & TWENTY_BITS); if (before[station] == NEVER || !(hop[1] >> (dir ? 20 : 21) & 1)) continue;
            int32_t out = (int32_t)(hop[2] & EIGHTEEN_BITS) + copy->shift, ride = (int32_t)((hop[0] >> 20) | ((hop[2] >> 31) << 12)); if (ride == LONG_RIDE_MARK) ride = long_ride_of(copy->table, i);
            int32_t at = dir ? -out : out + ride, old = at + before[station], new = after[station] == NEVER || after[station] > before[station] + between ? old + between : at + after[station];
            if (dir && old < -DAY_SECONDS) old = -DAY_SECONDS; if (dir && new < -DAY_SECONDS) new = -DAY_SECONDS;
            if (old < LEAST || old >= LEAST + SPAN) continue; int32_t *cell = &swap[old - LEAST]; if (*cell == NEVER || (dir && old == -DAY_SECONDS ? new < *cell : new > *cell)) *cell = new; } }
}
static void exchange_ends(int32_t between) {
    for (int s = 0; s < station_count; s++) { StationState *state = &station_states[s]; Pair *pairs = pairs_of(state); int kept = 0;
        for (int i = 0; i < (int)state->count; i++) { int32_t old = arrival_of(pairs[i].arrive), low = pairs[i].arrive & ((1 << CHANGE_UNIT_BITS) - 1), new = old < LEAST || old >= LEAST + SPAN || swap[old - LEAST] == NEVER ? old + between : swap[old - LEAST];
            int32_t packed = new * (1 << CHANGE_UNIT_BITS) + low; if (kept && pairs[kept - 1].arrive <= packed) continue; pairs[kept].leave = pairs[i].leave; pairs[kept++].arrive = packed; }
        state->count = (uint32_t)kept; state->newest = kept ? pairs[kept - 1] : NO_PAIR; state->second = kept > 1 ? pairs[kept - 2] : NO_PAIR; }
    hourly_minutes_ready = 0;
}
static int by_size(const void *a, const void *b) { double x = *(const double *)a, y = *(const double *)b; return (x > y) - (x < y); }
int main(int c, char **a) {
    if (c < 5) stop("usage", ""); load_inputs(a[1], atoi(a[2])); int dir = atoi(a[3]); FILE *in = fopen(a[4], "r"); if (!in) stop("file", a[4]);
    static int places[4096]; int count = 0; while (count < 4096 && fscanf(in, "%d", places + count) == 1) count++;
    keys = malloc(4 * (size_t)60000000); starts = malloc(4 * (size_t)(station_count + 1)); const double want[4] = { .3, 1, 3, 10 }; static double share[4][4096], took[4096]; double floor_time = 0;
    FILE *out = c > 5 ? fopen(a[5], "wb") : 0; int n = 0, e = 0; static int32_t at[30000], off[30001], dw[30000]; int32_t *st = malloc(4 * (size_t)access_offsets[tile_count]), *se = malloc(4 * (size_t)access_offsets[tile_count]), *before = malloc(4 * (size_t)station_count), *after = malloc(4 * (size_t)station_count); static uint16_t pictures[3][30000][24]; double exchange = 0;
    for (int t = 0; t < tile_count; t += 81) { at[n] = t; off[n++] = e; for (int k = access_offsets[t]; k < access_offsets[t + 1]; k++) { st[e] = access_stations[k]; se[e++] = access_seconds[k]; } } off[n] = e;
    for (int p = 0; p < count; p++) {
        double b = now_seconds(); run(dir, places[p]); took[p] = now_seconds() - b; keep();
        b = now_seconds(); if (scan(dir, 0, access_stations, access_seconds, 1) < 0) stop("empty", ""); floor_time += (now_seconds() - b) / count;
        for (int w = 0; w < 4; w++) {
            int best = -1; double miss = 1e9, la = tile_latitude[places[p]] * 1e-7, lo = tile_longitude[places[p]] * 1e-7;
            for (int t = 0; t < tile_count; t++) { if (t == places[p] || access_offsets[t] == access_offsets[t + 1]) continue; double y = (tile_latitude[t] * 1e-7 - la) * 111.2, x = (tile_longitude[t] * 1e-7 - lo) * 111.2 * cos(la * M_PI / 180), d = fabs(sqrt(x * x + y * y) - want[w]); if (d < miss) miss = d, best = t; }
            if (out) {
                run(dir, places[p]); memcpy(before, walk_to_place, 4 * (size_t)station_count); walk_straight(places[p]); int32_t between = direct_walk[best]; for (int i = 0; i < n; i++) dw[i] = direct_walk[at[i]];
                evaluate_tiles(n, off, st, se, dw, 0, pictures[1][0]); run(dir, best); memcpy(after, walk_to_place, 4 * (size_t)station_count); walk_straight(best); for (int i = 0; i < n; i++) dw[i] = direct_walk[at[i]];
                evaluate_tiles(n, off, st, se, dw, 0, pictures[0][0]); run(dir, places[p]); b = now_seconds(); table_of_ends(dir, before, after, between); exchange_ends(between); exchange += (now_seconds() - b) / count / 4;
                evaluate_tiles(n, off, st, se, dw, 0, pictures[2][0]); for (int k = 0; k < 3; k++) fwrite(pictures[k], 48, n, out);
            }
            run(dir, best); long same = 0, all = 0;
            for (int s = 0; s < station_count; s++) { const int32_t *d = profile_data(s); int j = starts[s], e = starts[s + 1]; for (int i = 0, n = profile_length(s); i < n; i++) { while (j < e && keys[j] > d[2 * i]) j++; same += j < e && keys[j] == d[2 * i]; all++; } }
            share[w][p] = all ? (double)same / all : 0;
        }
    }
    for (int w = 0; w < 4; w++) { qsort(share[w], count, 8, by_size); printf("moved %4.1f km: same entries, middle %.0f%%, lowest tenth %.0f%%, highest tenth %.0f%%\n", want[w], 100 * share[w][count / 2], 100 * share[w][count / 10], 100 * share[w][count * 9 / 10]); }
    qsort(took, count, 8, by_size); printf("search, middle %.3f s; reading all rides and finding nothing %.3f s; %d places\n", took[count / 2], floor_time, count); if (out) { fclose(out); printf("exchanging the ends %.3f s\n", exchange); } return 0;
}
