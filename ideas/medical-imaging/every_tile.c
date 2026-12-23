// every_tile INPUT WAY(0 to, 1 from; 0,3 and 1,3 on Sundays) OUT TILE...: the average "Overall" (6-9 twice, 10-15 once, 16-19 twice; the three parts of the day, as on the page) of EVERY tile, Monday-Thursday unless another kind of day follows the comma, in tenths of a minute: u16 [place][tile].
#include "engine/engine.c"
#include "trials/search/inputs.h"
int main(int c, char **a) {
    load_inputs(a[1], strchr(a[2], ',') ? atoi(strchr(a[2], ',') + 1) : 0); int way = atoi(a[2]); FILE *o = fopen(a[3], "wb"); uint16_t *m = malloc(48 * (size_t)tile_count), *v = malloc(2 * (size_t)tile_count);
    for (int p = 4; p < c; p++) { int t = atoi(a[p]), f = access_offsets[t]; if (scan(way, access_offsets[t + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", ""); walk_straight(t); evaluate_tiles(tile_count, access_offsets, access_stations, access_seconds, direct_walk, 0, m);
        for (int i = 0; i < tile_count; i++) { double s = 0; for (int h = 6; h < 20; h++) { int x = m[24 * (size_t)i + h]; s += (x < 1440 ? x : 1440) * (h < 10 || h > 15 ? 2 / 4. : 1 / 6.); } v[i] = (uint16_t)(s / 5 * 10 + .5); } fwrite(v, 2, tile_count, o); }
    fclose(o); return 0;
}
