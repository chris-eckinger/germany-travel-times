// The native program around the engine: loads the plain data files, runs calculations for stations as places, reports the time.
// Usage: engine_native STATIONS_FOLDER YESTERDAY_FOLDER TODAY_FOLDER TOMORROW_FOLDER to|from STATION [STATION ...] [--hourly-out FILE]
//   STATIONS_FOLDER holds footpath_offsets.bin, footpath_targets.bin, footpath_seconds.bin (32-bit integers).
//   A day folder holds the streams of one service day, one file per stream: trip_first_station.bin, trip_start_time.bin (32-bit),
//   trip_hops.bin (16-bit), hop_arrival_station.bin (32-bit), hop_ride.bin, hop_dwell.bin (16-bit), hop_flags.bin (8-bit),
//   mismatch_hop.bin, mismatch_station.bin (32-bit); rides and dwells of 65,535 s or more are not supported here (tile_matrix.c
//   reads the real data files and supports them). The same folder may be given for several days; it is then loaded once.
//   Each station is used as a place on its own: its access list is the station itself and its footpath neighbours.
//   --hourly-out appends the 24 hourly values of every station (16-bit) for each calculation to FILE.
#include "engine.c"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static double now_seconds(void) { struct timespec moment; clock_gettime(CLOCK_MONOTONIC, &moment); return moment.tv_sec + moment.tv_nsec * 1e-9; }

// Reads a whole file into a block of the engine's memory.
static void *load_file(const char *folder, const char *name, size_t *bytes) {
    char path[2048]; snprintf(path, sizeof path, "%s/%s", folder, name);
    FILE *file = fopen(path, "rb"); if (!file) { perror(path); exit(1); }
    fseek(file, 0, SEEK_END); *bytes = (size_t)ftell(file); fseek(file, 0, SEEK_SET);
    void *block = allocate(*bytes ? *bytes : 1);
    if (!block || fread(block, 1, *bytes, file) != *bytes) { fprintf(stderr, "could not read %s\n", path); exit(1); }
    fclose(file); return block;
}
static size_t file_bytes(const char *folder, const char *name) {
    char path[2048]; snprintf(path, sizeof path, "%s/%s", folder, name);
    FILE *file = fopen(path, "rb"); if (!file) { perror(path); exit(1); }
    fseek(file, 0, SEEK_END); size_t bytes = (size_t)ftell(file); fclose(file); return bytes;
}
static int32_t load_day(const char *folder, int32_t earliest_departure, int32_t departure_limit) {
    size_t bytes, mismatch_bytes;
    int32_t trips = (int32_t)(file_bytes(folder, "trip_hops.bin") / 2), hops = (int32_t)file_bytes(folder, "hop_flags.bin");
    int32_t table = begin_table(trips, hops);
    if (table < 0) { fprintf(stderr, "begin_table failed for %s: %d\n", folder, table); exit(1); }
    const int32_t *trip_first_station = load_file(folder, "trip_first_station.bin", &bytes), *trip_start_time = load_file(folder, "trip_start_time.bin", &bytes);
    const uint16_t *trip_hops = load_file(folder, "trip_hops.bin", &bytes);
    const int32_t *hop_arrival_station = load_file(folder, "hop_arrival_station.bin", &bytes);
    const uint16_t *hop_ride = load_file(folder, "hop_ride.bin", &bytes), *hop_dwell = load_file(folder, "hop_dwell.bin", &bytes);
    const uint8_t *hop_flags = load_file(folder, "hop_flags.bin", &bytes);
    const int32_t *mismatch_hop = load_file(folder, "mismatch_hop.bin", &mismatch_bytes), *mismatch_station = load_file(folder, "mismatch_station.bin", &mismatch_bytes);
    int32_t kept = finish_table(table, trip_first_station, trip_start_time, trip_hops, 0, hop_arrival_station, hop_ride, hop_dwell, hop_flags,
                                (int32_t)(mismatch_bytes / 4), mismatch_hop, mismatch_station, 0, 0, 0, 0, 0, 0, earliest_departure, departure_limit);
    if (kept < 0) { fprintf(stderr, "finish_table failed for %s: %d\n", folder, kept); exit(1); }
    printf("table %d: %s, %d trips, %d of %d hops kept\n", table, folder, trips, kept, hops);
    return table;
}

