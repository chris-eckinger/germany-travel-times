// Packs one view of one list, reads it back, checks that both sides agree bit for bit, and measures against the exact means.
// Usage: measure TILES.raw EXACT.x32 to|from OUTPUT.bin [name=number ...]
//   TILES.raw: the mixed tiles as an uncompressed container; EXACT.x32: 16-bit means in 1/32 minutes, 24 per tile, and
//   behind them 24 per station named by the tiles (in rising number): the values of a tile 0 seconds from that station.
#include "listcodec.c"
#include <stdio.h>
#include <time.h>
static double now_seconds(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }
static uint8_t *read_file(const char *path) { FILE *f = fopen(path, "rb"); if (!f) { perror(path); exit(1); } fseek(f, 0, 2); long n = ftell(f); rewind(f); uint8_t *b = malloc(n + 16); if (fread(b, 1, n, f) != (size_t)n) exit(1); fclose(f); return b; }
static const void *stream(const uint8_t *b, const char *name, int *count) { uint32_t n; memcpy(&n, b + 12, 4); for (uint32_t e = 0; e < n; e++) { const uint8_t *a = b + 64 + 40 * e; uint32_t c, o; memcpy(&c, a + 28, 4); memcpy(&o, a + 32, 4); if (!strncmp((const char *)a, name, 24)) { if (count) *count = c; return b + o; } } exit(1); }
static int step_of(double v) { int s = 0; while (s < 14 && v >= BORDERS[s]) s++; return s; }
// The stations worth their place: those without which many tiles would be predicted clearly worse.
static void choose_stations(const Tiles *t, const float *value, uint8_t *keep, float worth) {
    float *gain = malloc(4 * (size_t)t->station_limit);
    for (int round = 0; round < 8; round++) {
        memset(gain, 0, 4 * (size_t)t->station_limit);
        for (int tile = 0; tile < t->tile_count; tile++) { float best[HOURS], second[HOURS]; int which[HOURS]; for (int h = 0; h < HOURS; h++) { best[h] = second[h] = 1e9f; which[h] = 0; }
            for (int e = t->offsets[tile]; e < t->offsets[tile + 1]; e++) { const int s = t->stations[e]; if (!keep[s]) continue; const float walk = t->seconds[e] / 60.0f, *v = value + HOURS * (size_t)s; for (int h = 0; h < HOURS; h++) { const float x = v[h] + walk; const int first = x < best[h]; second[h] = first ? best[h] : x < second[h] ? x : second[h]; which[h] = first ? s : which[h]; best[h] = first ? x : best[h]; } }
            for (int h = 0; h < HOURS; h++) if (best[h] < 1e8f) gain[which[h]] += second[h] > 1e8f ? 6 : fminf(1.5f, (second[h] - best[h]) / (best[h] < 150 ? 3 : best[h] / 50)); }
        const float least = round >= 6 ? worth : worth * (round + 1) / 8;
        for (int s = 0; s < t->station_limit; s++) if (keep[s] && ((s * 2654435761u >> 20) & 1) == (uint32_t)(round & 1) && gain[s] < least) keep[s] = 0;
    }
    free(gain);
}
static void typical_courses(double matrix[HOURS][HOURS], Layer *layer) {       // the eigenvectors, the largest first (Jacobi)
    static double v[HOURS][HOURS]; memset(v, 0, sizeof v); for (int i = 0; i < HOURS; i++) v[i][i] = 1;
    for (int sweep = 0; sweep < 40; sweep++) for (int p = 0; p < HOURS; p++) for (int q = p + 1; q < HOURS; q++) { if (fabs(matrix[p][q]) < 1e-9) continue; double t = (matrix[q][q] - matrix[p][p]) / (2 * matrix[p][q]); t = (t >= 0 ? 1 : -1) / (fabs(t) + sqrt(t * t + 1)); const double c = 1 / sqrt(t * t + 1), s = t * c;
        for (int k = 0; k < HOURS; k++) { const double x = matrix[k][p], y = matrix[k][q]; matrix[k][p] = c * x - s * y; matrix[k][q] = s * x + c * y; } for (int k = 0; k < HOURS; k++) { const double x = matrix[p][k], y = matrix[q][k]; matrix[p][k] = c * x - s * y; matrix[q][k] = s * x + c * y; }
        for (int k = 0; k < HOURS; k++) { const double x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; } }
    char used[HOURS] = { 0 }; for (int i = 0; i < HOURS; i++) { int best = -1; for (int j = 0; j < HOURS; j++) if (!used[j] && (best < 0 || matrix[j][j] > matrix[best][best])) best = j; used[best] = 1; for (int h = 0; h < HOURS; h++) layer->course[i][h] = (float)v[h][best]; }
}
int main(int argc, char **argv) {
    float step = 1.35f, station_step = 1.4f, worth = 40; int limit = 0, one_round = 0;
    for (int i = 5; i < argc; i++) { char *at = strchr(argv[i], '='); const float v = atof(at + 1); *at = 0;
        if (!strcmp(argv[i], "step")) step = v; else if (!strcmp(argv[i], "sstep")) station_step = v; else if (!strcmp(argv[i], "worth")) worth = v; else if (!strcmp(argv[i], "price")) rounding.price_tiles = v; else if (!strcmp(argv[i], "sprice")) rounding.price_stations = v;
        else if (!strcmp(argv[i], "far")) rounding.far = v; else if (!strcmp(argv[i], "near")) rounding.near = v; else if (!strcmp(argv[i], "dayparts")) rounding.dayparts = v; else if (!strcmp(argv[i], "largest")) rounding.largest = v; else if (!strcmp(argv[i], "tiles")) limit = v; else if (!strcmp(argv[i], "one_round")) one_round = v; else exit(2); }
    const uint8_t *b = read_file(argv[1]); int all; Tiles t; t.offsets = stream(b, "access_offsets", &all); all--; t.tile_count = limit ? limit : all; t.stations = stream(b, "access_stations", 0); t.seconds = stream(b, "access_seconds", 0); t.latitude = stream(b, "latitude_e7", 0); t.longitude = stream(b, "longitude_e7", 0); t.station_limit = 0;
    const uint32_t *high = stream(b, "h3_high", 0), *low = stream(b, "h3_low", 0); uint8_t *round = calloc(all, 1); int coarse = 0; t.round = round;
    for (int i = 0; i < all; i++) { round[i] = one_round ? 0 : (high[i] >> 20 & 15) == 9 && (low[i] >> 18 & 7) != 0; coarse += !round[i]; }   // round 0: the coarse tiles and the middle children
    for (int e = 0; e < t.offsets[all]; e++) if (t.stations[e] >= t.station_limit) t.station_limit = t.stations[e] + 1;
    const uint16_t *x = (const uint16_t *)read_file(argv[2]); const int to = !strcmp(argv[3], "to"); const size_t values = (size_t)t.tile_count * HOURS;
    float *exact = malloc(4 * values), *station = calloc((size_t)t.station_limit * HOURS, 4); uint8_t *named = calloc(t.station_limit, 1); for (size_t i = 0; i < values; i++) exact[i] = x[i] / 32.0f;
    for (int e = 0; e < t.offsets[all]; e++) named[t.stations[e]] = 1;
    size_t at = (size_t)all * HOURS; for (int s = 0; s < t.station_limit; s++) if (named[s]) for (int h = 0; h < HOURS; h++) station[(size_t)s * HOURS + h] = x[at++] / 32.0f;
    double started = now_seconds(); choose_stations(&t, station, named, worth); make_scale();
    uint8_t *file = malloc(1 << 25); uint16_t *made = malloc(2 * values), *back = malloc(2 * values); static double seen[2][HOURS][HOURS];
    for (int k = 0; k < HOURS; k++) for (int h = 0; h < HOURS; h++) stations_layer.course[k][h] = tiles_layer.course[k][h] = (float)(sqrt((k ? 2 : 1) / 24.0) * cos(M_PI * (h + 0.5) * k / 24));
    for (int pass = 0; pass < 2; pass++) {
        if (pass) { typical_courses(seen[1], &stations_layer); typical_courses(seen[0], &tiles_layer); }
        for (int i = 0; i < HOURS * HOURS; i++) { file[i] = (uint8_t)(int8_t)lrintf(stations_layer.course[0][i] * 127); file[576 + i] = (uint8_t)(int8_t)lrintf(tiles_layer.course[0][i] * 127); stations_layer.course[0][i] = (int8_t)file[i] * (1.0f / 127); tiles_layer.course[0][i] = (int8_t)file[576 + i] * (1.0f / 127); }
        stations_layer.step = station_step; tiles_layer.step = step; memcpy(file + 1152, &station_step, 4); memcpy(file + 1156, &step, 4);
        layer_start(&stations_layer); layer_start(&tiles_layer); rounding.collect = pass ? 0 : seen; encoder_start(file + HEAD);
        if (run(1, &t, to, &stations_layer, &tiles_layer, exact, station, named, made)) return 1;
        for (int i = 0; i < 5; i++) shift_low();
    }
    const size_t size = HEAD + coded_at; const double packed = now_seconds(); const int answer = decode(file, size, to, t.tile_count, t.station_limit, t.offsets, t.stations, t.seconds, t.latitude, t.longitude, t.round, back); const double read = now_seconds();
    if (getenv("SUM")) { double q = 0; for (size_t i = 0; i < values; i++) q = fmod(q * 31 + back[i], 4294967291.0); printf("sum %.0f ", q); }
    const int same = !answer && !memcmp(made, back, 2 * values); FILE *out = fopen(argv[4], "wb"); fwrite(file, 1, size, out); fclose(out);
    if (getenv("VALUES")) { FILE *v = fopen(getenv("VALUES"), "wb"); fwrite(back, 2, values, v); fclose(v); }
    int kept = 0; for (int s = 0; s < t.station_limit; s++) kept += named[s];
    double hour_same = 0, part_same[4] = { 0 }, shown = 0, error = 0, largest = 0, worst_part = 0, bias = 0, near = 0, near_error = 0; static const double share[4] = { 2 / 6., 1 / 6., 2 / 6., 1 / 6. };
    for (int tile = 0; tile < t.tile_count; tile++) { double a[4] = { 0 }, c[4] = { 0 }, va = 0, vc = 0; for (int h = 0; h < HOURS; h++) { const double v = exact[(size_t)tile * HOURS + h], r = back[(size_t)tile * HOURS + h] / 16.0, d = r - v; hour_same += step_of(v) == step_of(r); error += fabs(d); bias += d; if (fabs(d) > largest) largest = fabs(d); if (v < 120) near++, near_error += fabs(d); a[DAYPART[h]] += v; c[DAYPART[h]] += r; }
        for (int d = 0; d < 4; d++) { a[d] /= DAYPART_HOURS[d]; c[d] /= DAYPART_HOURS[d]; part_same[d] += step_of(a[d]) == step_of(c[d]); worst_part = fmax(worst_part, fabs(a[d] - c[d])); va += share[d] * a[d]; vc += share[d] * c[d]; } shown += step_of(va) == step_of(vc); }
    const double n = t.tile_count; printf("%s %zu B %s | stations %d | hours %.2f parts %.2f %.2f %.2f %.2f shown %.2f | off %.2f min (under 2 h %.2f), largest %.1f, daypart %.1f, bias %.3f | pack %.1f s read %.2f s | round 0: %d tiles, %zu B\n", strrchr(argv[2], '/') + 1, size, same ? "SAME" : "DIFFERENT", kept, 100 * hour_same / n / 24, 100 * part_same[0] / n, 100 * part_same[1] / n, 100 * part_same[2] / n, 100 * part_same[3] / n, 100 * shown / n, error / n / 24, near ? near_error / near : 0, largest, worst_part, bias / n / 24, packed - started, read - packed, coarse, round_0_bytes);
    return !same;
}
