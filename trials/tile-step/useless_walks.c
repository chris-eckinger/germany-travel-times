// How many walks can never win, whatever the place and the hour? A station i of a tile can be left out when another station j of the
// tile lies on the way: walk to j + footpath j-i <= walk to i. The search has already carried i's connections over to j.
// Counts them and compares the values with and without them. Options as engine/list_results.c.
#include <stdint.h>
#include <stdio.h>
static void hook(int32_t direction, int32_t place, int32_t tiles, const int32_t *offsets, const int32_t *stations, const int32_t *seconds, const int32_t *direct, uint16_t *minutes);
#define fwrite(a,b,c,d) (hook(direction, place, tile_count, access_offsets, access_stations, access_seconds, direct_walk, minutes), (size_t)24 * (size_t)tile_count)
#include "../../engine/list_results.c"
#undef fwrite
#ifndef TOLERANCE
#define TOLERANCE 0     // seconds that may be lost
#endif
static void hook(int32_t direction, int32_t place, int32_t tiles, const int32_t *offsets, const int32_t *stations, const int32_t *seconds, const int32_t *direct, uint16_t *minutes) {
    static int32_t *kept_offsets, *kept_stations, *kept_seconds; static uint16_t *kept_minutes;
    if (!kept_offsets) {
        const int32_t entries = offsets[tiles]; int32_t kept = 0;
        kept_offsets = malloc(4 * ((size_t)tiles + 1)); kept_stations = malloc(4 * (size_t)entries); kept_seconds = malloc(4 * (size_t)entries); kept_minutes = malloc(48 * (size_t)tiles);
        for (int32_t tile = 0; tile < tiles; tile++) {
            kept_offsets[tile] = kept;
            for (int32_t i = offsets[tile]; i < offsets[tile + 1]; i++) {
                int covered = 0;
                for (int32_t f = footpath_offsets[stations[i]]; f < footpath_offsets[stations[i] + 1] && !covered; f++)
                    for (int32_t j = offsets[tile]; j < offsets[tile + 1]; j++)
                        if (stations[j] == footpath_targets[f] && (seconds[j] + footpath_seconds[f] < seconds[i] + TOLERANCE || (footpath_seconds[f] == 0 && seconds[j] == seconds[i] && j < i)) && j < i) { covered = 1; break; }
                if (!covered) { kept_stations[kept] = stations[i]; kept_seconds[kept++] = seconds[i]; }
            }
        }
        kept_offsets[tiles] = kept;
        printf("%d of %d walks can never win (%.1f%%); %.2f per tile stay\n", entries - kept, entries, 100.0 * (entries - kept) / entries, (double)kept / tiles);
    }
    double start = now_seconds(); evaluate_tiles(tiles, kept_offsets, kept_stations, kept_seconds, direct, 0, kept_minutes); double with = now_seconds() - start;
    long different = 0, lower = 0; int most = 0; for (size_t index = 0; index < 24 * (size_t)tiles; index++) if (kept_minutes[index] != minutes[index]) { int by = kept_minutes[index] - minutes[index]; different++; if (by < 0) lower++; if (by > most) most = by; }
    printf("%-4s %d: %.3f s without them; %ld of %ld values differ (%.4f%%), %ld lower, at most %d minutes higher\n", direction ? "from" : "to", place, with, different, 24L * tiles, 100.0 * different / (24.0 * tiles), lower, most);
}
