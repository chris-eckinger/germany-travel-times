// Which of the longer walks are kept. A "line" is a sequence of stations that at least one trip of the day follows.
//   'a': all.   't': only from or to a train station.
//   'l': walking away from a stop, the next nearest stop is kept only when a line calls there that calls at no nearer kept stop
//        (today's walks included). Done for getting on and for getting off; a walk that one of the two needs is kept both ways.
//   'g': as 'l', but variants of a line count as one: a sequence belongs to a busier one when that one has at least 80% of its calls in
//        the same order. 'h': at least 50%.
//   'm': as 'g', and beyond half the limit only from or to a train station.
static int32_t *line_offsets[2], *line_lists[2], line_total;          // per station: the lines one can board (0), get off (1)
static int compare_lines(const void *a, const void *b) { const uint64_t x = *(const uint64_t *)a, y = *(const uint64_t *)b; return x < y ? -1 : x > y; }
static void find_lines(const char *folder, const char *day, int percent) {   // percent: calls a busier line has to share; 0: no grouping
    char name[64]; snprintf(name, sizeof name, "%s.bin", day); Container file = read_container(folder, name); int32_t trips, hops, count;
    const int32_t *first = stream(&file, "trip_first_station", &trips), *arrival = stream(&file, "hop_arrival_station", &hops); const uint16_t *lengths = stream(&file, "trip_hops", &count);
    const uint32_t size = 1u << 21; uint64_t *keys = calloc(size, 8); int32_t *numbers = malloc(4 * (size_t)size); uint64_t *calls[2]; int64_t total[2] = { 0, 0 }, room = 1 << 24; calls[0] = malloc(8 * (size_t)room); calls[1] = malloc(8 * (size_t)room); line_total = 0; const uint32_t most = 1u << 20; int32_t *line_first = malloc(4 * most), *line_hop = malloc(4 * most), *trips_of = calloc(most, 4);
    for (int32_t trip = 0, hop = 0; trip < trips; hop += lengths[trip++]) { uint64_t hash = 1469598103934665603ull ^ (uint64_t)first[trip]; hash *= 1099511628211ull; for (int32_t at = 0; at < lengths[trip]; at++) { hash = (hash ^ (uint64_t)(uint32_t)arrival[hop + at]) * 1099511628211ull; hash ^= hash >> 31; } hash |= 1;
        uint32_t slot = (uint32_t)(hash >> 20) & (size - 1); while (keys[slot] && keys[slot] != hash) slot = (slot + 1) & (size - 1); if (keys[slot]) { trips_of[numbers[slot]]++; continue; } trips_of[line_total] = 1; keys[slot] = hash; numbers[slot] = line_total; line_first[line_total] = trip; line_hop[line_total] = hop;
        if (total[0] + lengths[trip] > room) stop("too many calls", "");
        for (int32_t at = 0; at < lengths[trip]; at++) { calls[0][total[0]++] = (uint64_t)(at ? arrival[hop + at - 1] : first[trip]) << 32 | (uint32_t)line_total; calls[1][total[1]++] = (uint64_t)arrival[hop + at] << 32 | (uint32_t)line_total; } line_total++; }
    if (percent) {                                                      // the busiest first; each joins the kept line that shares most calls with it
        uint64_t *order = malloc(8 * (size_t)line_total); for (int32_t l = 0; l < line_total; l++) order[l] = (uint64_t)(0x7FFFFFFF - trips_of[l]) << 32 | (uint32_t)l; qsort(order, (size_t)line_total, 8, compare_lines);
        typedef struct { int32_t line, place, next; } Call; Call *kept = malloc(sizeof(Call) * (size_t)room); int32_t kept_calls = 0, groups = 0, *head = malloc(4 * (size_t)station_count), *group = malloc(4 * (size_t)line_total), *seen = malloc(4 * (size_t)line_total), *last = malloc(4 * (size_t)line_total), *shared = malloc(4 * (size_t)line_total);
        for (int32_t s = 0; s < station_count; s++) head[s] = -1; for (int32_t l = 0; l < line_total; l++) seen[l] = -1;
        for (int32_t n = 0; n < line_total; n++) { const int32_t l = (int32_t)(uint32_t)order[n], trip = line_first[l], length = lengths[trip] + 1; int32_t best = -1, best_shared = 0;
            for (int32_t at = 0; at < length; at++) { const int32_t s = at ? arrival[line_hop[l] + at - 1] : first[trip]; for (int32_t c = head[s]; c >= 0; c = kept[c].next) { const int32_t other = kept[c].line; if (seen[other] != l) { seen[other] = l; last[other] = -1; shared[other] = 0; } if (kept[c].place > last[other]) { last[other] = kept[c].place; if (++shared[other] > best_shared) { best_shared = shared[other]; best = other; } } } }
            if (best >= 0 && best_shared * 100 >= percent * length) { group[l] = best; continue; }
            group[l] = l; groups++; for (int32_t at = 0; at < length; at++) { const int32_t s = at ? arrival[line_hop[l] + at - 1] : first[trip]; if (kept_calls == room) stop("too many calls", ""); kept[kept_calls] = (Call){ l, at, head[s] }; head[s] = kept_calls++; } }
        for (int side = 0; side < 2; side++) for (int64_t at = 0; at < total[side]; at++) calls[side][at] = (calls[side][at] & 0xFFFFFFFF00000000ull) | (uint32_t)group[(uint32_t)calls[side][at]];
        fprintf(stderr, "%d groups of ", groups); free(order); free(kept); free(head); free(group); free(seen); free(last); free(shared); }
    free(line_first); free(line_hop); free(trips_of);
    for (int side = 0; side < 2; side++) { qsort(calls[side], (size_t)total[side], 8, compare_lines); line_offsets[side] = calloc((size_t)station_count + 1, 4); line_lists[side] = malloc(4 * (size_t)total[side]);
        for (int64_t at = 0; at < total[side]; at++) { line_offsets[side][(calls[side][at] >> 32) + 1]++; line_lists[side][at] = (int32_t)(uint32_t)calls[side][at]; } for (int32_t s = 0; s < station_count; s++) line_offsets[side][s + 1] += line_offsets[side][s]; free(calls[side]); }
    free(keys); free(numbers); free(file.bytes); fprintf(stderr, "%d lines\n", line_total);
}
static int by_seconds(const void *a, const void *b) { return compare_lines(a, b); }
static int by_train(int32_t a, int32_t b, int32_t seconds) { (void)seconds; return train_station[a] || train_station[b]; }
static double half_reach; static int far_by_train(int32_t a, int32_t b, int32_t seconds) { return seconds * 4.8 / 3.6 <= half_reach || by_train(a, b, 0); }
static Walks select_lines(const Walks *all) {
    uint8_t *keep = calloc((size_t)all->count + 1, 1); int32_t *mark = malloc(4 * (size_t)line_total); uint64_t *order = malloc(8 * 65536);
    for (int side = 0; side < 2; side++) { for (int32_t l = 0; l < line_total; l++) mark[l] = -1;
        for (int32_t s = 0; s < station_count; s++) {
            #define SEE(station) ({ int fresh = 0; for (int32_t c = line_offsets[side][station]; c < line_offsets[side][(station) + 1]; c++) if (mark[line_lists[side][c]] != s) { mark[line_lists[side][c]] = s; fresh = 1; } fresh; })
            SEE(s); for (int32_t at = short_offsets[s]; at < short_offsets[s + 1]; at++) SEE(short_targets[at]);
            int32_t n = 0; for (int32_t at = all->offsets[s]; at < all->offsets[s + 1]; at++) order[n++] = (uint64_t)all->seconds[at] << 32 | (uint32_t)at; qsort(order, (size_t)n, 8, by_seconds);
            for (int32_t at = 0; at < n; at++) if (SEE(all->targets[(uint32_t)order[at]])) keep[(uint32_t)order[at]] = 1; } }
    int32_t *where = malloc(4 * (size_t)station_count); uint8_t *both = malloc((size_t)all->count + 1); memcpy(both, keep, (size_t)all->count);         // the way back of a kept walk
    for (int32_t s = 0; s < station_count; s++) for (int32_t at = all->offsets[s]; at < all->offsets[s + 1]; at++) if (keep[at]) { const int32_t t = all->targets[at]; for (int32_t back = all->offsets[t]; back < all->offsets[t + 1]; back++) if (all->targets[back] == s) both[back] = 1; }
    Walks kept = { malloc(4 * ((size_t)station_count + 1)), malloc(4 * (size_t)all->count), malloc(4 * (size_t)all->count), 0 };
    for (int32_t s = 0; s < station_count; s++) { kept.offsets[s] = (int32_t)kept.count; for (int32_t at = all->offsets[s]; at < all->offsets[s + 1]; at++) if (both[at]) { kept.targets[kept.count] = all->targets[at]; kept.seconds[kept.count++] = all->seconds[at]; } } kept.offsets[station_count] = (int32_t)kept.count;
    free(keep); free(both); free(mark); free(order); free(where); return kept;
}
// Fuller lists for the tiles: to today's list come, from near to far, the served stops up to a limit where a line calls (grouped as in
// 'h') that no stop of the list so far has. With trains_only_beyond (metres), farther stops count only when they are train stations.
typedef struct { int32_t *offsets, *stations, *seconds; int64_t count; } Lists;
static Lists fuller_lists(int metres, int trains_only_beyond) {
    const double r = M_PI / 180e7, reach = (metres - 40) / 1.2, near = (trains_only_beyond - 40) / 1.2, cell = 0.02e7; const int rows = 420, columns = 600; const int32_t least_y = 470000000, least_x = 50000000;
    int32_t *heads = malloc(4 * (size_t)rows * columns), *next = malloc(4 * (size_t)station_count), *mark[2]; for (int at = 0; at < rows * columns; at++) heads[at] = -1;
    for (int side = 0; side < 2; side++) { mark[side] = malloc(4 * (size_t)line_total); for (int32_t l = 0; l < line_total; l++) mark[side][l] = -1; }
    for (int32_t s = 0; s < station_count; s++) if (served[s]) { const int at = ROW(s) * columns + COLUMN(s); next[s] = heads[at]; heads[at] = s; }
    int64_t room = (int64_t)access_offsets[tile_count] * 2; Lists lists = { malloc(4 * ((size_t)tile_count + 1)), malloc(4 * (size_t)room), malloc(4 * (size_t)room), 0 }; uint64_t *order = malloc(8 * 65536);
    const int spread_y = (int)(reach / 2220) + 1, spread_x = (int)(reach / 1270) + 1;
    for (int32_t tile = 0; tile < tile_count; tile++) { lists.offsets[tile] = (int32_t)lists.count; int32_t n = 0; if (lists.count + 65536 > room) { room *= 2; lists.stations = realloc(lists.stations, 4 * (size_t)room); lists.seconds = realloc(lists.seconds, 4 * (size_t)room); }
        #define SEEN(station) ({ int fresh = 0; for (int side = 0; side < 2; side++) for (int32_t c = line_offsets[side][station]; c < line_offsets[side][(station) + 1]; c++) if (mark[side][line_lists[side][c]] != tile) { mark[side][line_lists[side][c]] = tile; fresh = 1; } fresh; })
        for (int32_t at = access_offsets[tile]; at < access_offsets[tile + 1]; at++) { lists.stations[lists.count] = access_stations[at]; lists.seconds[lists.count++] = access_seconds[at]; SEEN(access_stations[at]); }
        const int row = (int)((tile_latitude[tile] - least_y) / cell), column = (int)((tile_longitude[tile] - least_x) / cell);
        for (int y = row - spread_y; y <= row + spread_y; y++) for (int x = column - spread_x; x <= column + spread_x; x++) if (y >= 0 && y < rows && x >= 0 && x < columns) for (int32_t s = heads[y * columns + x]; s >= 0; s = next[s]) { const double dy = (station_latitude[s] - tile_latitude[tile]) * r, dx = (station_longitude[s] - tile_longitude[tile]) * r * cos(tile_latitude[tile] * r), far = 6371008.8 * sqrt(dx * dx + dy * dy);
            if (far > reach || (trains_only_beyond && far > near && !train_station[s])) continue; order[n++] = (uint64_t)ceil(30 + 1.2 * far / (4.8 / 3.6)) << 32 | (uint32_t)s; }
        qsort(order, (size_t)n, 8, by_seconds); for (int32_t at = 0; at < n; at++) { const int32_t s = (int32_t)(uint32_t)order[at]; if (SEEN(s)) { lists.stations[lists.count] = s; lists.seconds[lists.count++] = (int32_t)(order[at] >> 32); } } }
    lists.offsets[tile_count] = (int32_t)lists.count; free(heads); free(next); free(mark[0]); free(mark[1]); free(order); return lists;
}
