// Today's search over the whole network, natively, so that neither the engine's number of stations nor the 4 GB of WebAssembly limit it.
//   reference <dump folder> <kind of day before> <kind> <kind after> <ticket 0 or 1> <questions> <answers>
// Called by compare_large.mjs. Built twice from the same lines: with engine_wide.c (from wide_engine.py), and for a test with engine.c itself.
//   clang -O3 -w -DENGINE='"engine_wide.c"' -o reference reference.c
// Questions: int32 number of tiles, number of places, the tiles, the places' own tiles.
// Answers: per place, to it and from it, 24 minutes (uint16) per tile, method 0 of evaluate_tiles (the mean over every second); then int32 milliseconds of each search.
// For a test only: STATIONS_FROM and TRIPS_FROM push all station and trip numbers up by so many; the answers must not change.
#include ENGINE
#include "common.h"
static void *need(size_t bytes) { void *block = calloc(bytes ? bytes : 1, 1); if (!block) { fprintf(stderr, "no memory for %zu bytes\n", bytes); exit(1); } return block; }
static void check(int32_t result, const char *what) { if (result < 0) { fprintf(stderr, "%s: the engine refused with %d\n", what, result); exit(1); } }
static size_t setting(const char *name) { const char *text = getenv(name); return text ? strtoull(text, 0, 10) : 0; }
static int32_t *moved(int32_t *stations, size_t count, size_t by) { for (size_t index = 0; index < count; index++) stations[index] += (int32_t)by; return stations; }
static void *behind(void *array, size_t count, size_t width, size_t empty) { char *all = need((count + empty) * width); memcpy(all + empty * width, array, count * width); free(array); return all; }

int main(int argc, char **argv) {
    if (argc != 8) { fprintf(stderr, "reference <dump folder> <day before> <day> <day after> <ticket> <questions> <answers>\n"); return 2; }
    const char *base = argv[1]; const int ticket = atoi(argv[5]); const size_t up = setting("STATIONS_FROM"), trips_up = setting("TRIPS_FROM"); size_t count, paths, rows, tiles;
    int32_t *offsets = rd(base, "fp_offsets.i4", &count, 4), *targets = rd(base, "fp_targets.i4", &paths, 4), *seconds = rd(base, "fp_seconds.i4", 0, 4), *change_rows = rd(base, "change_rows.i4", &rows, 16);
    uint8_t *row_of = rd(base, "change_row.u1", 0, 1); const size_t stations = count - 1 + up;
    if (up) { offsets = behind(offsets, count, 4, up); moved(targets, paths, up); row_of = behind(row_of, count - 1, 1, up); }
    check(set_stations((int32_t)stations, offsets, targets, seconds), "stations"); check(set_change_times(row_of, (int32_t)rows, change_rows), "change times");
    uint32_t *tile_offsets = rd(base, "tile_accessOffsets.Uint32Array", &tiles, 4); size_t entries; int32_t *tile_stations = rd(base, "tile_accessStations.Int32Array", &entries, 4); uint16_t *tile_seconds = rd(base, "tile_accessSeconds.Uint16Array", 0, 2);
    moved(tile_stations, entries, up); tiles--;

    int32_t table[3]; size_t most_trips = 0;
    for (int day = 0; day < 3; day++) {
        int same = 0; while (same < day && strcmp(argv[2 + same], argv[2 + day])) same++;
        if (same < day) { table[day] = table[same]; continue; }
        char folder[600]; snprintf(folder, sizeof folder, "%s/%s%s", base, argv[2 + day], ticket ? "-ticket" : ""); Day x = load_day(folder);
        if (trips_up) { x.first = behind(x.first, x.trips, 4, trips_up); x.start = behind(x.start, x.trips, 4, trips_up); x.th = behind(x.th, x.trips, 2, trips_up); x.mode = behind(x.mode, x.trips, 1, trips_up); x.trips += trips_up; }   // trips without a ride, at 0:00, get the first numbers
        moved(x.first, x.trips, up); moved(x.arr, x.hops, up); moved(x.ms, x.nmis, up);
        check(table[day] = begin_table((int32_t)x.trips, (int32_t)x.hops), "table");
        check(finish_table(table[day], x.first, x.start, x.th, x.mode, x.arr, x.ride, x.dwell, x.flags, x.nmis, x.mh, x.ms, x.nlr, x.lrh, x.lrs, x.nld, x.ldh, x.lds, 0, CLOCK_LIMIT), "rides");
        if (x.trips > most_trips) most_trips = x.trips;
        void *streams[] = { x.first, x.start, x.th, x.mode, x.arr, x.ride, x.dwell, x.flags, x.mh, x.ms, x.lrh, x.lrs, x.ldh, x.lds }; for (size_t index = 0; index < sizeof streams / sizeof *streams; index++) free(streams[index]);
    }
    check(choose_days(table[0], table[1], table[2]), "days");

    int32_t *asked = argv[6][0] == '/' ? rd("", argv[6] + 1, &count, 4) : rd(".", argv[6], &count, 4); const int32_t samples = asked[0], places = asked[1], *sample = asked + 2, *home = sample + samples;
    if (samples < 0 || places < 0 || count != 2 + (size_t)samples + (size_t)places) { fprintf(stderr, "the questions are incomplete\n"); return 1; }
    for (int32_t index = 0; index < samples + places; index++) if (sample[index] < 0 || (size_t)sample[index] >= tiles) { fprintf(stderr, "no tile %d\n", sample[index]); return 1; }
    size_t total = 0; for (int32_t index = 0; index < samples; index++) total += tile_offsets[sample[index] + 1] - tile_offsets[sample[index]];
    int32_t *first = need(4 * ((size_t)samples + 1)), *at = need(4 * total), *walk = need(4 * total), *direct = need(4 * (size_t)samples), *milliseconds = need(8 * (size_t)places), filled = 0; uint16_t *minutes = need(48 * (size_t)samples);
    for (int32_t index = 0; index < samples; index++) { for (uint32_t entry = tile_offsets[sample[index]]; entry < tile_offsets[sample[index] + 1]; entry++) { at[filled] = tile_stations[entry]; walk[filled++] = tile_seconds[entry]; } first[index + 1] = filled; direct[index] = NEVER; }
    FILE *answers = fopen(argv[7], "wb"); if (!answers) { perror(argv[7]); return 1; }
    for (int32_t place = 0; place < places; place++) for (int32_t direction = 0; direction < 2; direction++) {
        const uint32_t from = tile_offsets[home[place]], near = tile_offsets[home[place] + 1] - from; int32_t *access = need(4 * (size_t)near); for (uint32_t index = 0; index < near; index++) access[index] = tile_seconds[from + index];
        const double begun = now(); check(scan(direction, (int32_t)near, tile_stations + from, access, 1), "search"); milliseconds[2 * place + direction] = (int32_t)(1000 * (now() - begun)); free(access);
        evaluate_tiles(samples, first, at, walk, direct, 0, minutes); if (fwrite(minutes, 48, (size_t)samples, answers) != (size_t)samples) { perror(argv[7]); return 1; }
    }
    if (fwrite(milliseconds, 8, (size_t)places, answers) != (size_t)places || fclose(answers)) { perror(argv[7]); return 1; }
    printf("today's search: %zu stations, up to %zu trips a day, %d rides in the first table, %.1f GB in the engine\n", stations, most_trips, tables[0].hop_count, (double)(heap_peak - arena_start) / 1e9);
    return 0;
}
