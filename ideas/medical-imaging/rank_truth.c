// rank_truth INPUT KIND TILES_FILE OUT FIRST STEP: the full count for the ranking: one search FROM each listed tile to every tile with residents.
// Per tile and hour, f64 [tile][24][4], all weighted by residents: minutes (24 h where not reached), share within 45 min, share within 120 min, gravity with a half-life of 20 min.
#include "engine/engine.c"
#include "trials/search/inputs.h"
int main(int c, char **a) {
    load_inputs(a[1], atoi(a[2])); FILE *in = fopen(a[3], "r"), *out = fopen(a[4], "wb"); static int32_t tile[65536]; int count = 0; while (fscanf(in, "%d", tile + count) == 1) count++;
    char name[1024]; snprintf(name, sizeof name, "%s/population.bin", a[1]); FILE *pf = fopen(name, "rb"); int32_t *people = malloc(4 * (size_t)tile_count); fseek(pf, 104, SEEK_SET); if (fread(people, 4, tile_count, pf) != (size_t)tile_count) stop("population", name);
    int n = 0, e = 0; int32_t entries = access_offsets[tile_count], *off = malloc(4 * (size_t)(tile_count + 1)), *st = malloc(4 * (size_t)entries), *se = malloc(4 * (size_t)entries), *dw = malloc(4 * (size_t)tile_count), *at = malloc(4 * (size_t)tile_count);
    for (int t = 0; t < tile_count; t++) if (people[t]) { at[n] = t; off[n++] = e; for (int k = access_offsets[t]; k < access_offsets[t + 1]; k++) { st[e] = access_stations[k]; se[e++] = access_seconds[k]; } } off[n] = e;
    static double gravity[65536]; for (int i = 0; i < 65536; i++) gravity[i] = i < 1440 ? exp2(-i / 20.0) : 0; uint16_t *m = malloc(48 * (size_t)n); double began = now_seconds(); int done = 0;
    for (int p = atoi(a[5]); p < count; p += atoi(a[6]), done++) { int t = tile[p], f = access_offsets[t]; if (scan(1, access_offsets[t + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", "");
        walk_straight(t); for (int i = 0; i < n; i++) dw[i] = direct_walk[at[i]]; evaluate_tiles(n, off, st, se, dw, 0, m); double s[24][4] = {{0}}, all = 0;
        for (int i = 0; i < n; i++) { double w = people[at[i]]; all += w; for (int h = 0; h < 24; h++) { int v = m[24 * (size_t)i + h]; s[h][0] += w * (v < 1440 ? v : 1440); s[h][1] += w * (v <= 45); s[h][2] += w * (v <= 120); s[h][3] += w * gravity[v]; } }
        for (int h = 0; h < 24; h++) for (int k = 0; k < 4; k++) s[h][k] /= all; fwrite(s, 8, 96, out); }
    fclose(out); fprintf(stderr, "%d tiles, %d destinations with residents, %.2f s each\n", done, n, (now_seconds() - began) / done); return 0;
}
