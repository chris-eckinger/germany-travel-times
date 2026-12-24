// The shortest trip of the day from station to station, changes included, as old timetables gave it: the walks at both ends count nothing.
//   stations INPUTS STARTS.i32 ENDS.i32 OUT     per start one float32 of minutes per end (moments every 5 minutes, so up to 5 minutes too long)
// A station is every stop within 12 minutes' walk more than the nearest one, from the tile next to it.
#include "../../engine/engine.c"
#include "inputs.h"
static int32_t *whole(const char *path, int *count) { FILE *f = fopen(path, "rb"); if (!f) { perror(path); exit(1); } fseek(f, 0, SEEK_END); *count = (int)(ftell(f) / 4); rewind(f); int32_t *a = malloc(4 * (size_t)*count); if (fread(a, 4, *count, f) != (size_t)*count) exit(1); fclose(f); return a; }
static int near(int32_t tile, int32_t *stations) { int n = 0, least = 1 << 30; for (int a = access_offsets[tile]; a < access_offsets[tile + 1]; a++) if (access_seconds[a] < least) least = access_seconds[a];
    for (int a = access_offsets[tile]; a < access_offsets[tile + 1]; a++) if (access_seconds[a] <= least + 720 && n < 4096) stations[n++] = access_stations[a]; return n; }
int main(int argc, char **argv) {
    if (argc < 5) return 1; int starts, ends; load_inputs(argv[1], 0); int32_t *s = whole(argv[2], &starts), *e = whole(argv[3], &ends), list[4096]; static uint16_t none[4096]; FILE *out = fopen(argv[4], "wb");
    for (int i = 0; i < starts; i++) {
        if (scan(1, near(s[i], list), list, none, 1) < 0) return 2;
        for (int j = 0; j < ends; j++) {
            int32_t t[SAMPLES_PER_DAY], best = 86400; for (int k = 0; k < SAMPLES_PER_DAY; k++) t[k] = 86400;
            int n = near(e[j], list); for (int a = 0; a < n; a++) sample_through_station(list[a], 0, t);
            for (int k = 0; k < SAMPLES_PER_DAY; k++) if (t[k] < best) best = t[k];
            float r = best / 60.f; fwrite(&r, 4, 1, out);
        }
    }
    fclose(out); return 0;
}
