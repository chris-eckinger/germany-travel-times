// together W PLACES_FILE COUNT HOUR TARGET...: everybody of a list travels to one meeting place and wants to be there by HOUR, leaving as late as possible. Who sits in the same vehicle on the way? (idea 5h)
// A plain backward scan of one weekday's connections, one per target; every change 2 minutes. Without targets: the places of the list themselves. BUNDLE=file also writes the hops: i32 from, to, kind, f64 people.
#include <stdint.h>
#include "inputs_light.h"
typedef struct { int32_t leave, arrive, from, to, trip, hop; } Ride;
static int by_arrive(const void *a, const void *b) { const Ride *x = a, *y = b; return x->arrive != y->arrive ? (x->arrive < y->arrive) - (x->arrive > y->arrive) : (x->hop < y->hop) - (x->hop > y->hop); }
int main(int c, char **a) {
    Container day = read_container(a[1], "in/weekday.bin"), tiles = read_container(a[1], "in/tiles.bin"), paths = read_container(a[1], "in/footpaths.bin"); int32_t trips, hops, n;
    const int32_t *first = stream(&day, "trip_first_station", &trips), *start = stream(&day, "trip_start_time", &n), *to = stream(&day, "hop_arrival_station", &hops), *fo = stream(&paths, "footpath_offsets", &n), *ft; int32_t stations = n - 1; ft = stream(&paths, "footpath_targets", &n);
    const uint16_t *fs = stream(&paths, "footpath_seconds", &n), *len = stream(&day, "trip_hops", &n), *ride = stream(&day, "hop_ride", &n), *dwell = stream(&day, "hop_dwell", &n); const uint8_t *mode = stream(&day, "trip_mode", &n);
    const int32_t *ao = stream(&tiles, "access_offsets", &n), *as = stream(&tiles, "access_stations", &n); const uint16_t *aw = stream(&tiles, "access_seconds", &n);
    Ride *r = malloc(sizeof *r * (size_t)hops), *h_of = malloc(sizeof *r * (size_t)hops); for (int32_t t = 0, h = 0; t < trips; t++) { int32_t at = start[t], from = first[t]; for (int i = 0; i < len[t]; i++, h++) { at += dwell[h]; h_of[h] = r[h] = (Ride){ at, at + ride[h], from, to[h], t, h }; from = to[h]; at += ride[h]; } }
    qsort(r, hops, sizeof *r, by_arrive); int count = atoi(a[3]), deadline = atoi(a[4]) * 3600; int32_t *place = malloc(4 * count); FILE *in = fopen(a[2], "r"); for (int i = 0; i < count; i++) if (fscanf(in, "%d", place + i) != 1) stop("places", "");
    int32_t *dep = malloc(4 * stations), *enter = malloc(4 * stations), *leave = malloc(4 * stations), *walk = malloc(4 * stations), *off = malloc(4 * trips), *people = malloc(4 * (size_t)hops), *path = malloc(4 * (size_t)hops); int targets = c > 5 ? c - 5 : count; const char *bundle = getenv("BUNDLE");
    for (int g = 0; g < targets; g++) { int target = c > 5 ? atoi(a[5 + g]) : place[g];
        for (int32_t s = 0; s < stations; s++) dep[s] = -1, enter[s] = leave[s] = walk[s] = -1; for (int32_t t = 0; t < trips; t++) off[t] = -1; memset(people, 0, 4 * (size_t)hops);
        for (int32_t e = ao[target]; e < ao[target + 1]; e++) dep[as[e]] = deadline - aw[e];
        for (int32_t i = 0; i < hops; i++) { const Ride *x = r + i; if (x->arrive > deadline) continue;
            if (off[x->trip] < 0) { if (dep[x->to] - (enter[x->to] >= 0 || walk[x->to] >= 0 ? 120 : 0) < x->arrive) continue; off[x->trip] = x->hop; }
            if (x->leave <= dep[x->from]) continue; dep[x->from] = x->leave; enter[x->from] = x->hop; leave[x->from] = off[x->trip]; walk[x->from] = -1;
            for (int32_t f = fo[x->from]; f < fo[x->from + 1]; f++) if (x->leave - fs[f] > dep[ft[f]]) { dep[ft[f]] = x->leave - fs[f]; walk[ft[f]] = x->from; enter[ft[f]] = leave[ft[f]] = -1; } }
        for (int pass = 0; pass < 2; pass++) { double alone = 0, shared = 0, partners = 0, total = 0; int with = 0, going = 0;
            for (int i = 0; i < count; i++) { int32_t best = -1, s = -1; for (int32_t e = ao[place[i]]; e < ao[place[i] + 1]; e++) if (dep[as[e]] - aw[e] > best) { best = dep[as[e]] - aw[e]; s = as[e]; } if (s < 0 || place[i] == target) continue; double mine = 0; going++; total += deadline - best;
                for (int guard = 0; guard < 60 && (walk[s] >= 0 || enter[s] >= 0); guard++) { if (walk[s] >= 0) { s = walk[s]; continue; } int32_t h = enter[s], l = leave[s]; for (; h <= l; h++) if (!pass) people[h]++; else { double d = h_of[h].arrive - h_of[h].leave + (h < l ? h_of[h + 1].leave - h_of[h].arrive : 0); if (people[h] > 1) { shared += d; mine += d; partners += d * (people[h] - 1); } else alone += d; } s = to[l]; }
                if (mine >= 1800) with++; }
            if (pass) printf("target %d: %d travel, %.0f min on average; %.0f%% of the riding time with somebody of the group, then with %.1f others; %d of %d at least half an hour together\n", target, going, total / going / 60, 100 * shared / (shared + alone), shared ? partners / shared : 0, with, going); }
        if (bundle && !g) { FILE *f = fopen(bundle, "wb"); for (int32_t h = 0; h < hops; h++) if (people[h]) { int32_t k = mode[h_of[h].trip]; double l = people[h]; fwrite(&h_of[h].from, 4, 1, f); fwrite(to + h, 4, 1, f); fwrite(&k, 4, 1, f); fwrite(&l, 8, 1, f); } fclose(f); } }
    return 0;
}
