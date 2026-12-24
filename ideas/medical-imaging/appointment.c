// appointment W PLACES OUT STRIDE MINUTES HOUR...: how long is one away from home for an appointment of MINUTES at a full hour in the place? (idea 5zf)
// One backward scan (the latest start that is there by the hour) and one forward scan (home at the earliest when leaving at the end). Monday to Thursday, every change 2 minutes, straight walks as the page has them.
// Written per place, hour and STRIDE-th tile, 2 uint16: minutes from setting out to the appointment's start, minutes from its end to being home (65535: not on that day; home by 3:00 at night at the latest).
#include <stdint.h>
#include <math.h>
#include <time.h>
#include "inputs_light.h"
typedef struct { int32_t leave, arrive, from, to, trip, hop; } Ride;
static int by_arrive(const void *a, const void *b) { const Ride *x = a, *y = b; return x->arrive != y->arrive ? (x->arrive < y->arrive) - (x->arrive > y->arrive) : (x->hop < y->hop) - (x->hop > y->hop); }
static int by_leave(const void *a, const void *b) { const Ride *x = a, *y = b; return x->leave != y->leave ? (x->leave > y->leave) - (x->leave < y->leave) : (x->hop > y->hop) - (x->hop < y->hop); }
int main(int c, char **a) {
    Container day = read_container(a[1], "in/weekday.bin"), tiles = read_container(a[1], "in/tiles.bin"), paths = read_container(a[1], "in/footpaths.bin"); int32_t trips, hops, n, tile_count;
    const int32_t *first = stream(&day, "trip_first_station", &trips), *start = stream(&day, "trip_start_time", &n), *to = stream(&day, "hop_arrival_station", &hops), *fo = stream(&paths, "footpath_offsets", &n), *ft; int32_t stations = n - 1; ft = stream(&paths, "footpath_targets", &n);
    const uint16_t *fs = stream(&paths, "footpath_seconds", &n), *len = stream(&day, "trip_hops", &n), *ride = stream(&day, "hop_ride", &n), *dwell = stream(&day, "hop_dwell", &n);
    const int32_t *la = stream(&tiles, "latitude_e7", &tile_count), *lo = stream(&tiles, "longitude_e7", &n), *ao = stream(&tiles, "access_offsets", &n), *as = stream(&tiles, "access_stations", &n); const uint16_t *aw = stream(&tiles, "access_seconds", &n);
    size_t size = sizeof(Ride) * (size_t)hops; Ride *back = malloc(size), *r = malloc(size); for (int32_t t = 0, h = 0; t < trips; t++) { int32_t at = start[t], from = first[t]; for (int i = 0; i < len[t]; i++, h++) { at += dwell[h]; r[h] = back[h] = (Ride){ at, at + ride[h], from, to[h], t, h }; from = to[h]; at += ride[h]; } }
    qsort(back, hops, sizeof *r, by_arrive); qsort(r, hops, sizeof *r, by_leave); FILE *in = fopen(a[2], "r"), *out = fopen(a[3], "wb"); int stride = atoi(a[4]), length = atoi(a[5]) * 60, place; int32_t *dep = malloc(4 * stations), *arr = malloc(4 * stations), *on = malloc(4 * trips); uint8_t *ridden = malloc(stations); const int FAR = 1 << 29; double spent = 0; int runs = 0;
    while (fscanf(in, "%d", &place) == 1) for (int k = 6; k < c; k++) { int begin = atoi(a[k]) * 3600, end = begin + length; clock_t clock_ = clock();
        for (int32_t s = 0; s < stations; s++) dep[s] = -FAR, arr[s] = FAR, ridden[s] = 0; memset(on, 0, 4 * trips);
        for (int32_t e = ao[place]; e < ao[place + 1]; e++) dep[as[e]] = begin - aw[e];
        for (int32_t i = 0; i < hops; i++) { const Ride *x = back + i; if (x->arrive > begin) continue; if (!on[x->trip]) { if (dep[x->to] - (ridden[x->to] ? 120 : 0) < x->arrive) continue; on[x->trip] = 1; }
            if (x->leave <= dep[x->from]) continue; dep[x->from] = x->leave; ridden[x->from] = 1; for (int32_t f = fo[x->from]; f < fo[x->from + 1]; f++) if (x->leave - fs[f] > dep[ft[f]]) dep[ft[f]] = x->leave - fs[f], ridden[ft[f]] = 1; }
        memset(on, 0, 4 * trips); memset(ridden, 0, stations); for (int32_t e = ao[place]; e < ao[place + 1]; e++) arr[as[e]] = end + aw[e];
        for (int32_t i = 0; i < hops; i++) { const Ride *x = r + i; if (x->leave < end) continue; if (!on[x->trip]) { if (arr[x->from] + (ridden[x->from] ? 120 : 0) > x->leave) continue; on[x->trip] = 1; }
            if (x->arrive >= arr[x->to]) continue; arr[x->to] = x->arrive; ridden[x->to] = 1; for (int32_t f = fo[x->to]; f < fo[x->to + 1]; f++) if (x->arrive + fs[f] < arr[ft[f]]) arr[ft[f]] = x->arrive + fs[f], ridden[ft[f]] = 1; }
        for (int32_t t = 0; t < tile_count; t += stride) { double y = (la[t] - la[place]) * 1e-7 * 111195, x = (lo[t] - lo[place]) * 1e-7 * 111195 * cos(la[t] * 1e-7 * M_PI / 180), w = sqrt(x * x + y * y) * 1.33 / (4.8 / 3.6); int32_t out_ = begin - (int32_t)w, home = end + (int32_t)w; if (w > 36000) out_ = -FAR, home = FAR;
            for (int32_t e = ao[t]; e < ao[t + 1]; e++) { if (dep[as[e]] - aw[e] > out_) out_ = dep[as[e]] - aw[e]; if (arr[as[e]] + aw[e] < home) home = arr[as[e]] + aw[e]; }
            uint16_t v[2] = { out_ < 0 ? 65535 : (begin - out_ + 30) / 60, home > 27 * 3600 ? 65535 : (home - end + 30) / 60 }; fwrite(v, 2, 2, out); }
        spent += (double)(clock() - clock_) / CLOCKS_PER_SEC; runs++; }
    fclose(out); fprintf(stderr, "%d questions, %.2f s each\n", runs, spent / runs); return 0;
}
