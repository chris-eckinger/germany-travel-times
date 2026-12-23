// Ready-made lists of the joined page, step 3: packs the sums of one list and view (list_sums.c) into the file the site serves (region_list.c), reads it back
// the way the page does, compares, and measures it against the exact means.
//   pack_region_list <folder with the walks: all or deutschlandticket in that of list_inputs.mjs> <folder of list_inputs.mjs> <folder of list_sums> <list> <from|to> <description, JSON> <file> [tile step, station step, worth, price, largest]
// Writes one line to the standard output: the size and the quality, as JSON.   clang -O3 -march=native -ffp-contract=off -w -o pack_region_list pack_region_list.c -lm
#include "region_list.c"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>
typedef struct { int32_t count; const int32_t *offsets, *stations; const uint16_t *seconds; } Piece;
static struct { float station_step, tile_step, worth; } fineness = { 2.0f, 2.4f, 80 };
static void stop(const char *text, const char *detail) { fprintf(stderr, "pack_region_list: %s %s\n", text, detail); exit(1); }
static const void *view(const char *folder, const char *name, size_t *count, size_t width) { char path[700]; snprintf(path, 700, "%s/%s", folder, name); const int file = open(path, O_RDONLY); struct stat about; if (file < 0 || fstat(file, &about)) stop("cannot open", path); if (count) *count = (size_t)about.st_size / width; void *at = about.st_size ? mmap(0, (size_t)about.st_size, PROT_READ, MAP_PRIVATE, file, 0) : (void *)8; if (at == MAP_FAILED) stop("cannot read", path); close(file); return at; }
static void *room(size_t bytes) { void *at = calloc(1, bytes + 16); if (!at) stop("no memory", ""); return at; }
static void choose_stations(const Piece *t, int32_t station_limit, const float *value, uint8_t *keep, float worth) {
    float *gain = malloc(4 * (size_t)station_limit);
    for (int round = 0; round < 8; round++) {
        memset(gain, 0, 4 * (size_t)station_limit);
        for (int tile = 0; tile < t->count; tile++) { float best[HOURS], second[HOURS]; int which[HOURS]; for (int h = 0; h < HOURS; h++) { best[h] = second[h] = 1e9f; which[h] = 0; }
            for (int e = t->offsets[tile]; e < t->offsets[tile + 1]; e++) { const int s = t->stations[e]; if (!keep[s]) continue; const float walk = t->seconds[e] / 60.0f, *v = value + HOURS * (size_t)s; for (int h = 0; h < HOURS; h++) { const float x = v[h] + walk; const int first = x < best[h]; second[h] = first ? best[h] : x < second[h] ? x : second[h]; which[h] = first ? s : which[h]; best[h] = first ? x : best[h]; } }
            for (int h = 0; h < HOURS; h++) if (best[h] < 1e8f) gain[which[h]] += second[h] > 1e8f ? 6 : fminf(1.5f, (second[h] - best[h]) / (best[h] < 150 ? 3 : best[h] / 50)); }
        const float least = round >= 6 ? worth : worth * (round + 1) / 8;
        for (int s = 0; s < station_limit; s++) if (keep[s] && ((s * 2654435761u >> 20) & 1) == (uint32_t)(round & 1) && gain[s] < least) keep[s] = 0;
    }
    free(gain);
}
static void typical_courses(double matrix[HOURS][HOURS], Layer *layer) {       // the eigenvectors, the largest first (Jacobi)
    static double v[HOURS][HOURS]; memset(v, 0, sizeof v); for (int i = 0; i < HOURS; i++) v[i][i] = 1;
    for (int sweep = 0; sweep < 40; sweep++) for (int p = 0; p < HOURS; p++) for (int q = p + 1; q < HOURS; q++) { if (fabs(matrix[p][q]) < 1e-9) continue; double t = (matrix[q][q] - matrix[p][p]) / (2 * matrix[p][q]); t = (t >= 0 ? 1 : -1) / (fabs(t) + sqrt(t * t + 1)); const double c = 1 / sqrt(t * t + 1), s = t * c;
        for (int k = 0; k < HOURS; k++) { const double x = matrix[k][p], y = matrix[k][q]; matrix[k][p] = c * x - s * y; matrix[k][q] = s * x + c * y; } for (int k = 0; k < HOURS; k++) { const double x = matrix[p][k], y = matrix[q][k]; matrix[p][k] = c * x - s * y; matrix[q][k] = s * x + c * y; }
        for (int k = 0; k < HOURS; k++) { const double x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; } }
    char used[HOURS] = { 0 }; for (int i = 0; i < HOURS; i++) { int best = -1; for (int j = 0; j < HOURS; j++) if (!used[j] && (best < 0 || matrix[j][j] > matrix[best][best])) best = j; used[best] = 1; for (int h = 0; h < HOURS; h++) layer->course[i][h] = (float)v[h][best]; }
}

