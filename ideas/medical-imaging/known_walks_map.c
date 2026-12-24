// known_walks_map INPUT WAY(0 to, 1 from) TILE...: what known_walks.py found, put on the map. For each place the average "Overall" (as in every_tile.c) of every tile twice: with the walk straight from door to door
// as it is (line x 1.33), and with that walk kept between what the known walks to shared stops allow. Prints per place what changes, and the largest changes. Monday-Thursday.
#include "engine/engine.c"
#include "trials/search/inputs.h"
static const double E[15] = { 15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1439.99 };
static int step(double v) { int s = 0; while (s < 15 && E[s] < v) s++; return s; }
static void overall(const uint16_t *m, float *v) { for (int i = 0; i < tile_count; i++) { double s = 0; for (int h = 6; h < 20; h++) { int x = m[24 * (size_t)i + h]; s += (x < 1440 ? x : 1440) * (h < 10 || h > 15 ? 2 / 4. : 1 / 6.); } v[i] = s / 5; } }
int main(int c, char **a) {
    load_inputs(a[1], 0); int way = atoi(a[2]); uint16_t *m = malloc(48 * (size_t)tile_count); float *old = malloc(4 * (size_t)tile_count), *new = malloc(4 * (size_t)tile_count);
    int32_t stops = 0; for (int32_t i = 0; i < access_offsets[tile_count]; i++) if (access_stations[i] >= stops) stops = access_stations[i] + 1; int32_t *mine = malloc(4 * (size_t)stops);
    printf("place,near,walked_near,with_shared,longer,shorter,changed_1,changed_5,colour_near,colour_all,slower_max,tile,quicker_max,tile\n");
    for (int p = 3; p < c; p++) {
        int t = atoi(a[p]), f = access_offsets[t], n = access_offsets[t + 1] - f; if (scan(way, n, access_stations + f, access_seconds + f, 1) < 0) stop("scan", ""); walk_straight(t);
        evaluate_tiles(tile_count, access_offsets, access_stations, access_seconds, direct_walk, 0, m); overall(m, old);
        for (int32_t s = 0; s < stops; s++) mine[s] = -1; for (int i = 0; i < n; i++) mine[access_stations[f + i]] = access_seconds[f + i];
        int near = 0, walked = 0, shared = 0, longer = 0, shorter = 0, one = 0, five = 0, colour = 0, all = 0, worst = 0, best = 0; char *is_near = calloc(tile_count, 1);
        for (int i = 0; i < tile_count; i++) {
            int line = direct_walk[i]; if (line <= 3600) { is_near[i] = 1; near++; if (old[i] * 60 >= line - 30) walked++; } if (i == t || line >= NEVER) continue;
            int low = 0, high = NEVER; for (int32_t e = access_offsets[i]; e < access_offsets[i + 1]; e++) { int w = mine[access_stations[e]]; if (w < 0) continue; int s = access_seconds[e], d = s > w ? s - w : w - s; if (d > low) low = d; if (s + w < high) high = s + w; }
            if (high == NEVER) continue; if (is_near[i]) shared++; int now = line < low ? low : line > high ? high : line; if (is_near[i]) { longer += now > line + 30; shorter += now < line - 30; } direct_walk[i] = now;
        }
        evaluate_tiles(tile_count, access_offsets, access_stations, access_seconds, direct_walk, 0, m); overall(m, new);
        for (int i = 0; i < tile_count; i++) { float d = new[i] - old[i]; one += fabsf(d) >= 1; five += fabsf(d) >= 5; if (step(new[i]) != step(old[i])) { all++; colour += is_near[i]; } if (d > new[worst] - old[worst]) worst = i; if (d < new[best] - old[best]) best = i; }
        printf("%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%.1f,%d,%.1f,%d\n", t, near, walked, shared, longer, shorter, one, five, colour, all, new[worst] - old[worst], worst, new[best] - old[best], best); fflush(stdout); free(is_near);
    }
    return 0;
}
