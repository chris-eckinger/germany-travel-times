// trial FILE PLACES HOUR_LEAST HOUR_SHARE PART_LEAST PART_SHARE [each]: packs the results in FILE (u16 [place][tile][24], from sample.c with blocks of
// neighbouring tiles), and compares every view with the exact one: bytes a tile, times, share in another colour, largest error in colour steps.
// Lists are judged two ways: "list": the places packed one by one and added up; "sums": the finished mean of the list packed once.
#include "shapes.h"
#include <math.h>
#include <stdio.h>
#include <time.h>
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }
static const float BORDER[15] = { 15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1439.99f };
static int colour(float v) { int c = 0; while (c < 15 && v > BORDER[c]) c++; return c; }
typedef struct { size_t tiles, other, two; int steps; float most; double sum; } Score;
static void judge(Score *s, const float *got, const float *truth, int n) {
    for (int t = 0; t < n; t++) { if (truth[t] >= NO_WAY && got[t] >= NO_WAY) continue;          // tiles without a connection are left out: they would flatter the share
        int d = abs(colour(got[t]) - colour(truth[t])); float e = fabsf(got[t] - truth[t]); s->tiles++; s->other += d > 0; s->two += d > 1; if (d > s->steps) s->steps = d; if (e > s->most) s->most = e; s->sum += e; }
}
static void exact(const float *hours, const float *share, int n, float *out) {
    for (int t = 0; t < n; t++) { float v = 0; int gap = 0; for (int h = 0; h < 24; h++) if (share[h] > 0) { v += share[h] * hours[24 * (size_t)t + h]; gap |= hours[24 * (size_t)t + h] >= NO_WAY; } out[t] = gap ? NO_WAY : v; }
}
static int pack(const float *hours, int n, const Limits *l, Packed *blocks, size_t *bytes, size_t *shapes) {
    int b = 0; for (int t = 0; t < n; b++) { t += pack_block(hours + 24 * (size_t)t, n - t < BLOCK - t % BLOCK ? n - t : BLOCK - t % BLOCK, l, blocks + b); *bytes += (size_t)bytes_of(blocks + b); *shapes += (size_t)blocks[b].shapes; } return b;
}
int main(int c, char **a) {
    FILE *f = fopen(a[1], "rb"); int places = atoi(a[2]); fseek(f, 0, SEEK_END); int n = (int)(ftell(f) / 48 / places); rewind(f);
    Limits l = { (float)atof(a[3]), (float)atof(a[4]), (float)atof(a[5]), (float)atof(a[6]) };
    uint16_t *raw = malloc(48 * (size_t)n * (size_t)places); if (fread(raw, 48 * (size_t)n, (size_t)places, f) != (size_t)places) return 1;
    enum { VIEWS = 29 }; static float share[VIEWS][24]; const char *name[5] = { "overall", "6-9", "10-15", "16-19", "night" };
    for (int h = 0; h < 24; h++) { int p = PART_OF[h]; share[0][h] = PART_WEIGHT[p] / PART_HOURS[p]; share[1 + p][h] = 1 / PART_HOURS[p]; share[5 + h][h] = 1; }
    float *hours = malloc(96 * (size_t)n), *sums = calloc((size_t)n * 24, 4), *got = malloc(4 * (size_t)n), *truth = malloc(4 * (size_t)n), *lists = calloc((size_t)n * VIEWS, 4); uint8_t *lack = calloc((size_t)n, 1);
    Packed *blocks = malloc(sizeof(Packed) * (size_t)(n / 255 + 100)); static Score one[VIEWS], list[VIEWS], sum[VIEWS]; size_t bytes = 0, shapes = 0, reached = 0; double packing = 0, reading = 0;
    for (int p = 0; p < places; p++) {
        const uint16_t *m = raw + (size_t)p * 24 * (size_t)n; size_t own = 0, before = shapes, with = 0;
        for (size_t i = 0; i < 24 * (size_t)n; i++) { hours[i] = m[i]; sums[i] += m[i] / (float)places; }
        for (int t = 0; t < n; t++) { int k = 0; for (int h = 0; h < 24; h++) k += m[24 * (size_t)t + h] < NO_WAY; with += k > 0; lack[t] |= k < 24; }
        double t0 = now(); int count = pack(hours, n, &l, blocks, &own, &shapes); packing += now() - t0; bytes += own; reached += with;
        for (int v = 0; v < VIEWS; v++) {
            t0 = now(); for (int b = 0, t = 0; b < count; t += blocks[b++].tiles) values_of(blocks + b, share[v], got + t); if (!v) reading += now() - t0;
            exact(hours, share[v], n, truth); judge(one + v, got, truth, n); for (int t = 0; t < n; t++) lists[(size_t)v * n + t] += got[t] / places;
        }
        if (c > 7) printf("  place %d: %.0f%% of the tiles with a connection, %.2f bytes a tile, %.2f per tile with a connection, %.0f shapes per 4096\n", p, 100. * with / n, (double)own / n, (double)own / with, 4096. * (shapes - before) / n);
    }
    // only the tiles every place reaches in every hour have a value in a list
    int kept = 0; for (int t = 0; t < n; t++) if (!lack[t]) { memmove(sums + 24 * (size_t)kept, sums + 24 * (size_t)t, 96); for (int v = 0; v < VIEWS; v++) lists[(size_t)v * n + kept] = lists[(size_t)v * n + t]; kept++; }
    size_t sum_bytes = 0, sum_shapes = 0; int count = kept ? pack(sums, kept, &l, blocks, &sum_bytes, &sum_shapes) : 0;
    for (int v = 0; v < VIEWS && kept; v++) { exact(sums, share[v], kept, truth); judge(list + v, lists + (size_t)v * n, truth, kept); for (int b = 0, t = 0; b < count; t += blocks[b++].tiles) values_of(blocks + b, share[v], got + t); judge(sum + v, got, truth, kept); }
    size_t all = (size_t)n * places;
    printf("%s limits %s %s %s %s: %.2f bytes a tile, %.2f per tile with a connection; packing %.0f ms, one view %.1f ms per million tiles; the list packed once %.2f bytes (%d tiles)\n", a[1], a[3], a[4], a[5], a[6], (double)bytes / all, (double)bytes / reached, packing / all * 1e9, reading / all * 1e9, kept ? (double)sum_bytes / kept : 0, kept);
    for (int v = 5; v < VIEWS; v++) { Score *s[3] = { one, list, sum }; for (int k = 0; k < 3; k++) if (v > 5) { Score *x = s[k] + 5, *y = s[k] + v; x->tiles += y->tiles; x->other += y->other; x->two += y->two; if (y->steps > x->steps) x->steps = y->steps; if (y->most > x->most) x->most = y->most; x->sum += y->sum; } }
    for (int v = 0; v < 6; v++) { printf("  %-9s", v < 5 ? name[v] : "one hour"); Score *s[3] = { one + v, list + v, sum + v }; const char *w[3] = { "one place", "list", "sums" };
        for (int k = 0; k < 3; k++) if (s[k]->tiles) printf(" | %s: other colour %.2f%%, 2+ steps %.4f%%, largest %d steps / %.1f min", w[k], 100. * s[k]->other / s[k]->tiles, 100. * s[k]->two / s[k]->tiles, s[k]->steps, s[k]->most); puts(""); }
    return 0;
}
