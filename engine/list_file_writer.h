// Writing a list file (list_file.c); only for the build. Everything is worked out twice: the first time with cosines as
// the daily courses, which shows the courses that are typical of this view; the second time with those.
#include "list_file.c"
// How fine. station_step, tile_step: in units of the scale. worth: what a station must improve to be in the file.
static struct { float station_step, tile_step, worth; } fineness = { 1.4f, 1.2f, 40 };
// The stations worth their place: those without which many tiles would be predicted clearly worse.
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
static void encode_courses(uint8_t *to) { for (int i = 0; i < HOURS * HOURS; i++) { to[i] = (uint8_t)(int8_t)lrintf(stations_layer.course[i / HOURS][i % HOURS] * 127); to[HOURS * HOURS + i] = (uint8_t)(int8_t)lrintf(tiles_layer.course[i / HOURS][i % HOURS] * 127); } take_courses((const int8_t *)to); }

// tiles: the whole tile list in one piece. exact: per tile 24 means in minutes; station_exact: per station the same for a
// place 0 seconds from it. named: per station whether a tile names it; is changed to whether it is in the file.
// gap_*: per place the tiles (rising numbers) with hours without a connection, and the hours as bits.
// made: 24 values per tile as they will be read back, in 1/16 minutes. Returns the size of the file, 0 without memory.
static size_t round_0_bytes;                                       // where round 0 ends, for the notes
static size_t write_list_file(int to_place, const Piece *tiles, int32_t station_limit, const float *exact, const float *station_exact, uint8_t *named,
    int place_count, const uint32_t *gap_counts, uint32_t *const *gap_tiles, uint32_t *const *gap_hours, const char *description, uint8_t *file, uint16_t *made) {
    static double seen[2][HOURS][HOURS]; memset(seen, 0, sizeof seen); make_scale(); choose_stations(tiles, station_limit, station_exact, named, fineness.worth);
    const uint32_t length = strlen(description); uint8_t *head_at = file + DESCRIPTION_AT + length, *courses_at = head_at + sizeof(Head), *coded_from = courses_at + COURSES_BYTES;
    // how many stations and access entries each round brings
    memset(&head, 0, sizeof head); head.tile_count = tiles->count; head.station_step = fineness.station_step; head.tile_step = fineness.tile_step;
    uint8_t *known = calloc(station_limit, 1); uint32_t *in_round = malloc(4 * (size_t)tiles->count), *some_tiles = malloc(4 * (size_t)tiles->count), *some_hours = malloc(4 * (size_t)tiles->count); if (!known || !in_round || !some_tiles || !some_hours) return 0;
    int32_t tiles_in_round[2] = { 0, 0 };
    for (int round = 0; round < 2; round++) for (int32_t tile = 0; tile < tiles->count; tile++) if (tiles->rounds[tile] == round) { in_round[tile] = tiles_in_round[round]++; for (int32_t e = tiles->offsets[tile]; e < tiles->offsets[tile + 1]; e++) { const int32_t s = tiles->stations[e]; if (!named[s]) continue; head.entries[round]++; if (!known[s]) { known[s] = 1; head.stations_kept[round]++; } } }
    for (int k = 0; k < HOURS; k++) for (int h = 0; h < HOURS; h++) stations_layer.course[k][h] = tiles_layer.course[k][h] = (float)(sqrt((k ? 2 : 1) / 24.0) * cos(M_PI * (h + 0.5) * k / 24));
    int failed = 0;
    for (int pass = 0; pass < 2 && !failed; pass++) {
        if (pass) { typical_courses(seen[1], &stations_layer); typical_courses(seen[0], &tiles_layer); }
        encode_courses(courses_at); rounding.collect = pass ? 0 : seen; failed = make_room(to_place, tiles->count, station_limit); encoder_start(coded_from);
        for (int round = 0; round < 2 && !failed; round++) {
            begin_round(round); name_piece(round, tiles); head.tables_sum[round] = work.tables_sum;
            failed = do_stations(1, round, station_exact, named); if (!failed) failed = do_piece(1, round, 0, tiles, exact, made);
            head.values_sum[round] = work.values_sum;
            for (int place = 0; place < place_count && !failed; place++) { uint32_t count = 0; for (uint32_t i = 0; i < gap_counts[place]; i++) if (tiles->rounds[gap_tiles[place][i]] == round) { some_tiles[count] = in_round[gap_tiles[place][i]]; some_hours[count++] = gap_hours[place][i]; }
                code_number(1, work.gap_digits[1], count); failed = do_gaps(1, count, tiles_in_round[round], some_tiles, some_hours); }
            if (!round) round_0_bytes = coded_at; }
        for (int i = 0; i < 5; i++) shift_low();
        free_taken();
    }
    rounding.collect = 0; free(known); free(in_round); free(some_tiles); free(some_hours); if (failed) return 0;
    const size_t size = coded_from + coded_at - file; memcpy(file, MAGIC, 8); memcpy(file + 12, &length, 4); memcpy(file + DESCRIPTION_AT, description, length); memcpy(head_at, &head, sizeof head);
    const uint32_t sum = sum_of_bytes(file + 12, size - 12); memcpy(file + 8, &sum, 4);
    return size;
}

