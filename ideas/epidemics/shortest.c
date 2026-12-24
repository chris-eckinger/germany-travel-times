// The shortest trip of the day (Monday to Thursday, no waiting before it; moments every 5 minutes, so up to 5 minutes too long) and the average with waiting.
//   shortest INPUTS STARTS.i32 ENDS.i32 OUT     per start one pair of float32 minutes per end: shortest, average (6 to 20 h, morning and evening double)
#include "../../engine/engine.c"
#include "inputs.h"
static int32_t *whole(const char *path, int *count) { FILE *f = fopen(path, "rb"); if (!f) { perror(path); exit(1); } fseek(f, 0, SEEK_END); *count = (int)(ftell(f) / 4); rewind(f); int32_t *a = malloc(4 * (size_t)*count); if (fread(a, 4, *count, f) != (size_t)*count) exit(1); fclose(f); return a; }
int main(int argc, char **argv) {
    if (argc < 5) return 1; int starts, ends; load_inputs(argv[1], 0); int32_t *s = whole(argv[2], &starts), *e = whole(argv[3], &ends); FILE *out = fopen(argv[4], "wb");
    for (int i = 0; i < starts; i++) {
        int32_t first = access_offsets[s[i]]; if (scan(1, access_offsets[s[i] + 1] - first, access_stations + first, access_seconds + first, 1) < 0) return 2;
        for (int j = 0; j < ends; j++) {
            int32_t t[SAMPLES_PER_DAY], best = 86400; double sum = 0; uint16_t m[24]; for (int k = 0; k < SAMPLES_PER_DAY; k++) t[k] = 86400;
            for (int a = access_offsets[e[j]]; a < access_offsets[e[j] + 1]; a++) sample_through_station(access_stations[a], access_seconds[a], t);
            for (int k = 0; k < SAMPLES_PER_DAY; k++) if (t[k] < best) best = t[k];
            hourly_means(t, m); for (int h = 6; h < 20; h++) sum += m[h] * (h < 10 || h > 15 ? .1 : .2 / 6);
            float r[2] = {best / 60.f, (float)sum}; fwrite(r, 4, 2, out);
        }
    }
    fclose(out); return 0;
}
