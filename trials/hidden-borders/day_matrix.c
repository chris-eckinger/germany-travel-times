// Door-to-door travel times between the tiles of one area, natively, on the real data files.
// Every chosen tile is used as the place once: one scan with the tile's access list, then the 24 hourly values from (or to)
// every tile of the area. Used for the comparison with the old Frankfurt map (TECHNICAL-NOTES 8, step 1, checks 4 and 5).
//
// Usage: tile_matrix --footpaths FILE [--stations FILE] --yesterday FILE --today FILE --tomorrow FILE --tiles FILE --out PREFIX
//                    [--direction to|from] [--first N] [--step N] [--end N] [--detour-factor 1.33] [--direct-walk FILE]
//                    [--no-footpath-extension]
//   The files are uncompressed containers (prep/README.md, walking/README.md): footpaths, three service days, one tiles part.
//   Places are the tiles first, first + step, ... below end (default: all tiles).
//   The direct walk between two tiles is the straight line x detour factor at 4.8 km/h, rounded up to seconds, or, with
//   --direct-walk, read from a file of tiles x tiles 32-bit seconds (0x3fffffff = no direct walk).
// Written, per place in the order of the run, tiles x 24 values of 16 bits (minutes; 1440 = no usable connection):
//   PREFIX.exact.bin      the exact rule: mean of the 12 five-minute moments of the hour, each capped at 24 hours
//   PREFIX.shortcut.bin   the shortcut: smallest of (walking minutes + the station's hourly value)
// and, for the direction "to" only, three more that take the travel time at every minute of the day (exact rule per minute):
//   PREFIX.every_minute.bin    mean of the 60 minutes of the hour, each capped at 24 hours
//   PREFIX.cut_at_90.bin       mean of the 60 minutes of the hour, each capped at 90 minutes
//   PREFIX.old_statistic.bin   as the old Frankfurt map: per 15-minute window the median, more than 90 minutes counting as
//                              no connection; a window without connection counts 90; the hour is the mean of its 4 windows
//   PREFIX.places.txt     the tile numbers of the places, one per line
#include "engine.c"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static double now_seconds(void) { struct timespec moment; clock_gettime(CLOCK_MONOTONIC, &moment); return moment.tv_sec + moment.tv_nsec * 1e-9; }
static void stop(const char *message, const char *detail) { fprintf(stderr, "%s %s\n", message, detail); exit(1); }

// An uncompressed container, read whole. Streams are found by name.
typedef struct { uint8_t *bytes; size_t size; const char *path; } Container;
static Container read_container(const char *path) {
    FILE *file = fopen(path, "rb"); if (!file) { perror(path); exit(1); }
    fseek(file, 0, SEEK_END); size_t size = (size_t)ftell(file); fseek(file, 0, SEEK_SET);
    uint8_t *bytes = malloc(size ? size : 1);
    if (!bytes || fread(bytes, 1, size, file) != size) stop("could not read", path);
    fclose(file);
    if (size < 64 || memcmp(bytes, "GTTDATA1", 8) != 0) stop("not a container:", path);
    uint32_t compression; memcpy(&compression, bytes + 16, 4);
    if (compression != 0) stop("the container is compressed; use the .raw.bin file:", path);
    Container container = { bytes, size, path };
    return container;
}
static const void *stream(const Container *container, const char *name, int element_bytes, int32_t *count) {
    uint32_t streams; memcpy(&streams, container->bytes + 12, 4);
    for (uint32_t entry = 0; entry < streams; entry++) {
        const uint8_t *at = container->bytes + 64 + 40 * (size_t)entry; uint32_t elements, offset;
        if (strncmp((const char *)at, name, 24) != 0) continue;
        memcpy(&elements, at + 28, 4); memcpy(&offset, at + 32, 4);
        if (at[24] != element_bytes || (size_t)offset + (size_t)elements * element_bytes > container->size) stop("unexpected layout of a stream in", container->path);
        *count = (int32_t)elements; return container->bytes + offset;
    }
    fprintf(stderr, "stream %s is missing in %s\n", name, container->path); exit(1);
}