// Reads a file back the way the page does, the tile list in pieces of piece_tiles. rounds_wanted: 1 (with the coarse tile
// list) or 2. gap_*: as above, room for every tile; may be 0 when there are no places. Returns 0 or an error of list_file.c.
static int read_list_file(uint8_t *file, size_t size, int to_place, int32_t whole_tile_count, const Piece *tiles, int32_t station_limit, int rounds_wanted, int32_t piece_tiles, int place_count, uint32_t *gap_counts, uint32_t **gap_tiles, uint32_t **gap_hours, uint16_t *back) {
    int32_t *offsets = malloc(4 * (size_t)(piece_tiles + 1)); uint32_t *some_tiles = malloc(4 * (size_t)tiles->count), *some_hours = malloc(4 * (size_t)tiles->count), *of_round = malloc(4 * (size_t)tiles->count);
    int failed = begin(file, size, to_place, whole_tile_count, tiles->count, station_limit); for (int place = 0; place < place_count; place++) gap_counts[place] = 0;
    for (int round = 0; round < rounds_wanted && !failed; round++) { int32_t in_round = 0; for (int32_t tile = 0; tile < tiles->count; tile++) if (tiles->rounds[tile] == round) of_round[in_round++] = tile;
        begin_round(round);
        for (int step = 0; step < 2 && !failed; step++) { for (int32_t first = 0; first < tiles->count && !failed; first += piece_tiles) { const int32_t count = tiles->count - first < piece_tiles ? tiles->count - first : piece_tiles, entry = tiles->offsets[first]; for (int32_t i = 0; i <= count; i++) offsets[i] = tiles->offsets[first + i] - entry;
                if (!step) name_tiles(round, count, offsets, tiles->stations + entry, tiles->seconds + entry, tiles->latitude + first, tiles->longitude + first, tiles->rounds + first);
                else failed = tiles_of_round(round, first, count, offsets, tiles->stations + entry, tiles->seconds + entry, tiles->latitude + first, tiles->longitude + first, tiles->rounds + first, back + (size_t)first * HOURS); }
            if (!step) failed = stations_of_round(round); }
        for (int place = 0; place < place_count && !failed; place++) { const uint32_t count = count_of_place(); if (count > (uint32_t)in_round) { failed = ERROR_DAMAGED; break; } failed = no_connection_of_place(count, in_round, some_tiles, some_hours);
            // the two rounds together in rising order
            uint32_t a = gap_counts[place], b = count; gap_counts[place] += count; while (b) { const uint32_t tile = of_round[some_tiles[b - 1]]; if (a && gap_tiles[place][a - 1] > tile) { a--; gap_tiles[place][a + b] = gap_tiles[place][a]; gap_hours[place][a + b] = gap_hours[place][a]; } else { b--; gap_tiles[place][a + b] = tile; gap_hours[place][a + b] = some_hours[b]; } } }
        if (!failed) failed = end_round(round); }
    free_taken(); free(offsets); free(some_tiles); free(some_hours); free(of_round);
    return failed;
}
