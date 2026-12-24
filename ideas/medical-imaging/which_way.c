// which_way W TILE KM HOUR... > out: by which way does one leave a place? For every tile the first station at least KM away on the quickest trip from TILE (idea 5z). Monday to Thursday, start at each full HOUR, every change 2 minutes.
// Written per hour: int32 station of each tile (-1: nothing that far, or no trip).
#include <stdint.h>
#include "inputs_light.h"
typedef struct { int32_t leave, arrive, from, to, trip, hop; } Ride;
static int by_leave(const void *a, const void *b) { const Ride *x = a, *y = b; return x->leave != y->leave ? (x->leave > y->leave) - (x->leave < y->leave) : (x->hop > y->hop) - (x->hop < y->hop); }
int main(int c, char **a) {
    Container day = read_container(a[1], "in/weekday.bin"), tiles = read_container(a[1], "in/tiles.bin"), paths = read_container(a[1], "in/footpaths.bin"); int32_t trips, hops, n, count;
    const int32_t *first = stream(&day, "trip_first_station", &trips), *start = stream(&day, "trip_start_time", &n), *to = stream(&day, "hop_arrival_station", &hops), *fo = stream(&paths, "footpath_offsets", &n), *ft; int32_t stations = n - 1; ft = stream(&paths, "footpath_targets", &n);
    const uint16_t *fs = stream(&paths, "footpath_seconds", &n), *len = stream(&day, "trip_hops", &n), *ride = stream(&day, "hop_ride", &n), *dwell = stream(&day, "hop_dwell", &n);
    const int32_t *ao = stream(&tiles, "access_offsets", &n), *as = stream(&tiles, "access_stations", &n), *la = stream(&tiles, "latitude_e7", &count), *lo = stream(&tiles, "longitude_e7", &n); const uint16_t *aw = stream(&tiles, "access_seconds", &n);
    float *x = calloc(stations, 4), *y = calloc(stations, 4); int32_t *near = malloc(4 * stations); int p = atoi(a[2]); float far = atof(a[3]); for (int32_t s = 0; s < stations; s++) near[s] = 1 << 30;     // a station lies where the tile with the shortest walk to it lies
    for (int32_t t = 0; t < count; t++) for (int32_t e = ao[t]; e < ao[t + 1]; e++) if (aw[e] < near[as[e]]) near[as[e]] = aw[e], y[as[e]] = (la[t] - la[p]) * 110.6e-7, x[as[e]] = (lo[t] - lo[p]) * 111.3e-7 * cos(la[p] * 1e-7 * M_PI / 180);
    Ride *r = malloc(sizeof *r * (size_t)hops); for (int32_t t = 0, h = 0; t < trips; t++) { int32_t at = start[t], from = first[t]; for (int i = 0; i < len[t]; i++, h++) { at += dwell[h]; r[h] = (Ride){ at, at + ride[h], from, to[h], t, h }; from = to[h]; at += ride[h]; } } qsort(r, hops, sizeof *r, by_leave);
    int32_t *arr = malloc(4 * stations), *by = malloc(4 * stations), *way = malloc(4 * stations), *on = malloc(4 * trips), *out = malloc(4 * count);          // way: the first station far enough, on: the way of a trip that was boarded (-2: not boarded)
    for (int k = 4; k < c; k++) { int leave = atoi(a[k]) * 3600; for (int32_t s = 0; s < stations; s++) arr[s] = 1 << 30, by[s] = 0, way[s] = -1; for (int32_t t = 0; t < trips; t++) on[t] = -2; for (int32_t e = ao[p]; e < ao[p + 1]; e++) arr[as[e]] = leave + aw[e];
        for (int32_t i = 0; i < hops; i++) { const Ride *q = r + i; if (q->leave < leave) continue; if (on[q->trip] == -2) { if (arr[q->from] == 1 << 30 || arr[q->from] + (by[q->from] ? 120 : 0) > q->leave) continue; on[q->trip] = way[q->from]; }
            if (on[q->trip] == -1 && near[q->to] < 1 << 30 && hypot(x[q->to], y[q->to]) >= far) on[q->trip] = q->to; if (q->arrive >= arr[q->to]) continue; arr[q->to] = q->arrive; by[q->to] = 1; way[q->to] = on[q->trip];
            for (int32_t f = fo[q->to]; f < fo[q->to + 1]; f++) if (q->arrive + fs[f] < arr[ft[f]]) arr[ft[f]] = q->arrive + fs[f], by[ft[f]] = 1, way[ft[f]] = way[q->to]; }
        for (int32_t t = 0; t < count; t++) { int32_t best = 1 << 30; out[t] = -1; for (int32_t e = ao[t]; e < ao[t + 1]; e++) if (arr[as[e]] < 1 << 30 && arr[as[e]] + aw[e] < best) best = arr[as[e]] + aw[e], out[t] = way[as[e]]; } fwrite(out, 4, count, stdout); }
    return 0;
}