// A stream that files from before the change times do not have: 0 then.
static const void *stream_if_there(const Container *container, const char *name, int element_bytes, int32_t *count) {
    uint32_t streams; memcpy(&streams, container->bytes + 12, 4); *count = 0;
    for (uint32_t entry = 0; entry < streams; entry++) if (strncmp((const char *)container->bytes + 64 + 40 * (size_t)entry, name, 24) == 0) return stream(container, name, element_bytes, count);
    return 0;
}
// The change times lie in the stations file. Without the option --stations every change takes 2 minutes.
static void read_change_times(const char *path) {
    if (!path) return;
    Container stations = read_container(path); int32_t count, numbers;
    const uint8_t *station_rows = stream(&stations, "change_row", 1, &count); const int32_t *rows = stream(&stations, "change_rows", 4, &numbers);
    if (count != station_count || set_change_times(station_rows, numbers / 4, rows) != 0) stop("the change times could not be set from", path);
    free(stations.bytes);
}

// Loads the hops of one service day that leave from earliest_departure on and before departure_limit.
static int32_t load_day(const char *path, int32_t earliest_departure, int32_t departure_limit) {
    Container day = read_container(path); int32_t trips, hops, count, mismatches, long_rides, long_dwells;
    const int32_t *trip_first_station = stream(&day, "trip_first_station", 4, &trips), *trip_start_time = stream(&day, "trip_start_time", 4, &count);
    const uint16_t *trip_hops = stream(&day, "trip_hops", 2, &count); const uint8_t *trip_modes = stream_if_there(&day, "trip_mode", 1, &count);
    const int32_t *hop_arrival_station = stream(&day, "hop_arrival_station", 4, &hops);
    const uint16_t *hop_ride = stream(&day, "hop_ride", 2, &count), *hop_dwell = stream(&day, "hop_dwell", 2, &count);
    const uint8_t *hop_flags = stream(&day, "hop_flags", 1, &count);
    const int32_t *mismatch_hop = stream(&day, "mismatch_hop", 4, &mismatches), *mismatch_station = stream(&day, "mismatch_station", 4, &mismatches);
    const int32_t *long_ride_hop = stream(&day, "long_ride_hop", 4, &long_rides), *long_ride_seconds = stream(&day, "long_ride_seconds", 4, &long_rides);
    const int32_t *long_dwell_hop = stream(&day, "long_dwell_hop", 4, &long_dwells), *long_dwell_seconds = stream(&day, "long_dwell_seconds", 4, &long_dwells);
    int32_t table = begin_table(trips, hops);
    if (table < 0) stop("begin_table failed for", path);
    int32_t kept = finish_table(table, trip_first_station, trip_start_time, trip_hops, trip_modes, hop_arrival_station, hop_ride, hop_dwell, hop_flags,
                                mismatches, mismatch_hop, mismatch_station, long_rides, long_ride_hop, long_ride_seconds, long_dwells, long_dwell_hop, long_dwell_seconds,
                                earliest_departure, departure_limit);
    if (kept < 0) { fprintf(stderr, "finish_table failed for %s: %d\n", path, kept); exit(1); }
    printf("table %d: %s, %d trips, %d of %d hops kept, %d long rides, %d long dwells\n", table, path, trips, kept, hops, long_rides, long_dwells);
    free(day.bytes);
    return table;
}

static double straight_metres(double latitude_a, double longitude_a, double latitude_b, double longitude_b) {
    const double radians = M_PI / 180, earth_radius = 6371008.8;
    double half_latitude = sin((latitude_b - latitude_a) * radians / 2), half_longitude = sin((longitude_b - longitude_a) * radians / 2);
    double inside = half_latitude * half_latitude + cos(latitude_a * radians) * cos(latitude_b * radians) * half_longitude * half_longitude;
    return 2 * earth_radius * asin(sqrt(inside));
}
static int compare_seconds(const void *first, const void *second) { int32_t a = *(const int32_t *)first, b = *(const int32_t *)second; return (a > b) - (a < b); }

#define MINUTES_PER_DAY 1440
#define OLD_CUT_SECONDS 5400
#define OLD_WINDOW_MINUTES 15

