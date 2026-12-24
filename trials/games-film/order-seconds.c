// How soon is the picture right, in seconds? The step from the stops to the tiles, one core, every tile of the inputs.
//   order-seconds INPUTS KIND DIRECTION(0 to, 1 from) TILE,TILE,... HOURS GROUPS SUBSET NEW OLD HOUR      HOURS: from hours.c for the same tiles; NEW: number of the new place; OLD: how many of the others lend their detail; HOUR: -1 for the mean of 6 to 22
// Three ways: every block in turn; first picture (coarse tiles + kept detail), then every block in turn; the same, then the most doubtful blocks first.
// inputs.h, export_inputs.mjs: trials/search on the branch claude/research-search
#include "engine/engine.c"
#include "engine/walks.c"
#include "inputs.h"
#include <math.h>
static int colour(float m) { static const float B[] = { 15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080 }; int f = 0; while (f < 14 && m >= B[f]) f++; return f; }
static float to_border(float m) { static const float B[] = { 15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080 }; float d = 1e9f; for (int i = 0; i < 14; i++) { const float x = fabsf(m - B[i]); if (x < d) d = x; } return d; }
static float *score; static int falling(const void *a, const void *b) { const float x = score[*(const int32_t *)a], y = score[*(const int32_t *)b]; return (x < y) - (x > y); }
static float shown(const uint16_t *m, int hour) { if (hour >= 0) return m[hour]; int sum = 0; for (int h = 6; h < 22; h++) sum += m[h]; return sum / 16.f; }
static int rising(const void *a, const void *b) { const float x = *(const float *)a, y = *(const float *)b; return (x > y) - (x < y); }
static void *read_all(const char *name, size_t bytes, size_t skip) { FILE *f = fopen(name, "rb"); if (!f) stop("no file", name); void *d = malloc(bytes); fseek(f, (long)skip, SEEK_SET); if (fread(d, 1, bytes, f) != bytes) stop("short file", name); fclose(f); return d; }
int main(int n, char **a) {
    if (n < 11) return 1;
    load_inputs(a[1], atoi(a[2])); const int32_t direction = atoi(a[3]), N = tile_count; int32_t places[64]; const int count = parse_places(a[4], places, 64), new = atoi(a[8]), olds = atoi(a[9]), hour = atoi(a[10]);
    if (begin_walks(N, access_offsets[N])) stop("begin_walks", ""); for (int32_t f = 0; f < N; f += 16384) if (add_walks(N - f < 16384 ? N - f : 16384, access_offsets + f, access_stations, access_seconds)) stop("add_walks", "");
    FILE *g = fopen(a[7], "rb"); fseek(g, 0, SEEK_END); const int32_t cells = (int32_t)(ftell(g) / 4); fclose(g); int32_t *group = read_all(a[6], 4 * (size_t)N, 0), *subset = read_all(a[7], 4 * (size_t)cells, 0), most = 0;
    for (int32_t t = 0; t < N; t++) if (group[t] > most) most = group[t]; int32_t *at = malloc(4 * (size_t)(most + 1)); for (int32_t c = 0; c < cells; c++) at[group[subset[c]]] = c;
    // between two places, not timed: the detail that is kept and how much the old places disagree
    float *detail = malloc(4 * (size_t)N), *spread = malloc(4 * (size_t)N), *old = malloc(4 * (size_t)N * olds), *truth = malloc(4 * (size_t)N);
    for (int p = 0, k = 0; p < count && (k < olds || p <= new); p++) { if (p != new && k >= olds) continue; uint16_t *m = read_all(a[5], 48 * (size_t)N, 48 * (size_t)N * p); float *to = p == new ? truth : old + (size_t)N * k++; for (int32_t t = 0; t < N; t++) to[t] = shown(m + 24 * (size_t)t, hour); free(m); }
    for (int32_t t = 0; t < N; t++) { float v[64]; const int32_t s = subset[at[group[t]]]; for (int k = 0; k < olds; k++) v[k] = old[(size_t)N * k + t] - old[(size_t)N * k + s]; qsort(v, olds, 4, rising); detail[t] = olds & 1 ? v[olds / 2] : (v[olds / 2 - 1] + v[olds / 2]) / 2; spread[t] = olds > 2 ? v[olds - 1 - olds / 8] - v[olds / 8] : 4; }
    const int32_t blocks = walk_block_count, f = access_offsets[places[new]]; walk_straight(places[new]); int32_t *direct = malloc(4 * (size_t)cells), *order = malloc(4 * (size_t)blocks); for (int32_t c = 0; c < cells; c++) direct[c] = direct_walk[subset[c]];
    uint16_t *minutes = malloc(48 * (size_t)N), *rough = malloc(48 * (size_t)cells); float *first = malloc(4 * (size_t)N), *level = malloc(4 * (size_t)cells); double *done = malloc(8 * (size_t)blocks); score = malloc(4 * (size_t)blocks);
    double began = now_seconds(); if (scan(direction, access_offsets[places[new] + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", ""); printf("%s, place %d, %d old, hour %d: search %.2f s, %d blocks\n", direction ? "from" : "to", new, olds, hour, now_seconds() - began, blocks);
    static const char *names[] = { "every block in turn", "first picture, then in turn", "first picture, then by doubt" }; static const double goals[] = { .9, .95, .98, .99, .999 };
    for (int32_t t = 0; t < N; t++) minutes[24 * (size_t)t] = 1; evaluate_walks(N, 0, 0, direct_walk, minutes);      // warm up
    for (int way = 0; way < 3; way++) { double best_end = 1e9, coarse = 0, ready = 0; double *kept = malloc(8 * (size_t)blocks);
        for (int round = 0; round < 3; round++) { began = now_seconds(); double c1 = 0, r1 = 0; for (int32_t b = 0; b < blocks; b++) order[b] = b;
            if (way) { if (evaluate_walks(cells, subset, 0, direct, rough)) stop("evaluate_walks", ""); for (int32_t c = 0; c < cells; c++) level[c] = shown(rough + 24 * (size_t)c, hour); c1 = now_seconds() - began;
                for (int32_t t = 0; t < N; t++) first[t] = level[at[group[t]]] + detail[t];
                if (way == 2) { for (int32_t b = 0; b < blocks; b++) { const int32_t from = walk_blocks[b].first_tile, end = b + 1 < blocks ? walk_blocks[b + 1].first_tile : N; float s = 0; for (int32_t t = from; t < end; t++) s += expf(-to_border(first[t]) / (spread[t] / 2 + 1)); score[b] = s / (end - from); } qsort(order, blocks, 4, falling); }
                r1 = now_seconds() - began; }
            for (int32_t i = 0; i < blocks; i++) { const int32_t b = order[i], from = walk_blocks[b].first_tile, end = b + 1 < blocks ? walk_blocks[b + 1].first_tile : N; if (evaluate_walks(end - from, 0, from, direct_walk + from, minutes + 24 * (size_t)from)) stop("evaluate_walks", ""); done[i] = now_seconds() - began; }
            if (done[blocks - 1] < best_end) { best_end = done[blocks - 1]; coarse = c1; ready = r1; memcpy(kept, done, 8 * (size_t)blocks); } }
        int64_t all = 0, right = 0; for (int32_t t = 0; t < N; t++) if (truth[t] < 600) { all++; if (way) right += colour(first[t]) == colour(truth[t]); }
        printf("  %-30s", names[way]); if (way) printf("coarse ready %.3f s, picture %.3f s: %.1f%% right; ", coarse, ready, 100. * right / all); int goal = 0; while (goal < 5 && right >= goals[goal] * all) printf("%.1f%% at %.2f  ", 100 * goals[goal++], ready);
        for (int32_t i = 0; i < blocks; i++) { const int32_t b = order[i], from = walk_blocks[b].first_tile, end = b + 1 < blocks ? walk_blocks[b + 1].first_tile : N; for (int32_t t = from; t < end; t++) if (truth[t] < 600 && !(way && colour(first[t]) == colour(truth[t]))) right++; while (goal < 5 && right >= goals[goal] * all) printf("%.1f%% at %.2f  ", 100 * goals[goal++], kept[i]); }
        printf("all at %.2f s\n", best_end); free(kept); }
    return 0; }
