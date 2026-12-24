// bundles W PLACE_TILE OUT [CHECK: minutes of every 81st tile, i32 per hour and tile]: traces the quickest trip from one tile to every resident, leaving on the hour from 6 to 19, and adds the residents up on every hop they ride (idea 5g).
// SHIFT=seconds leaves later than the full hour, CHANGE=seconds sets the time for a change (120).
// LIST=file of tile numbers: CHECK holds these tiles instead, in rising order; LAST=hour ends later than 20.
// A plain scan of one weekday's connections, not the engine: every change takes 2 minutes, no overnight continuation into the next day's table, boarding rules ignored. Writes OUT: i32 from, i32 to, u8 kind, f64 residents per departure hour.
#include <stdint.h>
#include "inputs_light.h"
typedef struct { int32_t leave, arrive, from, to, trip, hop; } Ride;
static int by_leave(const void *a, const void *b) { const Ride *x = a, *y = b; return x->leave != y->leave ? (x->leave > y->leave) - (x->leave < y->leave) : (x->hop > y->hop) - (x->hop < y->hop); }
int main(int c, char **a) {
    Container day = read_container(a[1], "in/weekday.bin"), tiles = read_container(a[1], "in/tiles.bin"), paths = read_container(a[1], "in/footpaths.bin"), people = read_container(a[1], "in/population.bin"); int32_t trips, hops, n, tile_count;
    const int32_t *first = stream(&day, "trip_first_station", &trips), *start = stream(&day, "trip_start_time", &n), *to = stream(&day, "hop_arrival_station", &hops), *fo = stream(&paths, "footpath_offsets", &n), *ft; int32_t stations = n - 1; ft = stream(&paths, "footpath_targets", &n);
    const uint16_t *fs = stream(&paths, "footpath_seconds", &n), *len = stream(&day, "trip_hops", &n), *ride = stream(&day, "hop_ride", &n), *dwell = stream(&day, "hop_dwell", &n); const uint8_t *mode = stream(&day, "trip_mode", &n);
    const int32_t *ao, *as; stream(&tiles, "latitude_e7", &tile_count); ao = stream(&tiles, "access_offsets", &n); as = stream(&tiles, "access_stations", &n); const uint16_t *aw = stream(&tiles, "access_seconds", &n); const int32_t *pop = stream(&people, "population", &n);
    Ride *r = malloc(sizeof *r * (size_t)hops); int32_t *kind = malloc(4 * (size_t)hops); for (int32_t t = 0, h = 0; t < trips; t++) { int32_t at = start[t], from = first[t]; for (int i = 0; i < len[t]; i++, h++) { at += dwell[h]; r[h] = (Ride){ at, at + ride[h], from, to[h], t, h }; kind[h] = mode[t]; from = to[h]; at += ride[h]; } }
    int32_t *hop_from = malloc(4 * (size_t)hops); for (int32_t h = 0; h < hops; h++) hop_from[h] = r[h].from; qsort(r, hops, sizeof *r, by_leave);
    int32_t *arr = malloc(4 * stations), *enter = malloc(4 * stations), *leave = malloc(4 * stations), *walk = malloc(4 * stations), *board = malloc(4 * trips), *order = malloc(4 * stations); double *flow = malloc(8 * stations), *load = calloc(hops, 8); int place = atoi(a[2]), shift = getenv("SHIFT") ? atoi(getenv("SHIFT")) : 0, change = getenv("CHANGE") ? atoi(getenv("CHANGE")) : 120; FILE *check = c > 4 ? fopen(a[4], "wb") : 0; double all = 0, reached = 0;
    const char *list = getenv("LIST"); uint8_t *wanted = calloc(tile_count, 1); if (list) { FILE *f = fopen(list, "r"); int t; while (fscanf(f, "%d", &t) == 1) wanted[t] = 1; fclose(f); }
    for (int hour = 6, last = getenv("LAST") ? atoi(getenv("LAST")) : 20; hour < last; hour++) { int32_t moment = hour * 3600 + shift;
        const int32_t BIG = 1 << 29; for (int32_t s = 0; s < stations; s++) { arr[s] = BIG; enter[s] = leave[s] = walk[s] = -1; flow[s] = 0; } for (int32_t t = 0; t < trips; t++) board[t] = -1;
        for (int32_t e = ao[place]; e < ao[place + 1]; e++) arr[as[e]] = moment + aw[e];
        for (int32_t i = 0; i < hops; i++) { const Ride *x = r + i; if (x->leave < moment) continue;
            if (board[x->trip] < 0) { if (arr[x->from] + (enter[x->from] >= 0 || walk[x->from] >= 0 ? change : 0) > x->leave) continue; board[x->trip] = x->hop; }
            if (x->arrive >= arr[x->to]) continue; arr[x->to] = x->arrive; enter[x->to] = board[x->trip]; leave[x->to] = x->hop; walk[x->to] = -1;
            for (int32_t f = fo[x->to]; f < fo[x->to + 1]; f++) if (x->arrive + fs[f] < arr[ft[f]]) { arr[ft[f]] = x->arrive + fs[f]; walk[ft[f]] = x->to; enter[ft[f]] = leave[ft[f]] = -1; } }
        for (int32_t t = 0; t < tile_count; t++) if (pop[t] || check) { int32_t best = BIG, s = -1; for (int32_t e = ao[t]; e < ao[t + 1]; e++) if (arr[as[e]] < BIG && arr[as[e]] + aw[e] < best) { best = arr[as[e]] + aw[e]; s = as[e]; } if (check && (list ? wanted[t] : t % 81 == 0)) { int32_t minutes = s < 0 ? 65535 : (best - moment) / 60; fwrite(&minutes, 4, 1, check); } all += pop[t]; if (s >= 0) { flow[s] += pop[t]; reached += pop[t]; } }
        // back along the trips, latest arrival first: everybody at a station moves on to where they got in (bucket by arrival, walks count a second later)
        int32_t m = 0; for (int32_t s = 0; s < stations; s++) if (arr[s] < BIG) order[m++] = s;
        int cmp(const void *p, const void *q) { int32_t x = arr[*(const int32_t *)p], y = arr[*(const int32_t *)q]; return (x < y) - (x > y); } qsort(order, m, 4, cmp);
        for (int32_t i = 0; i < m; i++) { int32_t s = order[i]; if (flow[s] == 0) continue; if (walk[s] >= 0) flow[walk[s]] += flow[s]; else if (enter[s] >= 0) { for (int32_t h = enter[s]; h <= leave[s]; h++) load[h] += flow[s]; flow[hop_from[enter[s]]] += flow[s]; } }
    }
    FILE *out = fopen(a[3], "wb"); int32_t kept = 0; for (int32_t h = 0; h < hops; h++) if (load[h] > 0) { double l = load[h] / 14; int32_t k = kind[h]; fwrite(&hop_from[h], 4, 1, out); fwrite(&to[h], 4, 1, out); fwrite(&k, 4, 1, out); fwrite(&l, 8, 1, out); kept++; }
    if (check) fclose(check); fclose(out); printf("%d hops used of %d; residents reached within the day's table %.1f%%\n", kept, hops, 100 * reached / all); return 0;
}
