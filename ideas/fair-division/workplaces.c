// Average minutes (6 to 20 h, morning and evening double) from many homes to many workplaces, with the page's engine and timetables.
//   workplaces INPUTS HOMES.i32 JOBS.i32 OUT PROCESSES     writes OUT.0, OUT.1 ...: per workplace (every PROCESSES-th) one float32 per home; Monday to Thursday
#include "../../engine/engine.c"
#include "inputs.h"
#include <sys/wait.h>
#include <unistd.h>
static int32_t *whole(const char *path, int *count) { FILE *f = fopen(path, "rb"); if (!f) { perror(path); exit(1); } fseek(f, 0, SEEK_END); *count = (int)(ftell(f) / 4); rewind(f); int32_t *a = malloc(4 * (size_t)*count); if (fread(a, 4, *count, f) != (size_t)*count) exit(1); fclose(f); return a; }
int main(int argc, char **argv) {
    (void)argc; int homes, jobs, parts = atoi(argv[5]), part = 0; load_inputs(argv[1], 0); int32_t *home = whole(argv[2], &homes), *job = whole(argv[3], &jobs);
    int32_t *own = malloc(4 * (size_t)(homes + 1)), entries = 0; for (int h = 0; h < homes; h++) { own[h] = entries; entries += access_offsets[home[h] + 1] - access_offsets[home[h]]; } own[homes] = entries;
    int32_t *st = malloc(4 * (size_t)entries), *se = malloc(4 * (size_t)entries), *walk = malloc(4 * (size_t)homes), k = 0;
    for (int h = 0; h < homes; h++) for (int e = access_offsets[home[h]]; e < access_offsets[home[h] + 1]; e++) { st[k] = access_stations[e]; se[k++] = access_seconds[e]; }
    for (int p = 1; p < parts; p++) if (!fork()) { part = p; break; }
    char name[1024]; snprintf(name, sizeof name, "%s.%d", argv[4], part); FILE *out = fopen(name, "wb"); uint16_t *m = malloc(48 * (size_t)homes); float *row = malloc(4 * (size_t)homes);
    for (int j = part; j < jobs; j += parts) {
        int32_t first = access_offsets[job[j]]; if (scan(0, access_offsets[job[j] + 1] - first, access_stations + first, access_seconds + first, 1) < 0) stop("scan", "");
        walk_straight(job[j]); for (int h = 0; h < homes; h++) walk[h] = direct_walk[home[h]];
        evaluate_tiles(homes, own, st, se, walk, 0, m);
        for (int h = 0; h < homes; h++) { double sum = 0; for (int hour = 6; hour < 20; hour++) sum += m[24 * h + hour] * (hour < 10 || hour > 15 ? .1 : .2 / 6); row[h] = (float)sum; }
        fwrite(row, 4, homes, out);
    }
    fclose(out); if (!part) while (wait(0) > 0); return 0;
}
