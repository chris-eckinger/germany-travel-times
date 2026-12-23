// Shared by the programs of this folder: reads what export_inputs.mjs wrote and hands it to the engine included before this file.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
static double now_seconds(void) { struct timespec moment; clock_gettime(CLOCK_MONOTONIC, &moment); return moment.tv_sec + moment.tv_nsec * 1e-9; }
static void stop(const char *message, const char *detail) { fprintf(stderr, "%s %s\n", message, detail); exit(1); }
typedef struct { uint8_t *bytes; size_t size; char path[1024]; } Container;
static Container read_container(const char *folder, const char *name) {
    Container container; snprintf(container.path, sizeof container.path, "%s/%s", folder, name);
    FILE *file = fopen(container.path, "rb"); if (!file) { perror(container.path); exit(1); }
    fseek(file, 0, SEEK_END); container.size = (size_t)ftell(file); fseek(file, 0, SEEK_SET);
    container.bytes = malloc(container.size);
    if (!container.bytes || fread(container.bytes, 1, container.size, file) != container.size) stop("could not read", container.path);
    fclose(file); return container;
}
static const void *stream(const Container *container, const char *name, int32_t *count) {
    uint32_t streams; memcpy(&streams, container->bytes + 12, 4); *count = 0;
    for (uint32_t entry = 0; entry < streams; entry++) {
        const uint8_t *at = container->bytes + 64 + 40 * (size_t)entry; uint32_t elements, offset;
        if (strncmp((const char *)at, name, 24) != 0) continue;
        memcpy(&elements, at + 28, 4); memcpy(&offset, at + 32, 4); *count = (int32_t)elements; return container->bytes + offset;
    }
    return 0;
}
static int32_t tile_count; static const int32_t *tile_latitude, *tile_longitude, *access_offsets, *access_stations; static int32_t *access_seconds, *direct_walk;
static const char *KINDS[4] = { "weekday", "friday", "saturday", "sunday" };
static const int DAYS_OF[4][3] = { { 0, 0, 0 }, { 0, 1, 2 }, { 1, 2, 3 }, { 2, 3, 0 } };
static int32_t load_day(const char *folder, const char *kind, int32_t from, int32_t before) {
    char name[64]; snprintf(name, sizeof name, "%s.bin", kind); Container day = read_container(folder, name); int32_t trips, hops, count, mismatches, rides, dwells;
    const int32_t *first = stream(&day, "trip_first_station", &trips), *start = stream(&day, "trip_start_time", &count);
    const uint16_t *lengths = stream(&day, "trip_hops", &count); const uint8_t *modes = stream(&day, "trip_mode", &count); const int32_t *arrival = stream(&day, "hop_arrival_station", &hops);
    const uint16_t *ride = stream(&day, "hop_ride", &count), *dwell = stream(&day, "hop_dwell", &count); const uint8_t *flags = stream(&day, "hop_flags", &count);
    const int32_t *mh = stream(&day, "mismatch_hop", &mismatches), *ms = stream(&day, "mismatch_station", &count), *rh = stream(&day, "long_ride_hop", &rides), *rs = stream(&day, "long_ride_seconds", &count), *dh = stream(&day, "long_dwell_hop", &dwells), *ds = stream(&day, "long_dwell_seconds", &count);
    if (getenv("DT")) { int32_t c2; const uint8_t *dt = stream(&day, "trip_deutschlandticket", &c2); uint8_t *fl = (uint8_t *)flags; if (!dt) stop("no ticket", ""); for (int32_t t = 0, h = 0; t < trips; h += lengths[t++]) if (!dt[t]) memset(fl + h, 0, lengths[t]); }
    int32_t table = begin_table(trips, hops); if (table < 0) stop("begin_table failed", kind);
    int32_t kept = finish_table(table, first, start, lengths, modes, arrival, ride, dwell, flags, mismatches, mh, ms, rides, rh, rs, dwells, dh, ds, from, before);
    if (kept < 0) stop("finish_table failed", kind);
    fprintf(stderr, "%s: %d trips, %d of %d hops\n", kind, trips, kept, hops); free(day.bytes); return table;
}
static void load_inputs_unused_marker(void){}
static void load_inputs(const char *folder, int kind) {
    Container paths = read_container(folder, "footpaths.bin"), stations = read_container(folder, "stations.bin"), tiles = read_container(folder, "tiles.bin"); int32_t count, targets, numbers;
    const int32_t *offsets = stream(&paths, "footpath_offsets", &count); int32_t station_total = count - 1; const int32_t *target = stream(&paths, "footpath_targets", &targets); const uint16_t *walk = stream(&paths, "footpath_seconds", &targets);
    int32_t *seconds = malloc(4 * (size_t)targets); for (int32_t at = 0; at < targets; at++) seconds[at] = walk[at];
    if (set_stations(station_total, offsets, target, seconds) != 0) stop("set_stations", "");
    const uint8_t *rows = stream(&stations, "change_row", &count); const int32_t *change_rows = stream(&stations, "change_rows", &numbers);
    if (set_change_times(rows, numbers / 4, change_rows) != 0) stop("set_change_times", "");
    const int32_t from[3] = { DAY_SECONDS, 0, 0 }, before[3] = { CLOCK_LIMIT, 2 * DAY_SECONDS, DAY_SECONDS }; int32_t table[3];
    for (int day = 0; day < 3 && !getenv("TOM"); day++) {
        int earlier = -1, used = 0; for (int other = 0; other < 3; other++) if (DAYS_OF[kind][other] == DAYS_OF[kind][day]) { used++; if (other < day && earlier < 0) earlier = other; }
        table[day] = earlier >= 0 ? table[earlier] : load_day(folder, KINDS[DAYS_OF[kind][day]], used == 1 ? from[day] : 0, used == 1 ? before[day] : CLOCK_LIMIT);
    }
    if (getenv("TOM")) { int32_t cut[3] = { CLOCK_LIMIT, 2 * DAY_SECONDS, atoi(getenv("TOM")) * 3600 }; for (int d = 0; d < 3; d++) table[d] = load_day(folder, KINDS[DAYS_OF[kind][d]], from[d], cut[d]); }
    if (choose_days(table[0], table[1], table[2]) != 0) stop("choose_days", "");
    tile_latitude = stream(&tiles, "latitude_e7", &tile_count); tile_longitude = stream(&tiles, "longitude_e7", &count); access_offsets = stream(&tiles, "access_offsets", &count);
    int32_t entries; access_stations = stream(&tiles, "access_stations", &entries); const uint16_t *access = stream(&tiles, "access_seconds", &entries);
    access_seconds = malloc(4 * (size_t)entries); for (int32_t at = 0; at < entries; at++) access_seconds[at] = access[at];
    direct_walk = malloc(4 * (size_t)tile_count);
}
// The walk straight from the place to every tile, as engine/list_results.c works it out.
static void walk_straight(int32_t place) {
    const double to_radians = M_PI / 180e7, latitude = tile_latitude[place] * to_radians, longitude = tile_longitude[place] * to_radians, cosine = cos(latitude);
    for (int32_t tile = 0; tile < tile_count; tile++) {
        const double other = tile_latitude[tile] * to_radians, sine = sin((other - latitude) / 2), across = sin((tile_longitude[tile] * to_radians - longitude) / 2);
        const double seconds = ceil(2 * 6371008.8 * asin(sqrt(sine * sine + cosine * cos(other) * across * across)) * 1.33 / (4.8 / 3.6));
        direct_walk[tile] = seconds < DAY_SECONDS ? (int32_t)seconds : NEVER;
    }
}
static uint64_t checksum(const void *data, size_t bytes) { const uint64_t *words = data; uint64_t hash = 1469598103934665603ull; for (size_t at = 0; at < bytes / 8; at++) { hash = (hash ^ words[at]) * 1099511628211ull; hash ^= hash >> 29; } return hash; }
static int parse_places(const char *text, int32_t *places, int limit) { int count = 0; for (const char *at = text; *at && count < limit;) { char *end; places[count++] = (int32_t)strtol(at, &end, 10); at = *end == ',' ? end + 1 : end; if (at == end && *end) break; } return count; }
