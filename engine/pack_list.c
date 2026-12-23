// Packs one view of one prestored list into the file the site serves (list_file.c), reads it back the way the page does,
// compares, and measures it against the exact means. Knows nothing of the engine: it gets sums. Used by prestore_lists.mjs.
//
// Usage: pack_list OUTPUT TILES [TILES ...] < INPUT      TILES: the mixed tiles, uncompressed containers, in their order
// INPUT, 32-bit numbers: 1 for "to the places" or 0, sum of the weights, tiles, stations, places, length of the
//   description (rounded up to 4 with spaces); the description; the numbers of the stations the tiles name (rising); the sums
//   over the places of weight x minutes, 24 per tile; the same per station, for a tile 0 seconds from it; per place the
//   number of tiles with hours without a connection, these tiles (rising) and the hours as bits.
// Writes one line to the standard output: the size and the quality, as JSON. Ends with an error when the file does not
// come back as it was written.
#include "list_file_writer.h"
#include <stdio.h>
static void stop(const char *message, const char *detail) { fprintf(stderr, "pack_list: %s %s\n", message, detail); exit(1); }
static void *room(size_t bytes) { void *at = malloc(bytes + 16); if (!at) stop("no memory", ""); return at; }
static void read_input(void *to, size_t bytes) { if (fread(to, 1, bytes, stdin) != bytes) stop("the input is too short", ""); }
static const void *stream(const uint8_t *bytes, const char *name, const char *path, int32_t *count) {
    uint32_t streams, elements, offset; memcpy(&streams, bytes + 12, 4);
    for (uint32_t entry = 0; entry < streams; entry++) { const uint8_t *at = bytes + 64 + 40 * (size_t)entry; if (strncmp((const char *)at, name, 24) != 0) continue; memcpy(&elements, at + 28, 4); memcpy(&offset, at + 32, 4); *count = (int32_t)elements; return bytes + offset; }
    stop(name, path); return 0;
}
static int step_of(double value) { int step = 0; while (step < 14 && value >= BORDERS[step]) step++; return step; }
#define PLACES 4096
int main(int argument_count, char **arguments) {
    if (argument_count < 3) stop("usage: see the top of", "engine/pack_list.c");
    // the tiles, all parts as one piece
    const int parts = argument_count - 2; uint8_t **bytes = room(sizeof(*bytes) * parts); int32_t tile_count = 0, entry_count = 0, count, station_limit = 0;
    for (int part = 0; part < parts; part++) { const char *path = arguments[part + 2]; FILE *file = fopen(path, "rb"); if (!file) stop("cannot open", path); fseek(file, 0, SEEK_END); const size_t size = (size_t)ftell(file); rewind(file); bytes[part] = room(size); if (fread(bytes[part], 1, size, file) != size || size < 64 || memcmp(bytes[part], "GTTDATA1", 8)) stop("not a container:", path); fclose(file);
        uint32_t compression; memcpy(&compression, bytes[part] + 16, 4); if (compression) stop("the container is compressed:", path); stream(bytes[part], "latitude_e7", path, &count); tile_count += count; stream(bytes[part], "access_stations", path, &count); entry_count += count; }
    int32_t *offsets = room(4 * ((size_t)tile_count + 1)), *stations = room(4 * (size_t)entry_count), *latitude = room(4 * (size_t)tile_count), *longitude = room(4 * (size_t)tile_count), tiles_before = 0, entries_before = 0; uint16_t *seconds = room(2 * (size_t)entry_count); uint8_t *rounds = room(tile_count);
    for (int part = 0; part < parts; part++) { const char *path = arguments[part + 2]; int32_t here, entries;
        memcpy(latitude + tiles_before, stream(bytes[part], "latitude_e7", path, &here), 4 * (size_t)here); memcpy(longitude + tiles_before, stream(bytes[part], "longitude_e7", path, &here), 4 * (size_t)here);
        const uint32_t *high = stream(bytes[part], "h3_high", path, &count), *low = stream(bytes[part], "h3_low", path, &count); for (int32_t tile = 0; tile < here; tile++) rounds[tiles_before + tile] = (high[tile] >> 20 & 15) == 9 && (low[tile] >> 18 & 7) != 0;      // as in web/listfile.js
        const int32_t *part_offsets = stream(bytes[part], "access_offsets", path, &count); for (int32_t tile = 0; tile < here; tile++) offsets[tiles_before + tile] = entries_before + part_offsets[tile];
        memcpy(stations + entries_before, stream(bytes[part], "access_stations", path, &entries), 4 * (size_t)entries); memcpy(seconds + entries_before, stream(bytes[part], "access_seconds", path, &entries), 2 * (size_t)entries); tiles_before += here; entries_before += entries; free(bytes[part]); }
    offsets[tile_count] = entries_before; for (int32_t entry = 0; entry < entry_count; entry++) if (stations[entry] >= station_limit) station_limit = stations[entry] + 1;
    const Piece tiles = { tile_count, offsets, stations, seconds, latitude, longitude, rounds };
    // the input
    uint32_t given[6]; read_input(given, sizeof given); const int to_place = given[0], places = given[4]; const double weight_sum = given[1];
    if (given[2] != (uint32_t)tile_count || !given[1] || places > PLACES || given[5] % 4) stop("the input does not fit the tiles", "");
    char *description = room(given[5] + 1); read_input(description, given[5]); description[given[5]] = 0;
    int32_t *numbers = room(4 * (size_t)given[3]); read_input(numbers, 4 * (size_t)given[3]);
    const size_t values = (size_t)tile_count * HOURS; uint32_t *sums = room(4 * values), *station_sums = room(4 * (size_t)given[3] * HOURS); read_input(sums, 4 * values); read_input(station_sums, 4 * (size_t)given[3] * HOURS);
    float *exact = room(4 * values), *station_exact = calloc((size_t)station_limit * HOURS, 4); uint8_t *named = calloc(station_limit, 1), *has_values = calloc(station_limit, 1); if (!station_exact || !named || !has_values) stop("no memory", "");
    for (size_t at = 0; at < values; at++) exact[at] = (float)(sums[at] / weight_sum);
    for (uint32_t index = 0; index < given[3]; index++) if (numbers[index] >= 0 && numbers[index] < station_limit) { has_values[numbers[index]] = 1; for (int h = 0; h < HOURS; h++) station_exact[(size_t)numbers[index] * HOURS + h] = (float)(station_sums[(size_t)index * HOURS + h] / weight_sum); }
    for (int32_t entry = 0; entry < entry_count; entry++) { if (!has_values[stations[entry]]) stop("a station of the tiles has no values", ""); named[stations[entry]] = 1; }
    static uint32_t counts[PLACES], counts_back[PLACES], *gap_tiles[PLACES], *gap_hours[PLACES], *tiles_back[PLACES], *hours_back[PLACES];
    for (int place = 0; place < places; place++) { read_input(&counts[place], 4); if (counts[place] > (uint32_t)tile_count) stop("the input does not fit the tiles", ""); const size_t size = 4 * (size_t)counts[place]; gap_tiles[place] = room(size); gap_hours[place] = room(size); tiles_back[place] = room(4 * (size_t)tile_count); hours_back[place] = room(4 * (size_t)tile_count); read_input(gap_tiles[place], size); read_input(gap_hours[place], size); }

    uint8_t *file = room(values); uint16_t *made = room(2 * values), *back = room(2 * values);
    const size_t size = write_list_file(to_place, &tiles, station_limit, exact, station_exact, named, places, counts, gap_tiles, gap_hours, description, file, made); if (!size) stop("could not pack", arguments[1]);
    int failed = read_list_file(file, size, to_place, tile_count, &tiles, station_limit, 2, 8192, places, counts_back, tiles_back, hours_back, back) || memcmp(made, back, 2 * values);
    for (int place = 0; place < places; place++) failed = failed || counts[place] != counts_back[place] || memcmp(gap_tiles[place], tiles_back[place], 4 * (size_t)counts[place]) || memcmp(gap_hours[place], hours_back[place], 4 * (size_t)counts[place]);
    if (failed) stop("the file does not come back as it was written:", arguments[1]);
    // the quality: hours and shown values (the page's four dayparts by their weights) in the right colour step
    static const double SHARE[4] = { 2 / 6.0, 1 / 6.0, 2 / 6.0, 1 / 6.0 }; double hours = 0, shown = 0, error = 0, largest = 0, largest_shown = 0;
    for (int32_t tile = 0; tile < tile_count; tile++) { double right = 0, read = 0; for (int h = 0; h < HOURS; h++) { const double a = exact[(size_t)tile * HOURS + h], b = back[(size_t)tile * HOURS + h] / 16.0, share = SHARE[DAYPART[h]] / DAYPART_HOURS[DAYPART[h]]; hours += step_of(a) == step_of(b); error += fabs(a - b); largest = fmax(largest, fabs(a - b)); right += share * a; read += share * b; } shown += step_of(right) == step_of(read); largest_shown = fmax(largest_shown, fabs(right - read)); }
    if (largest > FAR_LIMIT + 0.1) stop("an hour is further off than the layout allows:", arguments[1]);
    FILE *out = fopen(arguments[1], "wb"); if (!out || fwrite(file, 1, size, out) != size || fclose(out)) stop("cannot write", arguments[1]);
    printf("{\"bytes\":%zu,\"hours_in_step\":%.4f,\"shown_in_step\":%.4f,\"mean_error_minutes\":%.2f,\"largest_error_minutes\":%.1f,\"largest_shown_error_minutes\":%.1f}\n", size, hours / tile_count / HOURS, shown / tile_count, error / tile_count / HOURS, largest, largest_shown);
    return 0;
}