// The statistics that need the travel time at every minute (direction "to" only). travel_seconds: 1440 values of one tile.
static void every_minute_statistics(const int32_t *travel_seconds, uint16_t *every_minute, uint16_t *cut_at_90, uint16_t *old_statistic) {
    for (int32_t hour = 0; hour < 24; hour++) {
        double sum_day_cap = 0, sum_cut = 0, sum_windows = 0;
        for (int32_t minute = 0; minute < 60; minute++) {
            int32_t travel = travel_seconds[hour * 60 + minute];
            sum_day_cap += travel > CEILING_SECONDS ? CEILING_SECONDS : travel; sum_cut += travel > OLD_CUT_SECONDS ? OLD_CUT_SECONDS : travel;
        }
        for (int32_t window = 0; window < 60 / OLD_WINDOW_MINUTES; window++) {
            int32_t sorted[OLD_WINDOW_MINUTES];
            for (int32_t minute = 0; minute < OLD_WINDOW_MINUTES; minute++) {
                int32_t travel = travel_seconds[hour * 60 + window * OLD_WINDOW_MINUTES + minute];
                sorted[minute] = travel > OLD_CUT_SECONDS ? NEVER : travel;
            }
            qsort(sorted, OLD_WINDOW_MINUTES, sizeof(int32_t), compare_seconds);
            int32_t median = sorted[OLD_WINDOW_MINUTES / 2];
            sum_windows += median > OLD_CUT_SECONDS ? OLD_CUT_SECONDS : median;
        }
        every_minute[hour] = (uint16_t)floor(sum_day_cap / 60 / 60 + 0.5); cut_at_90[hour] = (uint16_t)floor(sum_cut / 60 / 60 + 0.5);
        old_statistic[hour] = (uint16_t)floor(sum_windows / (60 / OLD_WINDOW_MINUTES) / 60 + 0.5);
    }
}

static FILE *open_output(const char *prefix, const char *ending) {
    char path[4096]; snprintf(path, sizeof path, "%s.%s", prefix, ending);
    FILE *file = fopen(path, "wb"); if (!file) { perror(path); exit(1); }
    return file;
}

