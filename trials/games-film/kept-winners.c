// inputs.h: trials/search on the branch claude/research-search
// Kept winners: for a new place only those walks of a tile are looked at whose stop was the best one, in some hour, from one of a few earlier places.
//   winners INPUTS KIND DIRECTION TILE,TILE,... EARLIER [FILE]     the first EARLIER places find the winners, the others are worked out with and without the rest
//   FILE: the winners are written there; with EARLIER 0 they are read from there, so those of another day or direction can be used (joined by commas: all of them)
#include "engine/engine.c"
#include "engine/walks.c"
#include "inputs.h"
static void take(int32_t tiles, const int32_t *o, const int32_t *s, const int32_t *w) { if (begin_walks(tiles, o[tiles])) stop("begin_walks", ""); for (int32_t f = 0; f < tiles; f += 16384) if (add_walks(tiles - f < 16384 ? tiles - f : 16384, o + f, s, w)) stop("add_walks", ""); }
static int colour(float m) { static const float B[] = { 15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080 }; int f = 0; while (f < 14 && m >= B[f]) f++; return f; }
static int rising(const void *a, const void *b) { const float x = *(const float *)a, y = *(const float *)b; return (x > y) - (x < y); }
int main(int n, char **a) {
    load_inputs(a[1], atoi(a[2])); const int32_t direction = atoi(a[3]); int32_t places[64]; const int count = parse_places(a[4], places, 64), early = atoi(a[5]), later = count - early;
    const int32_t entries = access_offsets[tile_count]; uint8_t *won = calloc(entries, 1); uint16_t *hours = malloc(48 * (size_t)station_count), *minutes = malloc(48 * (size_t)tile_count); const int32_t no_walk = 0; const double start = now_seconds(); double searching = 0;
    for (int p = 0; p < early; p++) { const int32_t f = access_offsets[places[p]]; const double t0 = now_seconds(); if (scan(direction, access_offsets[places[p] + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", ""); searching += now_seconds() - t0;
        for (int32_t s = 0; s < station_count; s++) if (direction == DIRECTION_TO_PLACE) every_second_means_to_place(1, &s, &no_walk, NEVER, hours + 24 * (size_t)s); else every_second_means_from_place(1, &s, &no_walk, NEVER, hours + 24 * (size_t)s);
        for (int32_t t = 0; t < tile_count; t++) for (int h = 5; h < 23; h++) { int32_t best = -1, least = 1 << 30; for (int32_t e = access_offsets[t]; e < access_offsets[t + 1]; e++) { const int32_t v = 60 * hours[24 * (size_t)access_stations[e] + h] + access_seconds[e]; if (v < least) { least = v; best = e; } } if (best >= 0) won[best] = 1; } }
    if (early) printf("finding the winners: %.2f s per place besides the search, one core\n", (now_seconds() - start - searching) / early);
    if (n > 6 && early) { FILE *f = fopen(a[6], "wb"); fwrite(won, 1, entries, f); fclose(f); }
    if (n > 6 && !early) for (char *name = strtok(a[6], ","); name; name = strtok(0, ",")) { FILE *f = fopen(name, "rb"); if (!f) stop("no file", name); uint8_t *more = malloc(entries); if (fread(more, 1, entries, f) != (size_t)entries) stop("short file", name); fclose(f); for (int32_t e = 0; e < entries; e++) won[e] |= more[e]; free(more); }
    int32_t *o = malloc(4 * (size_t)(tile_count + 1)), *s = malloc(4 * (size_t)entries), *w = malloc(4 * (size_t)entries), at = 0;
    for (int32_t t = 0; t < tile_count; t++) { o[t] = at; for (int32_t e = access_offsets[t]; e < access_offsets[t + 1]; e++) if (won[e]) { s[at] = access_stations[e]; w[at++] = access_seconds[e]; } } o[tile_count] = at;
    float *exact = malloc(4 * (size_t)tile_count * later), *off = malloc(4 * (size_t)tile_count); double full = 0, less = 0; take(tile_count, access_offsets, access_stations, access_seconds);
    for (int turn = 0; turn < 2; turn++) { if (turn) take(tile_count, o, s, w); double right = 0, all = 0, far = 0; float p90 = 0, p99 = 0;
        for (int p = 0; p < later; p++) { const int32_t place = places[early + p], f = access_offsets[place]; walk_straight(place); if (scan(direction, access_offsets[place + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", "");
            const double began = now_seconds(); evaluate_walks(tile_count, 0, 0, direct_walk, minutes); *(turn ? &less : &full) += now_seconds() - began; size_t m = 0;
            for (int32_t t = 0; t < tile_count; t++) { int sum = 0; for (int h = 6; h < 22; h++) sum += minutes[24 * (size_t)t + h]; const float v = sum / 16.f, x = exact[(size_t)tile_count * p + t]; if (!turn) exact[(size_t)tile_count * p + t] = v; else if (x < 600) { const int c = abs(colour(v) - colour(x)); right += !c; far += c > 1; all++; off[m++] = fabsf(v - x); } }
            if (turn) { qsort(off, m, 4, rising); p90 += off[m * 9 / 10] / later; p99 += off[m * 99 / 100] / later; } }
        if (turn) printf("%s, winners of %d earlier places, %d new ones: %.1f of %.1f walks per tile kept; right colour %.2f%%, more than one step %.3f%%, 9 of 10 below %.1f, 99 of 100 below %.1f min; tiles %.3f instead of %.3f s\n", direction ? "from" : "to", early, later, (double)at / tile_count, (double)entries / tile_count, 100 * right / all, 100 * far / all, p90, p99, less / later, full / later); }
    return 0; }
