// A weekend together: for each city, when it reaches every sampled tile on Friday evening or Saturday, and when it must leave on Sunday to be home in time.
//   weekend DUMP TILES.i32 CITIES.i32 OUT PROCESSES     DUMP: dump.mjs (prototype/always-on, branch claude/always-on-timetables) with base,weekday,friday,saturday,sunday
//   clang -O3 -w -o weekend weekend.c     beside engine_wide.c (wide_engine.py) and common.h of the same folder
// Writes per city and sampled tile: OUT.friday (arrival, seconds after Friday 0:00, leaving at 12, 14, 16, 17, 18 h), OUT.saturday (after Saturday 0:00, leaving at 6, 7, 8, 9 h),
// OUT.sunday (latest departure after Sunday 0:00 to be home by 20, 22, 24 h; -1 = not possible),
// OUT.leave (latest departure from the city on Friday to arrive by Friday 20, 22, 24 h; -1 = not possible), OUT.from, OUT.back (24 hourly minutes: from the city on Friday, to it on Sunday), OUT.usual (from, Monday to Thursday).
#include "engine_wide.c"
#include "common.h"
#include <math.h>
#include <sys/wait.h>
#include <unistd.h>
static const char *base; static uint32_t *own; static int32_t *near_station; static uint16_t *near_seconds; static int32_t *latitude, *longitude;
static int32_t days_of(const char *a, const char *b, const char *c) {
    const char *names[3] = {a, b, c}; int32_t table[3];
    for (int d = 0; d < 3; d++) {
        int same = 0; while (same < d && strcmp(names[same], names[d])) same++; if (same < d) { table[d] = table[same]; continue; }
        char folder[600]; snprintf(folder, 600, "%s/%s", base, names[d]); Day x = load_day(folder); table[d] = begin_table((int32_t)x.trips, (int32_t)x.hops);
        if (table[d] < 0 || finish_table(table[d], x.first, x.start, x.th, x.mode, x.arr, x.ride, x.dwell, x.flags, x.nmis, x.mh, x.ms, x.nlr, x.lrh, x.lrs, x.nld, x.ldh, x.lds, 0, CLOCK_LIMIT) < 0) { fprintf(stderr, "table\n"); exit(1); }
        void *s[] = {x.first, x.start, x.th, x.mode, x.arr, x.ride, x.dwell, x.flags, x.mh, x.ms, x.lrh, x.lrs, x.ldh, x.lds}; for (int i = 0; i < 14; i++) free(s[i]);
    }
    return choose_days(table[0], table[1], table[2]);
}
static int32_t direct(int32_t a, int32_t b) { double r = M_PI / 180e7, x = sin((latitude[a] - latitude[b]) * r / 2), y = sin((longitude[a] - longitude[b]) * r / 2), s = 12742017.6 * asin(sqrt(x * x + cos(latitude[a] * r) * cos(latitude[b] * r) * y * y)) * 1.33 / (4.8 / 3.6); return s < 14400 ? (int32_t)ceil(s) : NEVER; }   // walks up to four hours; open water is not looked at
static int32_t from_city(int32_t t, int32_t walk, int32_t leave) { int32_t best = walk < NEVER ? leave + walk : NEVER; for (uint32_t e = own[t]; e < own[t + 1]; e++) { int32_t a = earliest_arrival(near_station[e], leave); if (a < NEVER && a + near_seconds[e] < best) best = a + near_seconds[e]; } return best; }
static int32_t to_city(int32_t t, int32_t walk, int32_t leave) { int32_t best = walk < NEVER ? leave + walk : NEVER; for (uint32_t e = own[t]; e < own[t + 1]; e++) { int32_t a = earliest_arrival(near_station[e], leave + near_seconds[e]); if (a < best) best = a; } return best; }
int main(int argc, char **argv) {
    if (argc != 6) return 2; base = argv[1]; size_t n, cities, c, rows, tiles; int32_t *tile = rd("", argv[2] + 1, &n, 4), *city = rd("", argv[3] + 1, &cities, 4), processes = atoi(argv[5]);
    int32_t *o = rd(base, "fp_offsets.i4", &c, 4), *g = rd(base, "fp_targets.i4", 0, 4), *s = rd(base, "fp_seconds.i4", 0, 4), *cr = rd(base, "change_rows.i4", &rows, 16); uint8_t *ro = rd(base, "change_row.u1", 0, 1);
    own = rd(base, "tile_accessOffsets.Uint32Array", &tiles, 4); near_station = rd(base, "tile_accessStations.Int32Array", 0, 4); near_seconds = rd(base, "tile_accessSeconds.Uint16Array", 0, 2); latitude = rd(base, "tile_latitudeE7.Int32Array", 0, 4); longitude = rd(base, "tile_longitudeE7.Int32Array", 0, 4);
    static const char *sets[4][3] = {{"weekday", "friday", "saturday"}, {"friday", "saturday", "sunday"}, {"saturday", "sunday", "weekday"}, {"weekday", "weekday", "weekday"}}; static const char *names[4] = {"friday", "saturday", "sunday", "usual"};
    for (int set = 0; set < (getenv("FRIDAY_ONLY") ? 1 : 4); set++) { if (fork()) { int w; wait(&w); if (w) { fprintf(stderr, "failed\n"); return 1; } continue; }      // one process per kind of day gives its memory back
        if (set_stations((int32_t)c - 1, o, g, s) < 0 || set_change_times(ro, (int32_t)rows, cr) < 0 || days_of(sets[set][0], sets[set][1], sets[set][2]) < 0) { fprintf(stderr, "engine\n"); exit(1); }
        int part = 0; for (int p = 1; p < processes; p++) if (!fork()) { part = p; break; }
        size_t entries = 0; int32_t *off = malloc(4 * (n + 1)), *walk = malloc(4 * n), *st, *se; for (size_t i = 0; i < n; i++) { off[i] = entries; entries += own[tile[i] + 1] - own[tile[i]]; } off[n] = entries; st = malloc(4 * entries); se = malloc(4 * entries);
        for (size_t i = 0, k = 0; i < n; i++) for (uint32_t e = own[tile[i]]; e < own[tile[i] + 1]; e++, k++) { st[k] = near_station[e]; se[k] = near_seconds[e]; }
        uint16_t *minutes = malloc(48 * n); int32_t *line = malloc(20 * n); char name[700]; int columns = set == 0 ? 5 : set == 1 ? 4 : 3;
        for (size_t h = part; h < cities; h += processes) {
            uint32_t f = own[city[h]], m = own[city[h] + 1] - f; int32_t *a = malloc(4 * m); for (uint32_t i = 0; i < m; i++) a[i] = near_seconds[f + i];
            if (scan(set != 2, m, near_station + f, a, 1) < 0) { fprintf(stderr, "scan\n"); exit(1); } free(a); for (size_t i = 0; i < n; i++) walk[i] = direct(tile[i], city[h]);
            if (set != 1) { evaluate_tiles(n, off, st, se, walk, 0, minutes); snprintf(name, 700, "%s.%s.%zu", argv[4], set == 0 ? "from" : set == 2 ? "back" : "usual", h); FILE *q = fopen(name, "wb"); fwrite(minutes, 48, n, q); fclose(q); }
            if (set == 3) continue;
            static const int friday[5] = {12, 14, 16, 17, 18}, saturday[4] = {6, 7, 8, 9}, home[3] = {20, 22, 24};
            for (size_t i = 0; i < n; i++) for (int k = 0; k < columns; k++) {
                int32_t v; if (set < 2) v = from_city(tile[i], walk[i], 3600 * (set ? saturday[k] : friday[k]));
                else { int32_t low = -1, high = 3600 * home[k]; while (low < high) { int32_t mid = low + (high - low + 1) / 2; if (to_city(tile[i], walk[i], mid) <= 3600 * home[k]) low = mid; else high = mid - 1; } v = low; }
                line[columns * i + k] = v;
            }
            if (set == 0) {
                int32_t *late = malloc(12 * n); for (size_t i = 0; i < n; i++) for (int k = 0; k < 3; k++) { int32_t low = -1, high = 3600 * home[k]; while (low < high) { int32_t mid = low + (high - low + 1) / 2; if (from_city(tile[i], walk[i], mid) <= 3600 * home[k]) low = mid; else high = mid - 1; } late[3 * i + k] = low; }
                snprintf(name, 700, "%s.leave.%zu", argv[4], h); FILE *z = fopen(name, "wb"); fwrite(late, 12, n, z); fclose(z); free(late);
            }
            snprintf(name, 700, "%s.%s.%zu", argv[4], names[set], h); FILE *q = fopen(name, "wb"); fwrite(line, 4 * columns, n, q); fclose(q);
        }
        if (part) _exit(0); int bad = 0, w; while (wait(&w) > 0) bad |= w; exit(bad ? 1 : 0);
    }
    return 0;
}
