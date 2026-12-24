// Door-to-door travel times between chosen places and every tile of Germany, natively, exactly as the website's worker
// calculates them (web/worker.js): same tables for yesterday, today and tomorrow, same access lists, same direct walk,
// footpath extension on, exact rule. Used to prepare the results of the prestored lists (prestore_lists.py).
//
// Usage: list_results --footpaths FILE [--stations FILE] --yesterday FILE --today FILE --tomorrow FILE --tiles FILE [--tiles FILE ...]
//                     --places TILE,TILE,... [--directions from,to] [--deutschlandticket-only] [--no-direct-walk]
//   The files are uncompressed containers (prep/README.md, walking/README.md). The tile parts are given in their order.
//   --deutschlandticket-only: no one may board or leave a trip that the Deutschlandticket does not cover, as on the website.
//   --no-direct-walk: for checks; nobody walks straight from the place to a tile.
// Written to the standard output, for each direction in the order given and for each place in the order given:
//   tiles x 24 values of 16 bits (minutes by the hour of leaving; 1440 = no usable connection within 24 hours).
// Progress goes to the standard error output.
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
static int32_t load_day(const char *path, int32_t earliest_departure, int32_t departure_limit, int deutschlandticket_only) {
    Container day = read_container(path); int32_t trips, hops, count, mismatches, long_rides, long_dwells;
    const int32_t *trip_first_station = stream(&day, "trip_first_station", 4, &trips), *trip_start_time = stream(&day, "trip_start_time", 4, &count);
    const uint16_t *trip_hops = stream(&day, "trip_hops", 2, &count); const uint8_t *trip_modes = stream_if_there(&day, "trip_mode", 1, &count);
    const int32_t *hop_arrival_station = stream(&day, "hop_arrival_station", 4, &hops);
    const uint16_t *hop_ride = stream(&day, "hop_ride", 2, &count), *hop_dwell = stream(&day, "hop_dwell", 2, &count);
    uint8_t *hop_flags = (uint8_t *)stream(&day, "hop_flags", 1, &count);
    const int32_t *mismatch_hop = stream(&day, "mismatch_hop", 4, &mismatches), *mismatch_station = stream(&day, "mismatch_station", 4, &mismatches);
    const int32_t *long_ride_hop = stream(&day, "long_ride_hop", 4, &long_rides), *long_ride_seconds = stream(&day, "long_ride_seconds", 4, &long_rides);
    const int32_t *long_dwell_hop = stream(&day, "long_dwell_hop", 4, &long_dwells), *long_dwell_seconds = stream(&day, "long_dwell_seconds", 4, &long_dwells);
    if (deutschlandticket_only) {
        // As the worker does: the hops of a trip that is not covered lose their "may board" and "may alight" marks.
        const uint8_t *covered = stream(&day, "trip_deutschlandticket", 1, &count);
        for (int32_t trip = 0, hop = 0; trip < trips; hop += trip_hops[trip++]) if (!covered[trip]) memset(hop_flags + hop, 0, trip_hops[trip]);
    }
    int32_t table = begin_table(trips, hops);
    if (table < 0) stop("begin_table failed for", path);
    int32_t kept = finish_table(table, trip_first_station, trip_start_time, trip_hops, trip_modes, hop_arrival_station, hop_ride, hop_dwell, hop_flags,
                                mismatches, mismatch_hop, mismatch_station, long_rides, long_ride_hop, long_ride_seconds, long_dwells, long_dwell_hop, long_dwell_seconds,
                                earliest_departure, departure_limit);
    if (kept < 0) { fprintf(stderr, "finish_table failed for %s: %d\n", path, kept); exit(1); }
    fprintf(stderr, "table %d: %s, %d trips, %d of %d hops kept\n", table, path, trips, kept, hops);
    free(day.bytes);
    return table;
}

#define LARGEST_PART_COUNT 64
#define LARGEST_PLACE_COUNT 4096

