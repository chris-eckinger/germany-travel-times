// Packs one view of one list, reads it back, checks that both sides agree bit for bit, and measures against the exact means.
// Usage: measure TILES.raw EXACT.x32 to|from OUTPUT.bin [name=number ...]
//   TILES.raw: the mixed tiles as an uncompressed container; EXACT.x32: 16-bit means in 1/32 minutes, 24 per tile, and
//   behind them 24 per station named by the tiles (in rising number): the values of a tile 0 seconds from that station.
#include "../../engine/list_file_writer.h"
#include <stdio.h>
#include <time.h>
static double now_seconds(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }
static uint8_t *read_file(const char *path) { FILE *f = fopen(path, "rb"); if (!f) { perror(path); exit(1); } fseek(f, 0, 2); long n = ftell(f); rewind(f); uint8_t *b = malloc(n + 16); if (fread(b, 1, n, f) != (size_t)n) exit(1); fclose(f); return b; }
static const void *stream(const uint8_t *b, const char *name, int *count) { uint32_t n; memcpy(&n, b + 12, 4); for (uint32_t e = 0; e < n; e++) { const uint8_t *a = b + 64 + 40 * e; uint32_t c, o; memcpy(&c, a + 28, 4); memcpy(&o, a + 32, 4); if (!strncmp((const char *)a, name, 24)) { if (count) *count = c; return b + o; } } exit(1); }
static int step_of(double v) { int s = 0; while (s < 14 && v >= BORDERS[s]) s++; return s; }
int main(int argc, char **argv) {
    int limit = 0;
    for (int i = 5; i < argc; i++) { char *at = strchr(argv[i], '='); const float v = atof(at + 1); *at = 0;
        if (!strcmp(argv[i], "step")) fineness.tile_step = v; else if (!strcmp(argv[i], "sstep")) fineness.station_step = v; else if (!strcmp(argv[i], "worth")) fineness.worth = v; else if (!strcmp(argv[i], "price")) rounding.price_tiles = v; else if (!strcmp(argv[i], "sprice")) rounding.price_stations = v;
        else if (!strcmp(argv[i], "far")) rounding.far = v; else if (!strcmp(argv[i], "near")) rounding.near = v; else if (!strcmp(argv[i], "dayparts")) rounding.dayparts = v; else if (!strcmp(argv[i], "largest")) rounding.largest = v; else if (!strcmp(argv[i], "tiles")) limit = v; else exit(2); }
    const uint8_t *b = read_file(argv[1]); int all; Piece t; t.offsets = stream(b, "access_offsets", &all); all--; t.count = limit ? limit : all; t.stations = stream(b, "access_stations", 0); t.seconds = stream(b, "access_seconds", 0); t.latitude = stream(b, "latitude_e7", 0); t.longitude = stream(b, "longitude_e7", 0); int32_t station_limit = 0;
    const uint32_t *high = stream(b, "h3_high", 0), *low = stream(b, "h3_low", 0); uint8_t *round = calloc(all, 1); int coarse = 0; t.rounds = round;
    for (int i = 0; i < all; i++) { round[i] = (high[i] >> 20 & 15) == 9 && (low[i] >> 18 & 7) != 0; coarse += !round[i]; }   // round 0: the coarse tiles and the middle children
    for (int e = 0; e < t.offsets[all]; e++) if (t.stations[e] >= station_limit) station_limit = t.stations[e] + 1;
    const uint16_t *x = (const uint16_t *)read_file(argv[2]); const int to = !strcmp(argv[3], "to"); const size_t values = (size_t)t.count * HOURS;
    float *exact = malloc(4 * values), *station = calloc((size_t)station_limit * HOURS, 4); uint8_t *named = calloc(station_limit, 1); for (size_t i = 0; i < values; i++) exact[i] = x[i] / 32.0f;
    for (int e = 0; e < t.offsets[all]; e++) named[t.stations[e]] = 1;
    size_t at = (size_t)all * HOURS; for (int s = 0; s < station_limit; s++) if (named[s]) for (int h = 0; h < HOURS; h++) station[(size_t)s * HOURS + h] = x[at++] / 32.0f;
    uint8_t *file = malloc(1 << 25); uint16_t *made = malloc(2 * values), *back = calloc(values, 2);
    // made-up hours without a connection for two places, to test that part
    uint32_t gap_counts[2] = { 0, 0 }, gap_back[2], *gaps[4], *gaps_back[4]; for (int i = 0; i < 4; i++) { gaps[i] = malloc(4 * (size_t)t.count); gaps_back[i] = malloc(4 * (size_t)t.count); }
    for (int32_t i = 0; i < t.count; i++) if (i % 977 < 4 || (i > 5000 && i < 5100)) { gaps[0][gap_counts[0]] = i; gaps[2][gap_counts[0]++] = i % 3 ? 0xFFFFFF : 7; } gaps[1][0] = t.count - 1; gaps[3][0] = 1; gap_counts[1] = 1;
    double started = now_seconds(); const size_t size = write_list_file(to, &t, station_limit, exact, station, named, 2, gap_counts, gaps, gaps + 2, to ? "{\"direction\":\"to\",\"weightSum\":1,\"places\":[{},{}]}" : "{\"direction\":\"from\",\"weightSum\":1,\"places\":[{},{}]}", file, made); if (!size) return 1;
    const double packed = now_seconds(); int answer = read_list_file(file, size, to, t.count, &t, station_limit, 2, 10007, 2, gap_back, gaps_back, gaps_back + 2, back); const double read = now_seconds();
    if (getenv("SUM")) { double q = 0; for (size_t i = 0; i < values; i++) q = fmod(q * 31 + back[i], 4294967291.0); printf("sum %.0f ", q); }
    for (int p = 0; p < 2; p++) if (gap_counts[p] != gap_back[p] || memcmp(gaps[p], gaps_back[p], 4 * gap_counts[p]) || memcmp(gaps[p + 2], gaps_back[p + 2], 4 * gap_counts[p])) answer = 99;
    if (answer) printf("answer %d ", answer);
    const int same = !answer && !memcmp(made, back, 2 * values); FILE *out = fopen(argv[4], "wb"); fwrite(file, 1, size, out); fclose(out);
    if (getenv("VALUES")) { FILE *v = fopen(getenv("VALUES"), "wb"); fwrite(back, 2, values, v); fclose(v); }
    int kept = 0; for (int s = 0; s < station_limit; s++) kept += named[s];
    double hour_same = 0, part_same[4] = { 0 }, shown = 0, error = 0, largest = 0, worst_part = 0, bias = 0, near = 0, near_error = 0; static const double share[4] = { 2 / 6., 1 / 6., 2 / 6., 1 / 6. };
    for (int tile = 0; tile < t.count; tile++) { double a[4] = { 0 }, c[4] = { 0 }, va = 0, vc = 0; for (int h = 0; h < HOURS; h++) { const double v = exact[(size_t)tile * HOURS + h], r = back[(size_t)tile * HOURS + h] / 16.0, d = r - v; hour_same += step_of(v) == step_of(r); error += fabs(d); bias += d; if (fabs(d) > largest) largest = fabs(d); if (v < 120) near++, near_error += fabs(d); a[DAYPART[h]] += v; c[DAYPART[h]] += r; }
        for (int d = 0; d < 4; d++) { a[d] /= DAYPART_HOURS[d]; c[d] /= DAYPART_HOURS[d]; part_same[d] += step_of(a[d]) == step_of(c[d]); worst_part = fmax(worst_part, fabs(a[d] - c[d])); va += share[d] * a[d]; vc += share[d] * c[d]; } shown += step_of(va) == step_of(vc); }
    const double n = t.count; printf("%s %zu B %s | stations %d | hours %.2f parts %.2f %.2f %.2f %.2f shown %.2f | off %.2f min (under 2 h %.2f), largest %.1f, daypart %.1f, bias %.3f | pack %.1f s read %.2f s | round 0: %d tiles, %zu B\n", strrchr(argv[2], '/') + 1, size, same ? "SAME" : "DIFFERENT", kept, 100 * hour_same / n / 24, 100 * part_same[0] / n, 100 * part_same[1] / n, 100 * part_same[2] / n, 100 * part_same[3] / n, 100 * shown / n, error / n / 24, near ? near_error / near : 0, largest, worst_part, bias / n / 24, packed - started, read - packed, coarse, round_0_bytes);
    return !same;
}
