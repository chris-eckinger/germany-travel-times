// Times the engine's search and its tile step, natively, and prints a checksum of every result.
//   bench INPUT_FOLDER KIND(0-3) RUNS TILE,TILE,...
// Compile with -DENGINE='"path/engine.c"' to time another version.
#ifndef ENGINE
#define ENGINE "../../engine/engine.c"
#endif
#include ENGINE
#include "inputs.h"
int main(int count, char **arguments) {
    if (count < 5) return 1;
    load_inputs(arguments[1], atoi(arguments[2])); int runs = atoi(arguments[3]); int32_t places[64]; int place_count = parse_places(arguments[4], places, 64);
    uint16_t *minutes = malloc(48 * (size_t)tile_count);
    for (int index = 0; index < place_count; index++) { const int32_t place = places[index], first = access_offsets[place], length = access_offsets[place + 1] - first; walk_straight(place);
        for (int direction = 0; direction < 2; direction++) { double scans[32], tiles[32];
            for (int run = 0; run < runs; run++) {
                double started = now_seconds(); if (scan(direction, length, access_stations + first, access_seconds + first, 1) < 0) stop("scan", ""); double middle = now_seconds();
                evaluate_tiles(tile_count, access_offsets, access_stations, access_seconds, direct_walk, 0, minutes); double end = now_seconds();
                scans[run] = middle - started; tiles[run] = end - middle;
            }
            for (int pass = 0; pass < runs; pass++) for (int at = 1; at < runs; at++) { if (scans[at] < scans[at - 1]) { double t = scans[at]; scans[at] = scans[at - 1]; scans[at - 1] = t; } if (tiles[at] < tiles[at - 1]) { double t = tiles[at]; tiles[at] = tiles[at - 1]; tiles[at - 1] = t; } }
            printf("%-4s %8d  search %.3f (%.3f-%.3f)  tiles %.3f (%.3f-%.3f)  %9d pairs  %016llx\n", direction ? "from" : "to", place, scans[runs / 2], scans[0], scans[runs - 1], tiles[runs / 2], tiles[0], tiles[runs - 1], profile_pairs(), (unsigned long long)checksum(minutes, 48 * (size_t)tile_count)); fflush(stdout);
        } }
    printf("engine memory %.0f MB\n", memory_bytes() / 1048576.0); return 0;
}
