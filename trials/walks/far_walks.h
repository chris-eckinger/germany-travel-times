// Longer walks between served stops: today's real ones stay, all others up to a limit are estimated (30 s + 1.2 x the straight line at
// 4.8 km/h). A pair up to 500 m by the estimate that has no real walk is longer than 500 m on paths, so it counts at least 376 s.
static int32_t *station_latitude, *station_longitude; static uint8_t *served, *train_station; static const int32_t *short_offsets, *short_targets, *short_seconds;
static void *read_plain(const char *folder, const char *name) { char path[1024]; snprintf(path, sizeof path, "%s/%s", folder, name); FILE *file = fopen(path, "rb"); if (!file) stop("cannot open", path); fseek(file, 0, SEEK_END); size_t size = (size_t)ftell(file); rewind(file); void *data = malloc(size); if (fread(data, 1, size, file) != size) stop("cannot read", path); fclose(file); return data; }
static void load_stations(const char *folder) {
    station_latitude = read_plain(folder, "st_latitude_e7.bin"); station_longitude = read_plain(folder, "st_longitude_e7.bin"); train_station = read_plain(folder, "st_train_station.bin");
    short_offsets = footpath_offsets; short_targets = footpath_targets; short_seconds = footpath_seconds; served = calloc((size_t)station_count, 1);
    for (int day = 0; day < 3; day++) for (int32_t hop = day_copies[day].first; hop < day_copies[day].end; hop++) { const uint32_t *words = day_copies[day].hops + 3 * (size_t)hop; served[words[0] & TWENTY_BITS] = 1; served[words[1] & TWENTY_BITS] = 1; }
}
typedef struct { int32_t *offsets, *targets, *seconds; int64_t count; } Walks;
static double metres_between(int32_t a, int32_t b) { const double r = M_PI / 180e7, y = (station_latitude[a] - station_latitude[b]) * r, x = (station_longitude[a] - station_longitude[b]) * r * cos((station_latitude[a] + (double)station_latitude[b]) / 2 * r); return 6371008.8 * sqrt(x * x + y * y); }
// wanted(a, b, seconds): whether a new walk is kept; 0 keeps all.
static Walks long_walks(double path_metres, int (*wanted)(int32_t, int32_t, int32_t)) {
    const double reach = (path_metres - 40) / 1.2, cell = 0.02e7; const int32_t least_y = 470000000, least_x = 50000000; const int rows = 420, columns = 600;
    int32_t *heads = malloc(4 * (size_t)rows * columns), *next = malloc(4 * (size_t)station_count); for (int at = 0; at < rows * columns; at++) heads[at] = -1;
    #define ROW(s) ((int)((station_latitude[s] - least_y) / cell))
    #define COLUMN(s) ((int)((station_longitude[s] - least_x) / cell))
    for (int32_t s = 0; s < station_count; s++) if (served[s]) { int row = ROW(s), column = COLUMN(s); if (row < 0 || row >= rows || column < 0 || column >= columns) { served[s] = 0; continue; } next[s] = heads[row * columns + column]; heads[row * columns + column] = s; }
    Walks walks = { malloc(4 * ((size_t)station_count + 1)), 0, 0, 0 }; int64_t room = 0; const int spread_y = (int)(reach / 2220) + 1, spread_x = (int)(reach / 1270) + 1;
    int32_t *mark = malloc(4 * (size_t)station_count); for (int32_t s = 0; s < station_count; s++) mark[s] = -1;
    for (int32_t s = 0; s < station_count; s++) { walks.offsets[s] = (int32_t)walks.count; if (!served[s]) continue;
        for (int32_t at = short_offsets[s]; at < short_offsets[s + 1]; at++) mark[short_targets[at]] = s;
        for (int row = ROW(s) - spread_y; row <= ROW(s) + spread_y; row++) for (int column = COLUMN(s) - spread_x; column <= COLUMN(s) + spread_x; column++) { if (row < 0 || row >= rows || column < 0 || column >= columns) continue;
            for (int32_t t = heads[row * columns + column]; t >= 0; t = next[t]) { if (t == s || mark[t] == s) continue; const double metres = metres_between(s, t); if (metres > reach) continue;
                int32_t seconds = (int32_t)ceil(30 + 1.2 * metres / (4.8 / 3.6)); if (seconds < 376) seconds = 376;
                if (wanted && !wanted(s, t, seconds)) continue;
                if (walks.count == room) { room = room ? room * 2 : 1 << 20; walks.targets = realloc(walks.targets, 4 * (size_t)room); walks.seconds = realloc(walks.seconds, 4 * (size_t)room); }
                walks.targets[walks.count] = t; walks.seconds[walks.count++] = seconds; } } }
    walks.offsets[station_count] = (int32_t)walks.count; free(heads); free(next); free(mark); return walks;
}
static Walks with_short(const Walks *more) {
    Walks all = { malloc(4 * ((size_t)station_count + 1)), 0, 0, 0 }; const size_t total = (size_t)more->count + (size_t)short_offsets[station_count]; all.targets = malloc(4 * total); all.seconds = malloc(4 * total);
    for (int32_t s = 0; s < station_count; s++) { all.offsets[s] = (int32_t)all.count;
        for (int32_t at = short_offsets[s]; at < short_offsets[s + 1]; at++) { all.targets[all.count] = short_targets[at]; all.seconds[all.count++] = short_seconds[at]; }
        for (int32_t at = more->offsets[s]; at < more->offsets[s + 1]; at++) { all.targets[all.count] = more->targets[at]; all.seconds[all.count++] = more->seconds[at]; } }
    all.offsets[station_count] = (int32_t)all.count; return all;
}
static void use_walks(int kind, const Walks *more, const Walks *all) {           // 0: today's, 1: more ones between rides only, 2: more ones everywhere
    far_on = kind == 1; footpath_offsets = kind == 2 ? all->offsets : short_offsets; footpath_targets = kind == 2 ? all->targets : short_targets; footpath_seconds = kind == 2 ? all->seconds : short_seconds;
    if (kind == 1) { far_offsets = more->offsets; far_targets = more->targets; far_seconds = more->seconds; }
}
// Adds every served stop up to a limit from the tile's own point that its list does not have; estimated like the walks above.
static int32_t more_near_place(int32_t tile, int metres, int percent, int32_t *stations, int32_t *seconds, int32_t length) {
    const int32_t had = length; const double r = M_PI / 180e7, reach = (metres - 40) / 1.2;
    for (int32_t s = 0; s < station_count; s++) { if (!served[s]) continue; const double y = (station_latitude[s] - tile_latitude[tile]) * r, x = (station_longitude[s] - tile_longitude[tile]) * r * cos(tile_latitude[tile] * r), far = 6371008.8 * sqrt(x * x + y * y); if (far > reach) continue;
        int known = 0; for (int32_t at = 0; at < had; at++) if (stations[at] == s) known = 1; if (!known) { stations[length] = s; seconds[length++] = (int32_t)ceil((30 + 1.2 * far / (4.8 / 3.6)) * percent / 100); } }
    return length;
}
