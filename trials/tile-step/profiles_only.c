// Does the fast step work from the search's results alone, without a timetable in the engine? Reads a file with the results of one search, the
// walks and the values of evaluate_tiles, and compares. use_profiles is that of prototype/tiles.c, plus the number of stations, which add_walks checks.
#include "../../engine/page_engine.c"
#include <stdio.h>
#include <stdlib.h>
static void *part(FILE *file, size_t bytes) { void *memory = aligned_alloc(64, (bytes + 127) & ~(size_t)63); if (fread(memory, 1, bytes, file) != bytes) exit(2); return memory; }
int main(int count, char **files) {
    for (int number = 1; number < count; number++) {
        FILE *file = fopen(files[number], "rb"); int32_t *head = part(file, 16); const int32_t stations = head[2], tiles = head[3];
        uint32_t *counts = part(file, 4 * (size_t)stations); size_t pairs_count = 0; for (int32_t index = 0; index < stations; index++) pairs_count += (counts[index] + 1) & ~1u;
        Pair *pairs = part(file, sizeof(Pair) * pairs_count); int32_t *offsets = part(file, 4 * ((size_t)tiles + 1)), *walk_stations = part(file, 4 * (size_t)offsets[tiles]), *seconds = part(file, 4 * (size_t)offsets[tiles]), *direct = part(file, 4 * (size_t)tiles);
        uint16_t *before = part(file, 48 * (size_t)tiles), *now = malloc(48 * (size_t)tiles); fclose(file);
        station_count = stations;
        int32_t result = begin_walks(tiles, offsets[tiles]);
        for (int32_t first = 0; first < tiles && result == 0; first += 16384) result = add_walks(tiles - first < 16384 ? tiles - first : 16384, offsets + first, walk_stations, seconds);
        station_states = calloc((size_t)stations, sizeof(StationState)); scan_direction = head[0]; most_taken_off = head[1]; block_base = (size_t)pairs; size_t at = 0;
        for (int32_t station = 0; station < stations; station++) { station_states[station].count = counts[station]; station_states[station].block = (uint32_t)(at * sizeof(Pair) >> 4); at += (counts[station] + 1) & ~1u; }
        if (result == 0) result = evaluate_walks(tiles, 0, 0, direct, now);
        long different = 0; for (size_t index = 0; index < 24 * (size_t)tiles; index++) different += before[index] != now[index];
        printf("%s: result %d, %d tiles, %zu pairs, different values %ld\n", head[0] ? "from" : "to", result, tiles, pairs_count, different);
        if (result || different) return 1;
    }
    return 0;
}
