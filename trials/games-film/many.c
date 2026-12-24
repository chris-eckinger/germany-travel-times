// inputs.h, export_inputs.mjs: trials/search on the branch claude/research-search
// Mean of the hours 6 to 22 for every tile and place, and the time of the step from stops to tiles.
//   many INPUTS KIND DIRECTION(0 to, 1 from) TILE,TILE,... OUTPUT [SUBSET]      SUBSET: int32 tile numbers; only these tiles are worked out
#include "engine/engine.c"
#include "engine/walks.c"
#include "inputs.h"
int main(int n, char **a) {
    load_inputs(a[1], atoi(a[2])); const int32_t direction = atoi(a[3]); int32_t places[64]; const int count = parse_places(a[4], places, 64);
    const int32_t *all_offsets = access_offsets, *all_stations = access_stations, *all_seconds = access_seconds; const int32_t all = tile_count;
    int32_t used = all, *chosen = 0;
    if (n > 6) { FILE *f = fopen(a[6], "rb"); chosen = malloc(4 * (size_t)all); used = (int32_t)fread(chosen, 4, all, f); fclose(f); }
    int32_t *offsets = malloc(4 * (size_t)(used + 1)), *stations = malloc(4 * (size_t)all_offsets[all]), *seconds = malloc(4 * (size_t)all_offsets[all]), at = 0;
    for (int32_t i = 0; i < used; i++) { const int32_t t = chosen ? chosen[i] : i; offsets[i] = at; for (int32_t e = all_offsets[t]; e < all_offsets[t + 1]; e++) { stations[at] = all_stations[e]; seconds[at++] = all_seconds[e]; } } offsets[used] = at;
    if (begin_walks(used, at)) stop("begin_walks", ""); for (int32_t from = 0; from < used; from += 16384) if (add_walks(used - from < 16384 ? used - from : 16384, offsets + from, stations, seconds)) stop("add_walks", "");
    uint16_t *minutes = malloc(48 * (size_t)used); int32_t *direct = malloc(4 * (size_t)used); float *mean = malloc(4 * (size_t)used); FILE *out = fopen(a[5], "wb"); double search = 0, tiles = 0, rest = 1e9;
    for (int p = 0; p < count; p++) { const int32_t first = all_offsets[places[p]], length = all_offsets[places[p] + 1] - first; walk_straight(places[p]); for (int32_t i = 0; i < used; i++) direct[i] = direct_walk[chosen ? chosen[i] : i];
        double t = now_seconds(); if (scan(direction, length, all_stations + first, all_seconds + first, 1) < 0) stop("scan", ""); search += now_seconds() - t;
        t = now_seconds(); if (evaluate_walks(used, 0, 0, direct, minutes)) stop("evaluate_walks", ""); t = now_seconds() - t; tiles += t; if (t < rest) rest = t;
        for (int32_t i = 0; i < used; i++) { int sum = 0; for (int h = 6; h < 22; h++) sum += minutes[24 * (size_t)i + h]; mean[i] = sum / 16.f; } fwrite(mean, 4, used, out); }
    fclose(out); printf("%s %d tiles, %d places: search %.3f s each, tiles %.3f s each (fastest %.3f)\n", direction ? "from" : "to", used, count, search / count, tiles / count, rest); return 0; }