int main(int argument_count, char **arguments) {
    if (argument_count < 7) { fprintf(stderr, "usage: engine_native STATIONS_FOLDER YESTERDAY_FOLDER TODAY_FOLDER TOMORROW_FOLDER to|from STATION [STATION ...] [--hourly-out FILE]\n"); return 1; }
    const char *stations_folder = arguments[1], **day_folders = (const char **)&arguments[2];
    int32_t direction = strcmp(arguments[5], "from") == 0 ? DIRECTION_FROM_PLACE : DIRECTION_TO_PLACE;
    double started = now_seconds(); size_t bytes;
    const int32_t *offsets = load_file(stations_folder, "footpath_offsets.bin", &bytes); int32_t stations = (int32_t)(bytes / 4) - 1;
    const int32_t *targets = load_file(stations_folder, "footpath_targets.bin", &bytes), *seconds = load_file(stations_folder, "footpath_seconds.bin", &bytes);
    if (set_stations(stations, offsets, targets, seconds) != 0) { fprintf(stderr, "set_stations failed\n"); return 1; }
    int32_t *access_station = allocate(sizeof(int32_t)), *access_seconds = allocate(sizeof(int32_t));

    // what each day needs from its table: yesterday from 24:00 on, today before 48:00, tomorrow before 24:00
    const int32_t needed_from[3] = { DAY_SECONDS, 0, 0 }, needed_before[3] = { CLOCK_LIMIT, 2 * DAY_SECONDS, DAY_SECONDS };
    int32_t table_of_day[3];
    for (int day = 0; day < 3; day++) {
        int earlier = -1;
        for (int other = 0; other < day; other++) if (strcmp(day_folders[other], day_folders[day]) == 0) earlier = other;
        if (earlier >= 0) { table_of_day[day] = table_of_day[earlier]; continue; }
        int32_t from = needed_from[day], before = needed_before[day];
        for (int other = day + 1; other < 3; other++) if (strcmp(day_folders[other], day_folders[day]) == 0) {
            if (needed_from[other] < from) from = needed_from[other];
            if (needed_before[other] > before) before = needed_before[other];
        }
        table_of_day[day] = load_day(day_folders[day], from, before);
    }
    if (choose_days(table_of_day[0], table_of_day[1], table_of_day[2]) != 0) { fprintf(stderr, "choose_days failed\n"); return 1; }
    printf("loaded in %.1f s: %d stations\n", now_seconds() - started, stations);

    const char *hourly_path = 0;
    for (int argument = 6; argument < argument_count; argument++) if (strcmp(arguments[argument], "--hourly-out") == 0 && argument + 1 < argument_count) hourly_path = arguments[argument + 1];
    FILE *hourly_file = hourly_path ? fopen(hourly_path, "wb") : 0;
    double total = 0; int calculations = 0;
    for (int argument = 6; argument < argument_count; argument++) {
        if (strcmp(arguments[argument], "--hourly-out") == 0) { argument++; continue; }
        access_station[0] = atoi(arguments[argument]); access_seconds[0] = 0;
        started = now_seconds();
        int32_t access_stations = scan(direction, 1, access_station, access_seconds, 1);
        double seconds_taken = now_seconds() - started; total += seconds_taken; calculations++;
        if (access_stations < 0) { fprintf(stderr, "scan failed: %d\n", access_stations); return 1; }
        printf("%s station %d: %.2f s, %d stations in the place's list, %d profile pairs\n", direction ? "from" : "to", access_station[0], seconds_taken, access_stations, profile_pairs());
        if (hourly_file) fwrite(hourly(), 2, 24 * (size_t)stations, hourly_file);
    }
    if (hourly_file) fclose(hourly_file);
    printf("%d calculations, mean %.2f s, engine memory %.0f MB\n", calculations, total / calculations, memory_bytes() / 1048576.0);
    return 0;
}
