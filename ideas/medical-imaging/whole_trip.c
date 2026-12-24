// whole_trip W TARGET OUT PART PARTS HOUR... < tiles: the quickest trip of each tile to one meeting place, taken apart: riding, breaks, the longest and the last break (peak and end).
// First a backward scan (the latest start that is there by HOUR), then for each tile a forward scan from that start (the earliest arrival), so that no waiting is counted that a traveller could avoid. Monday to Thursday; every change 2 minutes.
// Written per tile and hour, 10 float32: total, walk before, walk after, vehicles, riding, longest break, last break, longest ride, last ride, mode of the last vehicle (minutes; total -1: no trip). With POINTS=file also every stop on the way, last first (station, seconds since setting out; -9: next trip with tile line and hour, -1 the goal, -2 home).
// A break runs from getting off to getting on, walking between stops included.
#include <stdint.h>
#include "inputs_light.h"
typedef struct { int32_t leave, arrive, from, to, trip, hop; } Ride;
static int by_arrive(const void *a, const void *b) { const Ride *x = a, *y = b; return x->arrive != y->arrive ? (x->arrive < y->arrive) - (x->arrive > y->arrive) : (x->hop < y->hop) - (x->hop > y->hop); }
static int by_leave(const void *a, const void *b) { const Ride *x = a, *y = b; return x->leave != y->leave ? (x->leave > y->leave) - (x->leave < y->leave) : (x->hop > y->hop) - (x->hop < y->hop); }
int main(int c, char **a) {
    Container day = read_container(a[1], "in/weekday.bin"), tiles = read_container(a[1], "in/tiles.bin"), paths = read_container(a[1], "in/footpaths.bin"); int32_t trips, hops, n;
    const int32_t *first = stream(&day, "trip_first_station", &trips), *start = stream(&day, "trip_start_time", &n), *to = stream(&day, "hop_arrival_station", &hops), *fo = stream(&paths, "footpath_offsets", &n), *ft; int32_t stations = n - 1; ft = stream(&paths, "footpath_targets", &n);
    const uint16_t *fs = stream(&paths, "footpath_seconds", &n), *len = stream(&day, "trip_hops", &n), *ride = stream(&day, "hop_ride", &n), *dwell = stream(&day, "hop_dwell", &n); const uint8_t *mode = stream(&day, "trip_mode", &n);
    const int32_t *ao = stream(&tiles, "access_offsets", &n), *as = stream(&tiles, "access_stations", &n); const uint16_t *aw = stream(&tiles, "access_seconds", &n);
    size_t size = sizeof(Ride) * (size_t)hops; Ride *back = malloc(size), *r = malloc(size), *h_of = malloc(size); for (int32_t t = 0, h = 0; t < trips; t++) { int32_t at = start[t], from = first[t]; for (int i = 0; i < len[t]; i++, h++) { at += dwell[h]; h_of[h] = r[h] = back[h] = (Ride){ at, at + ride[h], from, to[h], t, h }; from = to[h]; at += ride[h]; } }
    qsort(back, hops, sizeof *r, by_arrive); qsort(r, hops, sizeof *r, by_leave); int target = atoi(a[2]), part = atoi(a[4]), parts = atoi(a[5]); FILE *out = fopen(a[3], "wb"); FILE *points = getenv("POINTS") ? fopen(getenv("POINTS"), "wb") : 0; int32_t *tile = malloc(4 << 20), count = 0; while (scanf("%d", tile + count) == 1) count++;
    int32_t *dep = malloc(4 * stations), *vehicle = malloc(4 * stations), *off = malloc(4 * trips), *arr = malloc(4 * stations), *in = malloc(4 * stations), *ex = malloc(4 * stations), *walk = malloc(4 * stations), *on = malloc(4 * trips), *run = calloc(trips, 4), *touched = malloc(4 * stations), *goal = malloc(4 * stations); int runs = 0, touch = 0; const int FAR = 1 << 30;
    for (int32_t s = 0; s < stations; s++) arr[s] = goal[s] = FAR; for (int32_t e = ao[target]; e < ao[target + 1]; e++) goal[as[e]] = aw[e];
    for (int k = 6; k < c; k++) { int deadline = atoi(a[k]) * 3600; for (int32_t s = 0; s < stations; s++) dep[s] = -1, vehicle[s] = 0; for (int32_t t = 0; t < trips; t++) off[t] = 0;
        for (int32_t e = ao[target]; e < ao[target + 1]; e++) dep[as[e]] = deadline - aw[e];
        for (int32_t i = 0; i < hops; i++) { const Ride *x = back + i; if (x->arrive > deadline) continue; if (!off[x->trip]) { if (dep[x->to] - (vehicle[x->to] ? 120 : 0) < x->arrive) continue; off[x->trip] = 1; }
            if (x->leave <= dep[x->from]) continue; dep[x->from] = x->leave; vehicle[x->from] = 1; for (int32_t f = fo[x->from]; f < fo[x->from + 1]; f++) if (x->leave - fs[f] > dep[ft[f]]) dep[ft[f]] = x->leave - fs[f], vehicle[ft[f]] = 1; }
        for (int q = part; q < count; q += parts) { float w[10] = { -1 }; int32_t p = tile[q], leave = -1; for (int32_t e = ao[p]; e < ao[p + 1]; e++) if (vehicle[as[e]] && dep[as[e]] - aw[e] > leave) leave = dep[as[e]] - aw[e];
            if (leave >= 0) { runs++; while (touch) arr[touched[--touch]] = FAR; int32_t best = FAR, last = -1, lo = 0, hi = hops;
                #define SET(s, when) do { if (arr[s] == FAR) touched[touch++] = s; arr[s] = when; } while (0)
                for (int32_t e = ao[p]; e < ao[p + 1]; e++) { int32_t s = as[e]; if (leave + aw[e] < arr[s]) { SET(s, leave + aw[e]); in[s] = walk[s] = -1; } }
                while (lo < hi) { int32_t m = (lo + hi) / 2; if (r[m].leave < leave) lo = m + 1; else hi = m; }
                for (int32_t i = lo; i < hops && r[i].leave < best; i++) { const Ride *x = r + i; if (run[x->trip] != runs) { if (arr[x->from] == FAR || arr[x->from] + (in[x->from] >= 0 || walk[x->from] >= 0 ? 120 : 0) > x->leave) continue; run[x->trip] = runs; on[x->trip] = x->hop; }
                    if (x->arrive >= arr[x->to]) continue; SET(x->to, x->arrive); in[x->to] = on[x->trip]; ex[x->to] = x->hop; walk[x->to] = -1; if (goal[x->to] < FAR && x->arrive + goal[x->to] < best) best = x->arrive + goal[x->to], last = x->to;
                    for (int32_t f = fo[x->to]; f < fo[x->to + 1]; f++) if (x->arrive + fs[f] < arr[ft[f]]) { int32_t s = ft[f]; SET(s, x->arrive + fs[f]); walk[s] = x->to; in[s] = -1; if (goal[s] < FAR && arr[s] + goal[s] < best) best = arr[s] + goal[s], last = s; } }
                if (last >= 0) { w[0] = (best - leave) / 60.f; int32_t s = last, later = -1; if (points) fwrite((int32_t[]){ -9, q, k - 6, 0 }, 4, 4, points), fwrite((int32_t[]){ -1, best - leave }, 4, 2, points); for (int g = 0; g < 60; g++) { if (in[s] < 0 && walk[s] >= 0) { s = walk[s]; continue; } if (in[s] < 0) break;
                        const Ride *b = h_of + in[s], *z = h_of + ex[s]; if (points) for (const Ride *y = z; y >= b; y--) fwrite((int32_t[]){ y->to, y->arrive - leave, y->from, y->leave - leave }, 4, 4, points); float long_ = (z->arrive - b->leave) / 60.f; if (later < 0) w[2] = (best - z->arrive) / 60.f, w[8] = long_, w[9] = mode[b->trip]; else { float gap = (later - z->arrive) / 60.f; if (w[3] == 1) w[6] = gap; if (gap > w[5]) w[5] = gap; }
                        w[3]++; w[4] += long_; if (long_ > w[7]) w[7] = long_; later = b->leave; s = b->from; } if (points) fwrite((int32_t[]){ -2, 0 }, 4, 2, points); w[1] = (later - leave) / 60.f; } }
            fwrite(w, 4, 10, out); } }
    fclose(out); if (points) fclose(points); return 0;
}