int main(int argument_count, char **arguments) {
    const char *footpaths_path = 0, *stations_path = 0, *day_paths[3] = { 0, 0, 0 }, *tiles_path = 0, *prefix = 0, *direct_walk_path = 0;
    int32_t direction = DIRECTION_TO_PLACE, first = 0, step = 1, end = -1, extend_by_footpaths = 1; double detour_factor = 1.33;
    for (int argument = 1; argument < argument_count; argument++) {
        const char *name = arguments[argument], *value = argument + 1 < argument_count ? arguments[argument + 1] : "";
        if (strcmp(name, "--no-footpath-extension") == 0) { extend_by_footpaths = 0; continue; }
        if (strcmp(name, "--footpaths") == 0) footpaths_path = value; else if (strcmp(name, "--stations") == 0) stations_path = value; else if (strcmp(name, "--yesterday") == 0) day_paths[0] = value;
        else if (strcmp(name, "--today") == 0) day_paths[1] = value; else if (strcmp(name, "--tomorrow") == 0) day_paths[2] = value;
        else if (strcmp(name, "--tiles") == 0) tiles_path = value; else if (strcmp(name, "--out") == 0) prefix = value;
        else if (strcmp(name, "--direct-walk") == 0) direct_walk_path = value;
        else if (strcmp(name, "--direction") == 0) direction = strcmp(value, "from") == 0 ? DIRECTION_FROM_PLACE : DIRECTION_TO_PLACE;
        else if (strcmp(name, "--first") == 0) first = atoi(value); else if (strcmp(name, "--step") == 0) step = atoi(value); else if (strcmp(name, "--end") == 0) end = atoi(value);
        else if (strcmp(name, "--detour-factor") == 0) detour_factor = atof(value);
        else stop("unknown option", name);
        argument++;
    }
    if (!footpaths_path || !day_paths[0] || !day_paths[1] || !day_paths[2] || !tiles_path || !prefix || step < 1) stop("usage: see the top of", "engine/tile_matrix.c");
    double started = now_seconds();

    // stations and footpaths
    Container footpaths = read_container(footpaths_path); int32_t count, footpath_count;
    const int32_t *footpath_offsets = stream(&footpaths, "footpath_offsets", 4, &count); int32_t stations = count - 1;
    const int32_t *footpath_targets = stream(&footpaths, "footpath_targets", 4, &footpath_count);
    const uint16_t *footpath_seconds_short = stream(&footpaths, "footpath_seconds", 2, &footpath_count);
    int32_t *footpath_seconds = malloc(sizeof(int32_t) * (size_t)(footpath_count ? footpath_count : 1));
    for (int32_t footpath = 0; footpath < footpath_count; footpath++) footpath_seconds[footpath] = footpath_seconds_short[footpath];
    if (set_stations(stations, footpath_offsets, footpath_targets, footpath_seconds) != 0) stop("set_stations failed", "");
    read_change_times(stations_path);

    // the three days: yesterday from 24:00 on, today before 48:00, tomorrow before 24:00; a file named more than once is loaded once
    const int32_t needed_from[3] = { DAY_SECONDS, 0, 0 }, needed_before[3] = { CLOCK_LIMIT, 2 * DAY_SECONDS, DAY_SECONDS };
    int32_t table_of_day[3];
    for (int day = 0; day < 3; day++) {
        int earlier = -1;
        for (int other = 0; other < day; other++) if (strcmp(day_paths[other], day_paths[day]) == 0) earlier = other;
        if (earlier >= 0) { table_of_day[day] = table_of_day[earlier]; continue; }
        int32_t from = needed_from[day], before = needed_before[day];
        for (int other = day + 1; other < 3; other++) if (strcmp(day_paths[other], day_paths[day]) == 0) {
            if (needed_from[other] < from) from = needed_from[other];
            if (needed_before[other] > before) before = needed_before[other];
        }
        table_of_day[day] = load_day(day_paths[day], from, before);
    }
    if (choose_days(table_of_day[0], table_of_day[1], table_of_day[2]) != 0) stop("choose_days failed", "");

    // tiles
    Container tiles = read_container(tiles_path); int32_t tile_count, entries;
    const int32_t *latitude = stream(&tiles, "latitude_e7", 4, &tile_count), *longitude = stream(&tiles, "longitude_e7", 4, &tile_count);
    const int32_t *access_offsets = stream(&tiles, "access_offsets", 4, &count);
    const int32_t *access_stations = stream(&tiles, "access_stations", 4, &entries);
    const uint16_t *access_seconds_short = stream(&tiles, "access_seconds", 2, &entries);
    int32_t *access_seconds = malloc(sizeof(int32_t) * (size_t)(entries ? entries : 1));
    for (int32_t entry = 0; entry < entries; entry++) access_seconds[entry] = access_seconds_short[entry];
    if (count != tile_count + 1) stop("unexpected tiles file", tiles_path);
    if (end < 0 || end > tile_count) end = tile_count;
    int32_t *direct_walk_table = 0;
    if (direct_walk_path) {
        FILE *file = fopen(direct_walk_path, "rb"); if (!file) { perror(direct_walk_path); exit(1); }
        direct_walk_table = malloc(sizeof(int32_t) * (size_t)tile_count * (size_t)tile_count);
        if (fread(direct_walk_table, sizeof(int32_t), (size_t)tile_count * (size_t)tile_count, file) != (size_t)tile_count * (size_t)tile_count) stop("could not read", direct_walk_path);
        fclose(file);
    }
    int32_t *direct_walk = malloc(sizeof(int32_t) * (size_t)tile_count);
    uint16_t *minutes = malloc(sizeof(uint16_t) * 24 * (size_t)tile_count), *every_minute = malloc(sizeof(uint16_t) * 24 * (size_t)tile_count);
    uint16_t *cut_at_90 = malloc(sizeof(uint16_t) * 24 * (size_t)tile_count), *old_statistic = malloc(sizeof(uint16_t) * 24 * (size_t)tile_count);
    printf("loaded in %.1f s: %d stations, %d footpaths, %d tiles with %d access entries; direct walk: %s; footpath extension %s\n", now_seconds() - started, stations, footpath_count, tile_count, entries,
           direct_walk_path ? direct_walk_path : "straight line x detour factor", extend_by_footpaths ? "on" : "off");

    const int every_minute_wanted = 0; uint16_t *day_mean = malloc(2 * (size_t)tile_count);
    FILE *exact_file = open_output(prefix, "exact.bin"), *shortcut_file = open_output(prefix, "shortcut.bin"), *places_file = open_output(prefix, "places.txt");
    FILE *every_minute_file = every_minute_wanted ? open_output(prefix, "every_minute.bin") : 0, *cut_file = every_minute_wanted ? open_output(prefix, "cut_at_90.bin") : 0;
    FILE *old_statistic_file = every_minute_wanted ? open_output(prefix, "old_statistic.bin") : 0;
    double scan_total = 0, exact_total = 0, shortcut_total = 0; int32_t calculations = 0;
    for (int32_t place = first; place < end; place += step) {
        for (int32_t tile = 0; tile < tile_count; tile++) {
            if (direct_walk_table) direct_walk[tile] = direct_walk_table[(size_t)tile * (size_t)tile_count + (size_t)place];
            else direct_walk[tile] = (int32_t)ceil(straight_metres(latitude[tile] / 1e7, longitude[tile] / 1e7, latitude[place] / 1e7, longitude[place] / 1e7) * detour_factor / (4.8 / 3.6));
        }
        double moment = now_seconds();
        int32_t result = scan(direction, access_offsets[place + 1] - access_offsets[place], access_stations + access_offsets[place], access_seconds + access_offsets[place], extend_by_footpaths);
        if (result < 0) { fprintf(stderr, "scan failed for tile %d: %d\n", place, result); return 1; }
        scan_total += now_seconds() - moment; moment = now_seconds();
        evaluate_tiles(tile_count, access_offsets, access_stations, access_seconds, direct_walk, 0, minutes);
        exact_total += now_seconds() - moment; moment = now_seconds();
        for (int32_t tile = 0; tile < tile_count; tile++) { int32_t sum = 0; for (int hour = 0; hour < 24; hour++) sum += minutes[24 * (size_t)tile + hour]; day_mean[tile] = (uint16_t)((sum + 12) / 24); }
        fwrite(day_mean, 2, (size_t)tile_count, exact_file); fflush(exact_file);
        
        shortcut_total += now_seconds() - moment;
        
        if (every_minute_wanted) {
            for (int32_t tile = 0; tile < tile_count; tile++) {
                int32_t travel_seconds[MINUTES_PER_DAY];
                for (int32_t minute = 0; minute < MINUTES_PER_DAY; minute++) travel_seconds[minute] = direct_walk[tile];
                for (int32_t entry = access_offsets[tile]; entry < access_offsets[tile + 1]; entry++) {
                    // the profile holds pairs (ready at the station at the latest, arrival at the place), the latest "ready" first
                    const int32_t *pairs = profile_data(access_stations[entry]); int32_t index = profile_length(access_stations[entry]) - 1, walk = access_seconds[entry];
                    for (int32_t minute = 0; minute < MINUTES_PER_DAY && index >= 0; minute++) {
                        int32_t leaving = minute * 60;
                        while (index >= 0 && pairs[2 * index] + taken_off(pairs[2 * index + 1]) < leaving + walk) index--;       // the first boarding needs no change time
                        if (index >= 0 && arrival_of(pairs[2 * index + 1]) - leaving < travel_seconds[minute]) travel_seconds[minute] = arrival_of(pairs[2 * index + 1]) - leaving;
                    }
                }
                every_minute_statistics(travel_seconds, every_minute + 24 * (size_t)tile, cut_at_90 + 24 * (size_t)tile, old_statistic + 24 * (size_t)tile);
            }
            fwrite(every_minute, 2, 24 * (size_t)tile_count, every_minute_file); fwrite(cut_at_90, 2, 24 * (size_t)tile_count, cut_file); fwrite(old_statistic, 2, 24 * (size_t)tile_count, old_statistic_file);
        }
        fprintf(places_file, "%d\n", place);
        calculations++;
        if (calculations % 20 == 0) { printf("%d places done, %.0f s\n", calculations, now_seconds() - started); fflush(stdout); }
    }
    fclose(exact_file); fclose(shortcut_file); fclose(places_file);
    if (every_minute_wanted) { fclose(every_minute_file); fclose(cut_file); fclose(old_statistic_file); }
    printf("%d calculations: scan %.2f s each, exact rule for %d tiles %.4f s, shortcut %.4f s; engine memory %.0f MB; total %.0f s\n",
           calculations, scan_total / calculations, tile_count, exact_total / calculations, shortcut_total / calculations, memory_bytes() / 1048576.0, now_seconds() - started);
    return 0;
}
