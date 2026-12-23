// rank_sample INPUT KIND TILES_FILE PLACES_FILE OUT FIRST STEP: one search TO each listed place, read at the listed tiles: u16 [place][tile][24]. TILES_FILE "all": every tile, nothing written, for the time only.
#include "engine/engine.c"
#include "trials/search/inputs.h"
int main(int c, char **a) {
    load_inputs(a[1], atoi(a[2])); static int32_t place[65536]; int count = 0, n = 0, e = 0, every = !strcmp(a[3], "all"); int32_t *at = malloc(4 * (size_t)tile_count); FILE *f = fopen(a[4], "r"), *out = fopen(a[5], "wb"); while (fscanf(f, "%d", place + count) == 1) count++;
    if (every) for (; n < tile_count; n++) at[n] = n; else { f = fopen(a[3], "r"); while (fscanf(f, "%d", at + n) == 1) n++; }
    int32_t entries = access_offsets[tile_count], *off = malloc(4 * (size_t)(n + 1)), *st = malloc(4 * (size_t)entries), *se = malloc(4 * (size_t)entries), *dw = malloc(4 * (size_t)n);
    for (int i = 0; i < n; i++) { off[i] = e; for (int k = access_offsets[at[i]]; k < access_offsets[at[i] + 1]; k++) { st[e] = access_stations[k]; se[e++] = access_seconds[k]; } } off[n] = e; uint16_t *m = malloc(48 * (size_t)n); double began = now_seconds(); int done = 0;
    for (int p = atoi(a[6]); p < count; p += atoi(a[7]), done++) { int t = place[p], g = access_offsets[t]; if (scan(0, access_offsets[t + 1] - g, access_stations + g, access_seconds + g, 1) < 0) stop("scan", "");
        walk_straight(t); for (int i = 0; i < n; i++) dw[i] = direct_walk[at[i]]; evaluate_tiles(n, off, st, se, dw, 0, m); if (!every) fwrite(m, 48, n, out); }
    fclose(out); fprintf(stderr, "%d places, %d tiles, %.2f s each\n", done, n, (now_seconds() - began) / done); return 0;
}