static int step_of(double value) { int step = 0; while (step < 14 && value >= BORDERS[step]) step++; return step; }
int main(int argc, char **argv) {
    if (argc < 8) stop("usage: see the top of", "pack_region_list.c");
    const char *walks = argv[1], *inputs = argv[2], *results = argv[3]; const int list = atoi(argv[4]); to_place = !strcmp(argv[5], "to"); char name[100]; size_t tiles, blocks, stations, count;
    if (argc > 8) fineness.tile_step = atof(argv[8]); if (argc > 9) fineness.station_step = atof(argv[9]); if (argc > 10) fineness.worth = atof(argv[10]); if (argc > 11) rounding.price_tiles = atof(argv[11]); if (argc > 12) rounding.largest = atof(argv[12]);
    const uint32_t *order = view(inputs, "order.u4", &tiles, 4), *block = view(inputs, "blocks.u4", &blocks, 16), *access = view(walks, "access_offsets.u4", 0, 4), *row_station = view(results, "stations.u4", &stations, 4); const int32_t *access_station = view(walks, "access_stations.i4", 0, 4), *station_order = view(inputs, "station_order.i4", &count, 4); const int32_t *access_seconds = view(walks, "access_seconds.i4", 0, 4); const uint16_t *east_of = view(inputs, "station_points.u2", 0, 2);
    if (count != stations) stop("the stations of the regions are not those of the sums", ""); snprintf(name, 100, "sums-%d.u4", list); const uint32_t *sums = view(results, name, &count, 4); if (count != HOURS * (tiles + stations)) stop("the sums do not fit", "");
    // the list: places and weights; the hours without a connection as the largest sets
    snprintf(name, 100, "%s/lists.txt", inputs); FILE *file = fopen(name, "r"); if (!file) { char path[700]; snprintf(path, 700, "%s/lists.txt", inputs); file = fopen(path, "r"); } int places = 0, place[4096], weight[4096]; double weight_sum = 0;
    for (int at = 0; at <= list; at++) { if (!file || fscanf(file, "%d", &places) != 1 || places > 4096) stop("lists.txt lacks this list", ""); for (int i = 0; i < places; i++) fscanf(file, "%d %d", &place[i], &weight[i]); } fclose(file);
    uint32_t *sets = room(4 * MOST_LAYERS * tiles); uint8_t *set_count = room(tiles);
    for (int i = 0; i < places; i++) { weight_sum += weight[i]; snprintf(name, 100, "gaps-%d.u4", place[i]); const uint32_t *gap = view(results, name, &count, 8);
        for (size_t at = 0; at < count; at++) { const uint32_t tile = gap[2 * at], hours = gap[2 * at + 1]; uint32_t *held = sets + (size_t)MOST_LAYERS * tile; int number = set_count[tile], is_inside = 0, kept = 0; for (int j = 0; j < number; j++) is_inside |= !(hours & ~held[j]); if (is_inside) continue;
            for (int j = 0; j < number; j++) if (held[j] & ~hours) held[kept++] = held[j]; if (kept == MOST_LAYERS) stop("too many different hours without a connection at one tile", ""); held[kept++] = hours; set_count[tile] = kept; } if (count) munmap((void *)gap, 8 * count); }
    // the walks with the numbers of the regions' stations; the values at the stations
    int32_t last = 0; for (size_t s = 0; s < stations; s++) if ((int32_t)row_station[s] > last) last = row_station[s]; int32_t *new_number = room(4 * ((size_t)last + 1)), *row_of = room(4 * ((size_t)last + 1)); memset(new_number, 0xFF, 4 * ((size_t)last + 1)); for (size_t s = 0; s < stations; s++) { row_of[row_station[s]] = s; new_number[station_order[s]] = s; }
    const size_t entries = access[tiles]; int32_t *offsets = room(4 * (tiles + 1)), *station = room(4 * entries), *seconds = room(4 * entries), *some_offsets = room(4 * (tiles + 1)), *some_stations = room(4 * entries); uint16_t *some_seconds = room(2 * entries); int32_t filled = 0, some = 0, some_tiles = 0; uint8_t *keep = room(stations);
    for (size_t at = 0; at < tiles; at++) { const uint32_t tile = order[at]; const int is_blank = set_count[at] && sets[MOST_LAYERS * at] == ALL_DAY; offsets[at] = filled; for (uint32_t e = access[tile]; e < access[tile + 1]; e++) { const int32_t s = new_number[access_station[e]]; if (s < 0) stop("a tile names a station the regions do not have", ""); station[filled] = s; seconds[filled++] = access_seconds[e]; if (!is_blank) { some_stations[some] = s; some_seconds[some++] = access_seconds[e] > 65535 ? 65535 : access_seconds[e]; keep[s] = 1; } } if (!is_blank) some_offsets[++some_tiles] = some; }
    offsets[tiles] = filled; float *station_exact = room(96 * stations); for (size_t s = 0; s < stations; s++) for (int h = 0; h < HOURS; h++) station_exact[HOURS * s + h] = (float)(sums[HOURS * (tiles + row_of[station_order[s]]) + h] / weight_sum);
    make_scale(); const Piece visible = { some_tiles, some_offsets, some_stations, some_seconds }; choose_stations(&visible, stations, station_exact, keep, fineness.worth); free(some_offsets); free(some_stations); free(some_seconds);
    // regions and their classes
    uint32_t regions = blocks / 3; memset(&head, 0, sizeof head); head.regions = regions; head.stations = stations; head.station_step = fineness.station_step; head.tile_step = fineness.tile_step; for (size_t s = 0; s < stations; s++) head.stations_kept += keep[s];
    size_t largest_block = 1; for (uint32_t r = 0; r < regions; r++) { const uint32_t *of = block + 12 * r; uint32_t here = of[3] + of[7] + of[11]; if (of[0] != r) stop("blocks.u4 is out of order", ""); const uint32_t named = here ? offsets[of[2] + here] - offsets[of[2]] : 0; if (here > head.most_tiles) head.most_tiles = here; if (named > head.most_entries) head.most_entries = named; for (int c = 0; c < 3; c++) if (of[4 * c + 3] > largest_block) largest_block = of[4 * c + 3]; }
    float *exact = room(96 * largest_block); uint16_t *made = room(48 * tiles), *back = room(48 * largest_block); const size_t mark_room = largest_block * 4 + 1000; uint32_t *marks = room(12 * mark_room), *marks_back = room(12 * mark_room);
    if (make_room()) stop("no memory", "for the regions"); const size_t length = (strlen(argv[6]) + 3) / 4 * 4; uint8_t *out = room(length + 12 * tiles + 40000000), *head_at = out + DESCRIPTION_AT + length, *courses_at = head_at + sizeof head; Section *section = (Section *)(courses_at + COURSES_BYTES); uint8_t *models_at = (uint8_t *)(section + 3 * regions);
    static double seen[2][HOURS][HOURS]; static TileModels learnt; models_start(&tile_models); layer_start(&stations_layer);
    for (int k = 0; k < HOURS; k++) for (int h = 0; h < HOURS; h++) stations_layer.course[k][h] = tiles_layer.course[k][h] = (float)(sqrt((k ? 2 : 1) / 24.0) * cos(M_PI * (h + 0.5) * k / 24)); float cosines[HOURS][HOURS]; memcpy(cosines, tiles_layer.course, sizeof cosines);
    // Three times: with cosines as daily courses, which shows the typical ones; with those, which shows the start of the models; and for good.
    uint8_t *end = 0; uint8_t *scrap = room(12 * tiles + 40000000);
    for (int pass = 0; pass < 3; pass++) {
        if (pass == 1) { static Layer typical; typical_courses(seen[1], &typical); for (int i = 0; i < HOURS * HOURS; i++) courses_at[i] = (uint8_t)(int8_t)lrintf(typical.course[i / HOURS][i % HOURS] * 127); typical_courses(seen[0], &typical); for (int i = 0; i < HOURS * HOURS; i++) courses_at[HOURS * HOURS + i] = (uint8_t)(int8_t)lrintf(typical.course[i / HOURS][i % HOURS] * 127); }
        if (pass == 2) { encoder_start(models_at); do_first_models(1, &learnt); for (int i = 0; i < 5; i++) shift_low(); head.models_bytes = coded_at; do { decoder_start(models_at, head.models_bytes); do_first_models(0, &first_models); } while (0); }
        models_start(&tile_models); layer_start(&stations_layer); if (pass) { take_courses((const int8_t *)courses_at, &tile_models); take_courses((const int8_t *)courses_at, &first_models); } else { memcpy(tiles_layer.course, cosines, sizeof cosines); memcpy(stations_layer.course, cosines, sizeof cosines); stations_layer.step = head.station_step; tiles_layer.step = head.tile_step; }
        for (size_t s = 0; s < stations; s++) work.number[s] = -1; for (int i = 0; i < CELLS * CELLS; i++) work.cell[i] = -1; rounding.collect = pass ? 0 : seen;
        uint8_t *at = pass == 2 ? models_at + head.models_bytes : scrap; encoder_start(at); if (do_stations(1, east_of, east_of + stations, station_exact, keep)) stop("the stations could not be written", ""); for (int i = 0; i < 5; i++) shift_low(); head.stations_bytes = coded_at; at += coded_at;
        for (uint32_t r = 0; r < regions; r++) { open_region();
            for (int c = 0; c < 3; c++) { const uint32_t *of = block + 4 * (3 * r + c), from = of[2], here = of[3]; uint32_t marked = 0; if (of[1] != (uint32_t)c) stop("blocks.u4 is out of order", "");
                for (uint32_t layer = 0; ; layer++) { const uint32_t before = marked; for (uint32_t i = 0; i < here; i++) if (set_count[from + i] > layer) { if (marked == mark_room) stop("too many hours without a connection", ""); marks[3 * marked] = layer; marks[3 * marked + 1] = i; marks[3 * marked++ + 2] = sets[(size_t)MOST_LAYERS * (from + i) + layer]; } if (marked == before) break; }
                for (size_t i = 0; i < (size_t)HOURS * here; i++) exact[i] = (float)(sums[(size_t)HOURS * from + i] / weight_sum);
                if (pass == 2) start_section(); else { work.far_before = 0; work.values_sum = 1; } encoder_start(pass == 2 ? at : scrap); if (do_class(1, here, offsets + from, station, seconds, exact, made + (size_t)HOURS * from, marks, mark_room, marked) < 0) stop("a region could not be written", ""); for (int i = 0; i < 5; i++) shift_low();
                if (pass == 2) { section[3 * r + c] = (Section){ (uint32_t)coded_at, work.values_sum }; at += coded_at; } } }
        if (pass == 1) memcpy(&learnt, &tile_models, sizeof learnt); end = at; }
    const size_t size = (size_t)(end - out); memcpy(out, MAGIC, 8); const uint32_t length4 = length; memcpy(out + 12, &length4, 4); memset(out + DESCRIPTION_AT, ' ', length); memcpy(out + DESCRIPTION_AT, argv[6], strlen(argv[6])); memcpy(head_at, &head, sizeof head); const uint32_t sum = sum_of_bytes(out + 12, size - 12); memcpy(out + 8, &sum, 4);
    // read back as the page does, and measure
    if (begin(out, size, to_place, regions, stations, east_of, east_of + stations)) stop("the file cannot be read back:", argv[7]);
    static const double SHARE[4] = { 0.4, 0.2, 0.4, 0 }; double hours = 0, hours_right = 0, shown = 0, shown_right = 0, error = 0, largest = 0, largest_shown = 0, near = 0, near_error = 0, two = 0; size_t blank = 0;
    for (uint32_t r = 0; r < regions; r++) { open_region();
        for (int c = 0; c < 3; c++) { const uint32_t *of = block + 4 * (3 * r + c), from = of[2], here = of[3]; const int32_t marked = add_class(r, c, here, offsets + from, station, seconds, back, marks_back, mark_room); if (marked < 0 || memcmp(back, made + (size_t)HOURS * from, 48 * (size_t)here)) stop("the file does not come back as it was written:", argv[7]);
            int32_t expected = 0; for (uint32_t i = 0; i < here; i++) expected += set_count[from + i]; if (expected != marked) stop("hours without a connection are wrong:", argv[7]); for (int32_t i = 0; i < marked; i++) if (sets[(size_t)MOST_LAYERS * (from + marks_back[3 * i + 1]) + marks_back[3 * i]] != marks_back[3 * i + 2]) stop("hours without a connection are wrong:", argv[7]);
            for (uint32_t i = 0; i < here; i++) { if (set_count[from + i] && sets[(size_t)MOST_LAYERS * (from + i)] == ALL_DAY) { blank++; continue; }
                double right = 0, read = 0; for (int h = 0; h < HOURS; h++) { const double a = sums[(size_t)HOURS * (from + i) + h] / weight_sum, b = back[(size_t)HOURS * i + h] / 16.0, share = SHARE[DAYPART[h]] / DAYPART_HOURS[DAYPART[h]], off = fabs(a - b); hours++; hours_right += step_of(a) == step_of(b); error += off; if (off > largest) largest = off; right += share * a; read += share * b; }
                const int apart = abs(step_of(right) - step_of(read)); shown++; shown_right += !apart; two += apart > 1; if (fabs(right - read) > largest_shown) largest_shown = fabs(right - read); if (right < 240) { near++; near_error += fabs(right - read); } } } }
    file = fopen(argv[7], "wb"); if (!file || fwrite(out, 1, size, file) != size || fclose(file)) stop("cannot write", argv[7]);
    printf("{\"bytes\":%zu,\"stations_bytes\":%u,\"stations\":%u,\"blank_tiles\":%.4f,\"hours_in_step\":%.4f,\"shown_in_step\":%.4f,\"shown_two_steps_off\":%.0f,\"mean_error_minutes\":%.2f,\"largest_error_minutes\":%.0f,\"largest_shown_error_minutes\":%.0f,\"tiles_under_4_hours\":%.0f,\"their_shown_error_minutes\":%.2f}\n", size, head.stations_bytes, head.stations_kept, (double)blank / tiles, hours_right / hours, shown_right / shown, two, error / hours, largest, largest_shown, near, near ? near_error / near : 0);
    return 0;
}
