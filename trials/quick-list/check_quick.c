// Compares the quick picture of a list (station_sums.c) with the exact values, mean of the hours 6 to 22, all places weighted alike.
//   check_quick INPUT_FOLDER KIND(0-3) TILE,TILE,...
// INPUT_FOLDER comes from export_inputs.mjs of trials/search (branch claude/research-search), and so does inputs.h:
//   clang -O3 -msse4.1 -Wno-psabi -I<folder of inputs.h> -o check_quick trials/quick-list/check_quick.c -lm
// "Proof": per 16 neighbouring tiles one made-up tile that has every station of theirs at its shortest walk. No tile of the 16 can be
// quicker. Only blocks whose bound is not worse than the N-th best value of the quick picture can hold one of the N best tiles.
#include "engine_quick.c"
#include "inputs.h"
#define BLOCK 16
static int rising(const void *a, const void *b) { const float x = *(const float *)a, y = *(const float *)b; return (x > y) - (x < y); }
static int colour(float minutes) { static const float BORDERS[] = { 15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080 }; int field = 0; while (field < 14 && minutes >= BORDERS[field]) field++; return field; }
static float day_mean(const float *hours) { float sum = 0; for (int hour = 6; hour < 22; hour++) sum += hours[hour]; return sum / 16; }
int main(int argument_count, char **arguments) {
    if (argument_count < 4) return 1;
    load_inputs(arguments[1], atoi(arguments[2])); int32_t places[64]; const int count = parse_places(arguments[3], places, 64); const size_t tiles = (size_t)tile_count, entries = (size_t)access_offsets[tile_count];
    if (begin_walks(tile_count, (int32_t)entries)) stop("begin_walks", "");
    for (int32_t from = 0; from < tile_count; from += 16384) if (add_walks(tile_count - from < 16384 ? tile_count - from : 16384, access_offsets + from, access_stations, access_seconds)) stop("add_walks", "");
    const int32_t blocks = (tile_count + BLOCK - 1) / BLOCK; int32_t *offsets = malloc(4 * (size_t)(blocks + 1)), *stations = malloc(4 * entries), *seconds = malloc(4 * entries), *direct = malloc(4 * (size_t)blocks), *seen = malloc(4 * (size_t)station_count), used = 0;
    for (int32_t station = 0; station < station_count; station++) seen[station] = -1;
    for (int32_t block = 0; block < blocks; block++) { offsets[block] = used; const int32_t end = (block + 1) * BLOCK < tile_count ? (block + 1) * BLOCK : tile_count;
        for (int32_t entry = access_offsets[block * BLOCK]; entry < access_offsets[end]; entry++) { const int32_t station = access_stations[entry];
            if (seen[station] < offsets[block]) { seen[station] = used; stations[used] = station; seconds[used++] = access_seconds[entry]; } else if (access_seconds[entry] < seconds[seen[station]]) seconds[seen[station]] = access_seconds[entry]; } }
    offsets[blocks] = used;
    uint16_t *minutes = malloc(48 * tiles), *bounds = malloc(48 * (size_t)blocks);
    for (int32_t direction = 0; direction < 2; direction++) {
        float *exact = calloc(24 * tiles, 4), *quick = malloc(96 * tiles), *bound = calloc(24 * (size_t)blocks, 4), *sums = calloc(25 * (size_t)station_count, 4); double exact_time = 0, sum_time = 0;
        for (int index = 0; index < count; index++) { const int32_t first = access_offsets[places[index]], length = access_offsets[places[index] + 1] - first; walk_straight(places[index]);
            if (scan(direction, length, access_stations + first, access_seconds + first, 1) < 0) stop("scan", "");
            double started = now_seconds(); if (evaluate_walks(tile_count, 0, 0, direct_walk, minutes)) stop("evaluate_walks", ""); exact_time += now_seconds() - started;
            started = now_seconds(); add_station_sums(station_count, 0, 1.f / count, sums); sum_time += now_seconds() - started;
            for (size_t at = 0; at < 24 * tiles; at++) exact[at] += (float)minutes[at] / count;
            for (int32_t block = 0; block < blocks; block++) { direct[block] = NEVER; for (int32_t tile = block * BLOCK; tile < (block + 1) * BLOCK && tile < tile_count; tile++) if (direct_walk[tile] < direct[block]) direct[block] = direct_walk[tile]; }
            evaluate_tiles(blocks, offsets, stations, seconds, direct, 0, bounds); for (size_t at = 0; at < 24 * (size_t)blocks; at++) bound[at] += (float)bounds[at] / count; }
        double started = now_seconds(); quick_tiles(direction == DIRECTION_TO_PLACE, tile_count, access_offsets, access_stations, access_seconds, sums, quick); const double quick_time = now_seconds() - started;
        float *of_quick = malloc(4 * tiles), *of_exact = malloc(4 * tiles), *gaps = malloc(4 * tiles); size_t compared = 0, other = 0, far = 0, best_quick = 0, best_exact = 0, violated = 0, reached = 0;
        for (size_t tile = 0; tile < tiles; tile++) { const float q = of_quick[tile] = day_mean(quick + 24 * tile), e = of_exact[tile] = day_mean(exact + 24 * tile); if (q < of_quick[best_quick]) best_quick = tile; if (e < of_exact[best_exact]) best_exact = tile;
            if (day_mean(bound + 24 * (tile / BLOCK)) > e + .55f) violated++;
            if (e >= 600) continue; reached++; gaps[compared++] = fabsf(q - e); const int apart = abs(colour(q) - colour(e)); other += apart > 0; far += apart > 1; }
        qsort(gaps, compared, 4, rising);
        printf("%s, %d places: tiles exact %.2f s, quick %.2f + %.2f s. Off by %.1f min (middle), %.1f (9 of 10 below); other colour %.1f%%, by more than one step %.2f%%\n", direction ? "from" : "to", count, exact_time, sum_time, quick_time, gaps[compared / 2], gaps[compared * 9 / 10], 100. * other / compared, 100. * far / compared);
        printf("   best tile: exact %.2f min; the quick picture's best tile really has %.2f min. Bound broken at %zu tiles.", of_exact[best_exact], of_exact[best_quick], violated);
        float *sorted = malloc(4 * tiles); memcpy(sorted, of_quick, 4 * tiles); qsort(sorted, tiles, 4, rising);
        // the direct walk and the hours between make "to" values uncertain: the threshold comes from the exact values of the quick picture's best tiles
        for (int best = 1; best <= 1000; best *= 10) { float *ex = malloc(4 * (size_t)best * 4 + 4 * tiles); size_t n = 0; for (size_t tile = 0; tile < tiles && n < tiles; tile++) if (of_quick[tile] <= sorted[best - 1]) ex[n++] = of_exact[tile]; qsort(ex, n, 4, rising); const float threshold = ex[best - 1] + .55f; free(ex);
            size_t left = 0; for (int32_t block = 0; block < blocks; block++) if (day_mean(bound + 24 * (size_t)block) <= threshold) left += BLOCK; printf(" %d best proven with %zu exact tiles;", best, left); }
        printf("\n"); free(sorted); free(exact); free(quick); free(bound); free(sums); free(of_quick); free(of_exact); free(gaps);
    }
    return 0;
}
