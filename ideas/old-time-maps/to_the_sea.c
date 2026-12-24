// Average travel time from every tile to the nearest coast (in time), Monday to Thursday, 6 to 20 h of the place's own clock, morning and evening double, waiting included.
//   to_the_sea INPUTS COAST.i32 KM.f32 OUT [CLOCK.i8 [TILE ...]]     CLOCK: hours each tile's clock is ahead of the inputs' clock; TILES: print where each of them reaches the sea
// per tile float32 minutes (1440 = not within a day); COAST = tiles by the sea, KM = distance of every tile from the coast
#include "../../engine/engine.c"
#include "inputs.h"
static void *whole(const char *path, int *count) { FILE *f = fopen(path, "rb"); if (!f) { perror(path); exit(1); } fseek(f, 0, SEEK_END); *count = (int)(ftell(f) / 4); rewind(f); void *a = malloc(4 * (size_t)*count); if (fread(a, 4, *count, f) != (size_t)*count) exit(1); fclose(f); return a; }
int main(int argc, char **argv) {
    if (argc < 5) return 1; load_inputs(argv[1], 0); int coasts, n, stops = 0; int32_t *c = whole(argv[2], &coasts); float *km = whole(argv[3], &n);
    int32_t *walk = malloc(4 * (size_t)station_count), *station = malloc(4 * (size_t)station_count), *seconds = malloc(4 * (size_t)station_count); for (int i = 0; i < station_count; i++) walk[i] = 1 << 30;
    for (int i = 0; i < coasts; i++) for (int a = access_offsets[c[i]]; a < access_offsets[c[i] + 1]; a++) if (access_seconds[a] < walk[access_stations[a]]) walk[access_stations[a]] = access_seconds[a];
    for (int i = 0; i < station_count; i++) if (walk[i] <= 1800) { station[stops] = i; seconds[stops++] = walk[i]; }
    int8_t *clock = calloc(tile_count, 1); if (argc > 5) { FILE *f = fopen(argv[5], "rb"); if (!f || fread(clock, 1, tile_count, f) != (size_t)tile_count) return 3; fclose(f); }
    printf("%d stops within half an hour's walk of the sea\n", stops); if (scan(0, stops, station, seconds, 1) < 0) return 2; FILE *out = fopen(argv[4], "wb");
    for (int32_t e = 0; e < tile_count; e++) {
        int32_t t[SAMPLES_PER_DAY], foot = km[e] * 1.3 / 4.8 * 3600; uint16_t m[24]; for (int k = 0; k < SAMPLES_PER_DAY; k++) t[k] = foot < 7200 ? foot : 86400;
        for (int a = access_offsets[e]; a < access_offsets[e + 1]; a++) sample_through_station(access_stations[a], access_seconds[a], t);
        hourly_means(t, m); double sum = 0; for (int h = 6; h < 20; h++) sum += m[(h - clock[e] + 24) % 24] * (h < 10 || h > 15 ? .1 : .2 / 6); float r = (float)sum; fwrite(&r, 4, 1, out);
    }
    fclose(out);
    for (int g = 6; g < argc; g++) {        // which stop by the sea is reached first, for every fifth minute of the day
        int32_t s = atoi(argv[g]), first = access_offsets[s], best[SAMPLES_PER_DAY], by[SAMPLES_PER_DAY], t[SAMPLES_PER_DAY]; for (int k = 0; k < SAMPLES_PER_DAY; k++) best[k] = 86400, by[k] = -1;
        if (scan(1, access_offsets[s + 1] - first, access_stations + first, access_seconds + first, 1) < 0) return 2;
        for (int i = 0; i < stops; i++) { for (int k = 0; k < SAMPLES_PER_DAY; k++) t[k] = 86400; sample_through_station(station[i], seconds[i], t); for (int k = 0; k < SAMPLES_PER_DAY; k++) if (t[k] < best[k]) best[k] = t[k], by[k] = station[i]; }
        printf("%d", s); int least = 86400; for (int k = 0; k < SAMPLES_PER_DAY; k++) if (best[k] < least) least = best[k]; printf(" shortest %d", least / 60);
        for (int round = 0; round < 4; round++) { int top = -1, count = 0; for (int k = 0; k < SAMPLES_PER_DAY; k++) if (by[k] >= 0) { int n = 0; for (int j = 0; j < SAMPLES_PER_DAY; j++) n += by[j] == by[k]; if (n > count) count = n, top = by[k]; }
            if (top < 0) break; int32_t c1 = -1; for (int i = 0; i < coasts && c1 < 0; i++) for (int a = access_offsets[c[i]]; a < access_offsets[c[i] + 1]; a++) if (access_stations[a] == top && access_seconds[a] == walk[top]) { c1 = c[i]; break; }
            printf(" | %d of 288 at %.3f,%.3f", count, c1 < 0 ? 0 : tile_latitude[c1] / 1e7, c1 < 0 ? 0 : tile_longitude[c1] / 1e7); for (int k = 0; k < SAMPLES_PER_DAY; k++) if (by[k] == top) by[k] = -1; }
        printf("\n"); fflush(stdout);
    }
    return 0;
}
