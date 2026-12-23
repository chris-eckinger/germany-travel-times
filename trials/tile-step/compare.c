// Compares evaluate_walks (engine/walks.c) with evaluate_tiles on real data: same values? how long? Options as engine/list_results.c.
// The page asks for tiles in three ways, and each is tried: all of them, a stretch of the map, one tile of every coarser hexagon.
#include <stdint.h>
#include <stdio.h>
static void hook(int32_t direction, int32_t place, int32_t tiles, const int32_t *offsets, const int32_t *stations, const int32_t *seconds, const int32_t *direct, uint16_t *minutes);
#define fwrite(a,b,c,d) (hook(direction, place, tile_count, access_offsets, access_stations, access_seconds, direct_walk, minutes), (size_t)24 * (size_t)tile_count)
#include "../../engine/list_results.c"
#undef fwrite
#include "../../engine/walks.c"
#ifndef ROUNDS
#define ROUNDS 5
#endif
static void sort(double *times) { for (int i = 0; i < ROUNDS; i++) for (int j = i + 1; j < ROUNDS; j++) if (times[j] < times[i]) { double t = times[i]; times[i] = times[j]; times[j] = t; } }
static long differences(const uint16_t *a, const uint16_t *b, size_t values) { long count = 0; for (size_t index = 0; index < values; index++) count += a[index] != b[index]; return count; }
static void hook(int32_t direction, int32_t place, int32_t tiles, const int32_t *offsets, const int32_t *stations, const int32_t *seconds, const int32_t *direct, uint16_t *minutes) {
    double before[ROUNDS], now[ROUNDS]; static uint16_t *ours, *theirs; static int32_t *some, *some_direct;
    if (!ours) {
        ours = calloc((size_t)tiles, 48); theirs = malloc(48 * (size_t)tiles); some = malloc(4 * (size_t)tiles); some_direct = malloc(4 * (size_t)tiles);
        const double start = now_seconds();
        if (begin_walks(tiles, offsets[tiles]) != 0) stop("begin_walks failed", "");
        for (int32_t first = 0; first < tiles; first += 16384) if (add_walks(tiles - first < 16384 ? tiles - first : 16384, offsets + first, stations, seconds) != 0) stop("add_walks failed", "");
        printf("walks packed in %.2f s: %.1f bytes per tile, %d blocks\n", now_seconds() - start, (double)(walk_memory_end - walk_memory_start) / tiles, walk_block_count);
        // the largest number of stations in a block
        int most = 0; for (int32_t block = 0; block < walk_block_count; block++) if (walk_blocks[block].station_count > most) most = walk_blocks[block].station_count;
        printf("most stations in a block: %d\n", most);
        // begin_walks discards the profiles of the last scan, so the scan has to run again: without it both ways would only see the direct walk
        if (scan(direction, offsets[place + 1] - offsets[place], stations + offsets[place], seconds + offsets[place], 1) < 0) stop("the second scan failed", "");
    }
    for (int round = 0; round < ROUNDS; round++) {
        double start = now_seconds(); evaluate_tiles(tiles, offsets, stations, seconds, direct, 0, minutes); before[round] = now_seconds() - start;
        start = now_seconds(); if (evaluate_walks(tiles, 0, 0, direct, ours) != 0) stop("evaluate_walks failed", ""); now[round] = now_seconds() - start;
    }
    sort(before); sort(now);
    printf("%-4s %7d: %d tiles, before %.3f (%.3f-%.3f) s, now %.3f (%.3f-%.3f) s, %.2f times as fast, different values %ld\n", direction ? "from" : "to", place, tiles,
        before[ROUNDS / 2], before[0], before[ROUNDS - 1], now[ROUNDS / 2], now[0], now[ROUNDS - 1], before[ROUNDS / 2] / now[ROUNDS / 2], differences(ours, minutes, 24 * (size_t)tiles));
    long carried = 0; for (int32_t tile = 0; tile < tiles; tile++) for (int hour = 0; hour < 24; hour++) carried += minutes[24 * (size_t)tile + hour] != minutes[24 * (size_t)tile];
    printf("       (%.1f%% of the values differ from the first hour's: timetables are in them, not only walks)\n", 100.0 * carried / (24.0 * tiles));
    for (int step = 1; step <= 49; step *= 7) {                                                         // every tile, every 7th, every 49th
        const int32_t from = step == 1 ? place / 2 : 0, count = step == 1 ? 20000 : tiles / step;
        for (int32_t index = 0; index < count; index++) { some[index] = from + index * step; some_direct[index] = direct[some[index]]; }
        if (step == 7) for (int32_t index = 0; index + 1 < count; index += 2) { int32_t t = some[index]; some[index] = some[index + 1]; some[index + 1] = t; t = some_direct[index]; some_direct[index] = some_direct[index + 1]; some_direct[index + 1] = t; }
        // the same tiles for the function of before, with lists of their own as the page made them
        int32_t *own_offsets = malloc(4 * ((size_t)count + 1)), entries = 0; for (int32_t index = 0; index < count; index++) entries += offsets[some[index] + 1] - offsets[some[index]];
        int32_t *own_stations = malloc(4 * (size_t)entries + 4), *own_seconds = malloc(4 * (size_t)entries + 4); entries = 0;
        for (int32_t index = 0; index < count; index++) { own_offsets[index] = entries; for (int32_t entry = offsets[some[index]]; entry < offsets[some[index] + 1]; entry++, entries++) { own_stations[entries] = stations[entry]; own_seconds[entries] = seconds[entry]; } }
        own_offsets[count] = entries; long different = 0;
        for (int round = 0; round < ROUNDS; round++) {
            double start = now_seconds(); evaluate_tiles(count, own_offsets, own_stations, own_seconds, some_direct, 0, theirs); before[round] = now_seconds() - start;
            start = now_seconds(); if (evaluate_walks(count, some, 0, some_direct, ours) != 0) stop("evaluate_walks failed", ""); now[round] = now_seconds() - start;
        }
        sort(before); sort(now); different = differences(ours, theirs, 24 * (size_t)count);
        for (int32_t index = 0; index < count; index++) different += differences(ours + 24 * (size_t)index, minutes + 24 * (size_t)some[index], 24);
        printf("       %d tiles, %s: before %.3f (%.3f-%.3f) s, now %.3f (%.3f-%.3f) s, different values %ld\n", count, step == 1 ? "one stretch" : step == 7 ? "every 7th, pairs swapped" : "every 49th",
            before[ROUNDS / 2], before[0], before[ROUNDS - 1], now[ROUNDS / 2], now[0], now[ROUNDS - 1], different);
        free(own_offsets); free(own_stations); free(own_seconds);
    }
}
