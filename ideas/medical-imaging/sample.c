// sample INPUT KIND DIRECTION STRIDE OUT PLACES_FILE FIRST STEP [WALK_FACTOR] [STATIONS] [BLOCK]
// BLOCK: whole blocks of so many neighbouring tiles instead of single ones (small-tiles/).
// STRIDE 0: only the places themselves, in the order of the file.
// Every STRIDE-th tile: minutes by hour, u16 [place][tile][24], for the places FIRST, FIRST+STEP, ... of the file.
// WALK_FACTOR scales every walk to and from stops and the direct walk (1.05: five per cent slower).
// STATIONS=1 also writes OUT.st: the hourly values at the stations, u16 [place][station][24].
#include "engine/engine.c"
#include "trials/search/inputs.h"
int main(int c, char **a) {
    load_inputs(a[1], atoi(a[2])); int dir = atoi(a[3]), stride = atoi(a[4]), first = atoi(a[7]), step = atoi(a[8]); double factor = c > 9 ? atof(a[9]) : 1; int with_stations = c > 10 && atoi(a[10]);
    FILE *in = fopen(a[6], "r"), *out = fopen(a[5], "wb"), *stations = 0; if (!in || !out) stop("file", a[6]);
    if (with_stations) { char name[1024]; snprintf(name, sizeof name, "%s.st", a[5]); stations = fopen(name, "wb"); }
    static int32_t places[4096]; int count = 0; while (fscanf(in, "%d", places + count) == 1) count++;
    int32_t entries = access_offsets[tile_count]; for (int32_t e = 0; e < entries; e++) access_seconds[e] = (int32_t)(access_seconds[e] * factor + .5);
    int n = 0, e = 0; int32_t *off = malloc(4 * (size_t)(tile_count + 2)), *st = malloc(4 * (size_t)entries), *se = malloc(4 * (size_t)entries), *dw = malloc(4 * (size_t)tile_count);
    int block = c > 11 ? atoi(a[11]) : 1; int32_t *at = malloc(4 * (size_t)tile_count);
    for (int i = 0; i < (stride ? tile_count : count); i++) { int t = stride ? i : places[i]; if (!stride || t / block % stride == 0) { at[n] = t; off[n++] = e; for (int k = access_offsets[t]; k < access_offsets[t + 1]; k++) { st[e] = access_stations[k]; se[e++] = access_seconds[k]; } } } off[n] = e;
    uint16_t *m = malloc(48 * (size_t)n); double began = now_seconds();
    for (int p = first; p < count; p += step) {
        int t = places[p], f = access_offsets[t];
        if (scan(dir, access_offsets[t + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", "");
        walk_straight(t); for (int i = 0; i < n; i++) { int32_t d = direct_walk[at[i]]; dw[i] = d == NEVER ? NEVER : (int32_t)(d * factor + .5); if (dw[i] >= DAY_SECONDS) dw[i] = NEVER; }
        evaluate_tiles(n, off, st, se, dw, 0, m); fwrite(m, 48, n, out);
        if (with_stations) fwrite(hourly(), 48, station_count, stations);
    }
    fclose(out); if (stations) fclose(stations); fprintf(stderr, "%s %d: %d tiles, %.1f s\n", a[5], first, n, now_seconds() - began); return 0;
}
