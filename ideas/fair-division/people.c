// People living within an hour (average of leaving 6 to 20 h, morning and evening double) of each home, Monday to Thursday, page's engine.
//   people INPUTS TILES.i32 RESIDENTS.u32 HOMES.i32 OUT PROCESSES     TILES: tile numbers of the inhabited tiles, RESIDENTS beside them. Writes OUT.0 ...: per home people within 30, 45, 60, 90 min (float32)
#include "../../engine/engine.c"
#include "inputs.h"
#include <sys/wait.h>
#include <unistd.h>
static int32_t *whole(const char *path, int *count) { FILE *f = fopen(path, "rb"); if (!f) { perror(path); exit(1); } fseek(f, 0, SEEK_END); *count = (int)(ftell(f) / 4); rewind(f); int32_t *a = malloc(4 * (size_t)*count); if (fread(a, 4, *count, f) != (size_t)*count) exit(1); fclose(f); return a; }
int main(int argc, char **argv) {
    (void)argc; int n, m2, homes, parts = atoi(argv[6]), part = 0; load_inputs(argv[1], 0); int32_t *tile = whole(argv[2], &n), *people = whole(argv[3], &m2), *home = whole(argv[4], &homes); if (n != m2) exit(1);
    int32_t *own = malloc(4 * (size_t)(n + 1)), entries = 0, k = 0; for (int t = 0; t < n; t++) { own[t] = entries; entries += access_offsets[tile[t] + 1] - access_offsets[tile[t]]; } own[n] = entries;
    int32_t *st = malloc(4 * (size_t)entries), *se = malloc(4 * (size_t)entries), *walk = malloc(4 * (size_t)n);
    for (int t = 0; t < n; t++) for (int e = access_offsets[tile[t]]; e < access_offsets[tile[t] + 1]; e++) { st[k] = access_stations[e]; se[k++] = access_seconds[e]; }
    for (int p = 1; p < parts; p++) if (!fork()) { part = p; break; }
    char name[1024]; snprintf(name, sizeof name, "%s.%d", argv[5], part); FILE *out = fopen(name, "wb"); uint16_t *m = malloc(48 * (size_t)n);
    for (int h = part; h < homes; h += parts) {
        int32_t first = access_offsets[home[h]]; if (scan(1, access_offsets[home[h] + 1] - first, access_stations + first, access_seconds + first, 1) < 0) stop("scan", "");
        walk_straight(home[h]); for (int t = 0; t < n; t++) walk[t] = direct_walk[tile[t]];
        evaluate_tiles(n, own, st, se, walk, 0, m); double sum[4] = {0};
        for (int t = 0; t < n; t++) { double a = 0; for (int hour = 6; hour < 20; hour++) a += m[24 * (size_t)t + hour] * (hour < 10 || hour > 15 ? .1 : .2 / 6); static const int limit[4] = {30, 45, 60, 90}; for (int l = 0; l < 4; l++) if (a <= limit[l]) sum[l] += people[t]; }
        float row[4] = {sum[0], sum[1], sum[2], sum[3]}; fwrite(row, 4, 4, out);
    }
    fclose(out); if (!part) while (wait(0) > 0); return 0;
}