int main(int argument_count, char **arguments) {
    const char *footpaths_path = 0, *stations_path = 0, *day_paths[3] = { 0, 0, 0 }, *tile_paths[LARGEST_PART_COUNT], *places_text = 0, *directions_text = "from,to";
    int part_count = 0, deutschlandticket_only = 0, no_direct_walk = 0;
    for (int argument = 1; argument < argument_count; argument++) {
        const char *name = arguments[argument], *value = argument + 1 < argument_count ? arguments[argument + 1] : "";
        if (strcmp(name, "--deutschlandticket-only") == 0) { deutschlandticket_only = 1; continue; }
        if (strcmp(name, "--no-direct-walk") == 0) { no_direct_walk = 1; continue; }
        if (strcmp(name, "--footpaths") == 0) footpaths_path = value; else if (strcmp(name, "--stations") == 0) stations_path = value; else if (strcmp(name, "--yesterday") == 0) day_paths[0] = value;
        else if (strcmp(name, "--today") == 0) day_paths[1] = value; else if (strcmp(name, "--tomorrow") == 0) day_paths[2] = value;
        else if (strcmp(name, "--tiles") == 0) { if (part_count >= LARGEST_PART_COUNT) stop("too many tile parts", ""); tile_paths[part_count++] = value; }
        else if (strcmp(name, "--places") == 0) places_text = value; else if (strcmp(name, "--directions") == 0) directions_text = value;
        else stop("unknown option", name);
        argument++;
    }
    if (!footpaths_path || !day_paths[0] || !day_paths[1] || !day_paths[2] || !part_count || !places_text) stop("usage: see the top of", "engine/list_results.c");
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

    // The three days, as the worker loads them: a table used for one day only is cut to the part that day reads
    // (yesterday from 24:00 on, today before 48:00, tomorrow before 24:00); a table used for several days is loaded once, whole.
    const int32_t needed_from[3] = { DAY_SECONDS, 0, 0 }, needed_before[3] = { CLOCK_LIMIT, 2 * DAY_SECONDS, DAY_SECONDS };
    int32_t table_of_day[3];
    for (int day = 0; day < 3; day++) {
        int earlier = -1, used = 0;
        for (int other = 0; other < 3; other++) if (strcmp(day_paths[other], day_paths[day]) == 0) { used++; if (other < day && earlier < 0) earlier = other; }
        if (earlier >= 0) { table_of_day[day] = table_of_day[earlier]; continue; }
        table_of_day[day] = load_day(day_paths[day], used == 1 ? needed_from[day] : 0, used == 1 ? needed_before[day] : CLOCK_LIMIT, deutschlandticket_only);
    }
    if (choose_days(table_of_day[0], table_of_day[1], table_of_day[2]) != 0) stop("choose_days failed", "");

    // tiles: the parts one after the other
    int32_t tile_count = 0, entry_count = 0;
    Container parts[LARGEST_PART_COUNT];
    for (int part = 0; part < part_count; part++) {
        parts[part] = read_container(tile_paths[part]); int32_t tiles_here, entries_here;
        stream(&parts[part], "latitude_e7", 4, &tiles_here); stream(&parts[part], "access_stations", 4, &entries_here);
        tile_count += tiles_here; entry_count += entries_here;
    }
    int32_t *latitude = malloc(sizeof(int32_t) * (size_t)tile_count), *longitude = malloc(sizeof(int32_t) * (size_t)tile_count);
    int32_t *access_offsets = malloc(sizeof(int32_t) * ((size_t)tile_count + 1)), *access_stations = malloc(sizeof(int32_t) * (size_t)entry_count), *access_seconds = malloc(sizeof(int32_t) * (size_t)entry_count);
    int32_t tiles_before = 0, entries_before = 0;
    for (int part = 0; part < part_count; part++) {
        int32_t tiles_here, entries_here, offsets_here;
        const int32_t *part_latitude = stream(&parts[part], "latitude_e7", 4, &tiles_here), *part_longitude = stream(&parts[part], "longitude_e7", 4, &tiles_here);
        const int32_t *part_offsets = stream(&parts[part], "access_offsets", 4, &offsets_here), *part_stations = stream(&parts[part], "access_stations", 4, &entries_here);
        const uint16_t *part_seconds = stream(&parts[part], "access_seconds", 2, &entries_here);
        if (offsets_here != tiles_here + 1 || part_offsets[tiles_here] != entries_here) stop("unexpected tiles file", tile_paths[part]);
        memcpy(latitude + tiles_before, part_latitude, sizeof(int32_t) * (size_t)tiles_here); memcpy(longitude + tiles_before, part_longitude, sizeof(int32_t) * (size_t)tiles_here);
        for (int32_t tile = 0; tile < tiles_here; tile++) access_offsets[tiles_before + tile] = entries_before + part_offsets[tile];
        memcpy(access_stations + entries_before, part_stations, sizeof(int32_t) * (size_t)entries_here);
        for (int32_t entry = 0; entry < entries_here; entry++) access_seconds[entries_before + entry] = part_seconds[entry];
        tiles_before += tiles_here; entries_before += entries_here;
        free(parts[part].bytes);
    }
    access_offsets[tile_count] = entry_count;

    // places
    int32_t places[LARGEST_PLACE_COUNT], place_count = 0;
    for (const char *at = places_text; *at;) {
        char *end; long tile = strtol(at, &end, 10);
        if (end == at || tile < 0 || tile >= tile_count || place_count >= LARGEST_PLACE_COUNT) stop("unexpected list of places:", places_text);
        places[place_count++] = (int32_t)tile; at = *end == ',' ? end + 1 : end;
        if (*end && *end != ',') stop("unexpected list of places:", places_text);
    }
    fprintf(stderr, "loaded in %.1f s: %d stations, %d tiles with %d access entries, %d places, %s\n", now_seconds() - started, stations, tile_count, entry_count, place_count,
            deutschlandticket_only ? "Deutschlandticket only" : "all connections");

    int32_t *direct_walk = malloc(sizeof(int32_t) * (size_t)tile_count), *walk_from_place = malloc(sizeof(int32_t) * (size_t)stations);
    uint16_t *minutes = malloc(sizeof(uint16_t) * 24 * (size_t)tile_count);
    const double to_radians = M_PI / 180e7, earth_radius_metres = 6371008.8, metres_per_second = 4.8 / 3.6, detour_factor = 1.33;
    int32_t calculations = 0;
    for (const char *word = directions_text; *word;) {
        int32_t direction;
        if (strncmp(word, "from", 4) == 0) { direction = DIRECTION_FROM_PLACE; word += 4; } else if (strncmp(word, "to", 2) == 0) { direction = DIRECTION_TO_PLACE; word += 2; }
        else stop("unexpected directions:", directions_text);
        if (*word == ',') word++;
        for (int32_t index = 0; index < place_count; index++) {
            const int32_t place = places[index];
            // The direct walk, in the worker's own order of operations: straight line times the detour factor at walking
            // speed, rounded up to seconds; a walk of 24 hours or more is no walk.
            const double place_latitude = latitude[place] * to_radians, place_longitude = longitude[place] * to_radians, place_cosine = cos(place_latitude);
            for (int32_t tile = 0; tile < tile_count; tile++) {
                const double tile_latitude = latitude[tile] * to_radians, tile_longitude = longitude[tile] * to_radians;
                const double sine_latitude = sin((tile_latitude - place_latitude) / 2), sine_longitude = sin((tile_longitude - place_longitude) / 2);
                const double metres = 2 * earth_radius_metres * asin(sqrt(sine_latitude * sine_latitude + place_cosine * cos(tile_latitude) * sine_longitude * sine_longitude));
                const double seconds = ceil(metres * detour_factor / metres_per_second);
                direct_walk[tile] = seconds < DAY_SECONDS && !no_direct_walk ? (int32_t)seconds : NEVER;
            }
            // The walks to the stops that both ends share say more than the straight line (web/directwalk.js, keepWithinKnownWalks).
            for (int32_t station = 0; station < stations; station++) walk_from_place[station] = -1;
            for (int32_t entry = access_offsets[place]; entry < access_offsets[place + 1]; entry++) walk_from_place[access_stations[entry]] = access_seconds[entry];
            if (!no_direct_walk) for (int32_t tile = 0; tile < tile_count; tile++) {
                int32_t least = 0, most = NEVER;
                for (int32_t entry = access_offsets[tile]; entry < access_offsets[tile + 1]; entry++) {
                    const int32_t own = walk_from_place[access_stations[entry]], other = access_seconds[entry]; if (own < 0) continue;
                    if (own + other < most) most = own + other;
                    const int32_t apart = own > other ? own - other : other - own; if (apart > least) least = apart;
                }
                if (most == NEVER) continue;
                const int32_t at_least = direct_walk[tile] < least ? least : direct_walk[tile], within = at_least > most ? most : at_least;
                direct_walk[tile] = within < DAY_SECONDS ? within : NEVER;
            }
            int32_t result = scan(direction, access_offsets[place + 1] - access_offsets[place], access_stations + access_offsets[place], access_seconds + access_offsets[place], 1);
            if (result < 0) { fprintf(stderr, "scan failed for tile %d: %d\n", place, result); return 1; }
            evaluate_tiles(tile_count, access_offsets, access_stations, access_seconds, direct_walk, 0, minutes);
            if (fwrite(minutes, 2, 24 * (size_t)tile_count, stdout) != 24 * (size_t)tile_count) stop("could not write the result", "");
            calculations++;
            if (calculations % 10 == 0) fprintf(stderr, "%d calculations done, %.0f s\n", calculations, now_seconds() - started);
        }
    }
    fflush(stdout);
    fprintf(stderr, "%d calculations, engine memory %.0f MB, %.0f s in total\n", calculations, memory_bytes() / 1048576.0, now_seconds() - started);
    return 0;
}
