// Does the window that export.cpp wrote hold the same rides as today's search reads? check.c compares only within that window, so run this first.
// Uses nothing of window.h: it reads the dump by the rules of engine/engine.c (load_day) and engine/list_results.c (which clock times of which day are read).
// Usage: check_window <dump folder of prototype/always-on/dump.mjs> <kind 0-3> <ticket 0|1> <window file>        ends with 1 if they differ
// Build: clang -O2 -o check_window trials/regions/check_window.c
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#define DAY 86400
#define CLOCK_LIMIT 262144                      // as in engine/engine.c
static const char *KINDS[4] = {"weekday", "friday", "saturday", "sunday"}; static const int AROUND[4][3] = {{0, 0, 0}, {0, 1, 2}, {1, 2, 3}, {2, 3, 0}};
static void *load(const char *folder, const char *kind, const char *end, const char *name, size_t width, size_t *count) {
    char path[4096]; snprintf(path, sizeof path, "%s/%s%s/%s.%s", folder, kind, end, name, width == 4 ? "Int32Array" : width == 2 ? "Uint16Array" : "Uint8Array");
    FILE *f = fopen(path, "rb"); if (!f) { perror(path); exit(2); } fseek(f, 0, SEEK_END); const size_t bytes = ftell(f); rewind(f); void *all = malloc(bytes + 8);
    if (fread(all, 1, bytes, f) != bytes) { perror(path); exit(2); } fclose(f); *count = bytes / width; return all;
}
static uint64_t mix(uint64_t h, uint64_t x) { h = (h ^ x) * 0x9E3779B97F4A7C15ull; return h ^ h >> 29; }
static uint64_t ride_number(int32_t from, int32_t to, int32_t departure, int32_t arrival, int board, int alight, int mode) {
    return mix(mix(mix(mix(mix(1, (uint32_t)from), (uint32_t)to), (uint32_t)departure), (uint32_t)arrival), board | alight << 1 | mode << 2);
}
typedef struct { int32_t from, to, departure, arrival, seat, seat_behind, region; uint8_t board, alight, mode, shared; } Out;            // as in export.cpp
typedef struct { uint64_t number; int board, alight; int32_t departure; } Ride;
int main(int count, char **a) {
    if (count != 5) { fprintf(stderr, "usage: check_window <dump> <kind> <ticket> <window file>\n"); return 2; }
    size_t engine_rides = 0, beyond = 0, trips_with_beyond = 0, file_rides = 0; uint64_t engine_sum = 0, file_sum = 0;
    for (int copy = 0; copy < 3; copy++) {
        const char *day = KINDS[AROUND[atoi(a[2])][copy]]; const int32_t from_clock = copy == 0 ? DAY : 0, before = copy == 0 ? CLOCK_LIMIT : copy == 1 ? 2 * DAY : DAY, shift = (copy - 1) * DAY;
        size_t trips, hops, n, mismatches, rides_apart, dwells_apart;
        const int32_t *first = load(a[1], day, "", "trip_first_station", 4, &trips), *start = load(a[1], day, "", "trip_start_time", 4, &n), *to = load(a[1], day, "", "hop_arrival_station", 4, &hops);
        const uint16_t *steps = load(a[1], day, "", "trip_hops", 2, &n), *ride = load(a[1], day, "", "hop_ride", 2, &n), *dwell = load(a[1], day, "", "hop_dwell", 2, &n);
        const uint8_t *mode = load(a[1], day, "", "trip_mode", 1, &n), *flags = load(a[1], day, atoi(a[3]) ? "-ticket" : "", "hop_flags", 1, &n);
        const int32_t *mh = load(a[1], day, "", "mismatch_hop", 4, &mismatches), *ms = load(a[1], day, "", "mismatch_station", 4, &n), *rh = load(a[1], day, "", "long_ride_hop", 4, &rides_apart), *rs = load(a[1], day, "", "long_ride_seconds", 4, &n), *dh = load(a[1], day, "", "long_dwell_hop", 4, &dwells_apart), *ds = load(a[1], day, "", "long_dwell_seconds", 4, &n);
        static Ride trip[65536]; size_t hop = 0, m = 0, r = 0, d = 0;
        for (size_t t = 0; t < trips; t++) {
            int32_t clock = start[t], from = first[t]; int kept = 0;
            for (int step = 0; step < steps[t]; step++, hop++) {
                int32_t riding = ride[hop], standing = dwell[hop];
                if (r < rides_apart && rh[r] == (int32_t)hop) { if (riding == 65535) riding = rs[r]; r++; } if (d < dwells_apart && dh[d] == (int32_t)hop) { if (standing == 65535) standing = ds[d]; d++; }
                if (step) clock += standing; if (m < mismatches && mh[m] == (int32_t)hop) from = ms[m++];
                if (clock >= from_clock && clock < before) { const int board = flags[hop] & 1, alight = flags[hop] >> 1 & 1; trip[kept++] = (Ride){ride_number(from, to[hop], clock + shift, clock + shift + riding, board, alight, mode[t]), board, alight, clock + shift}; }
                clock += riding; from = to[hop];
            }
            // Only rides count that somebody can sit in: one may board here or earlier, and get off here or later. Rides after the window's 48 hours are of no use: every journey starts today and takes at most 24 hours.
            int last = -1; for (int i = 0; i < kept; i++) if (trip[i].alight && trip[i].departure < 2 * DAY) last = i;
            for (int i = 0, seated = 0; i <= last; i++) { seated |= trip[i].board; if (seated) { engine_rides++; engine_sum += trip[i].number; } }
            int late = 0; for (int i = 0; i < kept; i++) late += trip[i].departure >= 2 * DAY; beyond += late; trips_with_beyond += late > 0;
        }
        if (hop != hops) { fprintf(stderr, "%s: the files do not belong together\n", day); return 2; }
    }
    FILE *f = fopen(a[4], "rb"); if (!f) { perror(a[4]); return 2; } int32_t head[4]; if (fread(head, 4, 4, f) != 4) return 2;
    static Out part[65536]; for (size_t n; (n = fread(part, sizeof(Out), 65536, f)) > 0;) for (size_t i = 0; i < n; i++) { const Out *o = &part[i]; file_rides++; file_sum += ride_number(o->from, o->to, o->departure, o->arrival, o->board, o->alight, o->mode); }
    printf("today's search: %zu rides, window: %zu rides; %s (%zu rides of %zu trips leave after the window and are left out)\n", engine_rides, file_rides, engine_rides == file_rides && engine_sum == file_sum ? "the same" : "DIFFERENT", beyond, trips_with_beyond);
    return !(engine_rides == file_rides && engine_sum == file_sum);
}
