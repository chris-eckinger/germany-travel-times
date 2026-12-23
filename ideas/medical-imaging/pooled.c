// pooled INPUT TILE...: would one test for a whole pool of neighbouring tiles do? Share of the tiles that lie in pools (consecutive tiles of the file, which lie side by side) with one single colour, Monday-Thursday, "Overall", both ways; and the tests needed: one per pool, plus one per tile in mixed pools.
#include "engine/engine.c"
#include "trials/search/inputs.h"
int main(int c, char **a) {
    static const int B[14] = { 15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080 }, SIZE[5] = { 8, 16, 32, 64, 128 }; load_inputs(a[1], 0); uint16_t *m = malloc(48 * (size_t)tile_count); uint8_t *k = malloc(tile_count);
    for (int way = 0; way < 2; way++) for (int p = 2; p < c; p++) { int t = atoi(a[p]), f = access_offsets[t]; if (scan(way, access_offsets[t + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", ""); walk_straight(t); evaluate_tiles(tile_count, access_offsets, access_stations, access_seconds, direct_walk, 0, m);
        for (int i = 0; i < tile_count; i++) { double s = 0, w = 0; for (int h = 6; h < 20; h++) { double g = h < 10 || h > 15 ? 2 : 1; int v = m[24 * (size_t)i + h]; s += g * (v < 1440 ? v : 1440); w += g; } s /= w; int b = 0; while (b < 14 && s >= B[b]) b++; k[i] = b; }
        printf("%s %d:", way ? "from" : "to", t); for (int z = 0; z < 5; z++) { int n = SIZE[z], same = 0, tests = 0; for (int i = 0; i < tile_count; i += n) { int e = i + n < tile_count ? i + n : tile_count, one = 1; for (int j = i + 1; j < e; j++) if (k[j] != k[i]) { one = 0; break; } same += one ? e - i : 0; tests += one ? 1 : 1 + e - i; } printf("  pools of %d: %.0f%% in one colour, %.0f%% of the tests", n, 100. * same / tile_count, 100. * tests / tile_count); } printf("\n"); }
    return 0;
}
