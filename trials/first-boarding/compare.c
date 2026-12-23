// Values of an engine at many places for comparing: compare <dump> <before> <kind> <after> <places> <every n-th tile> <processes> <out>
#include ENGINE
#ifdef WIDE
#include "places.h"
#endif
#include "host.h"
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>
#include <math.h>
int main(int argc, char **argv) {
    load_base(argv[1]); int32_t table[3]; char text[600];
    for (int day = 0; day < 3; day++) { int same = 0; while (strcmp(argv[2 + same], argv[2 + day])) same++; if (same < day) { table[day] = table[same]; continue; } snprintf(text, 600, "%s/%s", argv[1], argv[2 + day]); Day x = load_day(text); table[day] = load_table_(&x, 0, CLOCK_LIMIT); }
    if (choose_days(table[0], table[1], table[2])) return 1;
    const int every = atoi(argv[6]), processes = atoi(argv[7]); size_t count = 0, entries = 0; int32_t *sample = malloc(4 * NT);
    for (size_t tile = 0; tile < NT; tile += (size_t)every) if (TO[tile] < TO[tile + 1]) { sample[count++] = (int32_t)tile; entries += TO[tile + 1] - TO[tile]; }
    int32_t *first = malloc(4 * (count + 1)), *at = malloc(4 * entries), *walk = malloc(4 * entries), *direct = malloc(4 * count), filled = 0; first[0] = 0;
    for (size_t index = 0; index < count; index++) { for (uint32_t entry = TO[sample[index]]; entry < TO[sample[index] + 1]; entry++) { at[filled] = TS[entry]; walk[filled++] = TW[entry]; } first[index + 1] = filled; direct[index] = NEVER; }
    double north[100], east[100]; int places = 0; char name[40]; FILE *file = fopen(argv[5], "r"); while (fscanf(file, "%39s %lf %lf", name, &north[places], &east[places]) == 3) places++; fclose(file);
    int32_t *near = calloc(4, 101), *ns = malloc(4 * 400000), *nw = malloc(4 * 400000);
    for (int place = 0; place < places; place++) { size_t home = 0; double least = 1e18; const double narrower = cos(north[place] * M_PI / 180);
        for (size_t tile = 0; tile < NT; tile++) { const double y = TLA[tile] / 1e7 - north[place], x = (TLO[tile] / 1e7 - east[place]) * narrower; if (x * x + y * y < least) { least = x * x + y * y; home = tile; } }
        near[place + 1] = near[place]; for (uint32_t entry = TO[home]; entry < TO[home + 1]; entry++) { ns[near[place + 1]] = TS[entry]; nw[near[place + 1]++] = TW[entry]; } }
    const size_t each = 48 * count; uint16_t *out = mmap(0, each * 2 * places, PROT_READ | PROT_WRITE, MAP_SHARED | MAP_ANONYMOUS, -1, 0); double *spent = mmap(0, 4096, PROT_READ | PROT_WRITE, MAP_SHARED | MAP_ANONYMOUS, -1, 0);
#ifdef WIDE
    const int step = COLUMNS;
#else
    const int step = 1;
#endif
    const int jobs = 2 * ((places + step - 1) / step);
    for (int process = 0; process < processes; process++) if (!fork()) {
        for (int job = process; job < jobs; job += processes) { const int direction = job % 2, from = job / 2 * step; double t0 = now(), t1 = 0;
#ifdef WIDE
            int32_t offsets[COLUMNS + 1] = { 0 }; int32_t *s = malloc(4 * 400000), *w = malloc(4 * 400000);
            for (int c = 0; c < COLUMNS; c++) { const int p = from + c < places ? from + c : places - 1; offsets[c + 1] = offsets[c]; for (int e = near[p]; e < near[p + 1]; e++) { s[offsets[c + 1]] = ns[e]; w[offsets[c + 1]++] = nw[e]; } }
            const int result = scan_places(direction, offsets, s, w); if (result) { fprintf(stderr, "scan_places %d\n", result); _exit(1); }
            spent[8 * process] += now() - t0;
            for (int c = 0; c < COLUMNS && from + c < places; c++) { t0 = now(); if (take_place(c, direction)) { fprintf(stderr, "take_place\n"); _exit(1); } spent[8 * process + 1] += now() - t0; t0 = now(); evaluate_tiles(count, first, at, walk, direct, 0, out + (size_t)(2 * (from + c) + direction) * 24 * count); spent[8 * process + 2] += now() - t0; }
#else
            if (scan(direction, near[from + 1] - near[from], ns + near[from], nw + near[from], 1) < 0) { fprintf(stderr, "scan\n"); _exit(1); }
            spent[8 * process] += now() - t0; t0 = now(); evaluate_tiles(count, first, at, walk, direct, 0, out + (size_t)(2 * from + direction) * 24 * count); spent[8 * process + 2] += now() - t0;
#endif
        } _exit(0); }
    int status, failed = 0; while (wait(&status) > 0) failed |= status; if (failed) return 1;
    double sum[3] = { 0 }; for (int p = 0; p < processes; p++) for (int k = 0; k < 3; k++) sum[k] += spent[8 * p + k];
    printf("%d places, %zu tiles; seconds: search %.1f, taking over %.1f, tiles %.1f\n", places, count, sum[0], sum[1], sum[2]);
    file = fopen(argv[8], "wb"); fwrite(out, 1, each * 2 * places, file); fclose(file); return 0;
}
