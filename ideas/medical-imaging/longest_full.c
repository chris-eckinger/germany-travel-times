// longest_full INPUT KIND DIRECTION OUT TILE ...  -> per tile the longest "overall" value of these places (float32)
#include "engine/engine.c"
#include "trials/search/inputs.h"
#include "engine/walks.c"
int main(int c, char **a) {
    load_inputs(a[1], atoi(a[2])); int dir = atoi(a[3]), n = tile_count; float *best = calloc(4, (size_t)n), W[24] = { 0 }; uint16_t *m = malloc(48 * (size_t)16384);
    if (begin_walks(n, access_offsets[n])) stop("begin_walks", "");
    int32_t *off = malloc(4 * 16385); for (int t = 0; t < n; t += 16384) { int q = n - t < 16384 ? n - t : 16384; for (int i = 0; i <= q; i++) off[i] = access_offsets[t + i] - access_offsets[t]; if (add_walks(q, off, access_stations + access_offsets[t], access_seconds + access_offsets[t])) stop("add_walks", ""); }
    for (int h = 6; h < 20; h++) W[h] = h < 10 || h > 15 ? .1f : .2f / 6;
    double began = now_seconds();
    for (int p = 5; p < c; p++) {
        int t = atoi(a[p]), f = access_offsets[t]; if (scan(dir, access_offsets[t + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", ""); walk_straight(t);
        for (int x = 0; x < n; x += 16384) { int q = n - x < 16384 ? n - x : 16384; if (evaluate_walks(q, 0, x, direct_walk + x, m)) stop("evaluate_walks", ""); for (int i = 0; i < q; i++) { float s = 0; for (int h = 6; h < 20; h++) s += W[h] * m[i * 24 + h]; if (s > best[x + i]) best[x + i] = s; } }
    }
    fprintf(stderr, "%d places %.1f s\n", c - 5, now_seconds() - began); FILE *o = fopen(a[4], "wb"); fwrite(best, 4, (size_t)n, o); fclose(o); return 0;
}
