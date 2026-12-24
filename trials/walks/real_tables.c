// What walking tables on real paths change: real_tables INPUT_FOLDER OLD_TABLES NEW_TABLES TILE,TILE,... [DAY]
// The tables are two output folders of walking/build_walking_tables for the same tiles and stations, once --without-lines and once with
// the choice by line. Per place and direction: the figures of repair.c, and how many values got worse (there must be none).
#define main repair_main
#include "repair.c"
#undef main
typedef struct { int32_t *offsets, *stations, *seconds; Walks paths; } Tables;
static uint8_t *whole(const char *folder, const char *name) { return read_plain(folder, name); }
static Tables read_tables(const char *folder) {
    Tables t; t.offsets = malloc(4 * ((size_t)tile_count + 1)); int64_t room = 1 << 24, count = 0; t.stations = malloc(4 * (size_t)room); t.seconds = malloc(4 * (size_t)room); int32_t tile = 0; t.offsets[0] = 0;
    for (int part = 0; tile < tile_count; part++) { char name[64]; snprintf(name, sizeof name, "tiles-%03d.bin", part); uint8_t *data = whole(folder, name); const uint32_t *head = (uint32_t *)data, tiles = head[2], entries = head[3];
        const uint32_t *offsets = (uint32_t *)(data + 16 + 16 * (size_t)tiles), *stations = offsets + tiles + 1; const uint16_t *seconds = (uint16_t *)(stations + entries);
        while (count + entries > room) { room *= 2; t.stations = realloc(t.stations, 4 * (size_t)room); t.seconds = realloc(t.seconds, 4 * (size_t)room); }
        for (uint32_t at = 0; at < entries; at++) { t.stations[count + at] = (int32_t)stations[at]; t.seconds[count + at] = seconds[at]; }
        for (uint32_t at = 0; at < tiles; at++) t.offsets[++tile] = (int32_t)(count + offsets[at + 1]);
        count += entries; free(data); }
    uint8_t *data = whole(folder, "station_footpaths.bin"); const uint32_t *head = (uint32_t *)data; if ((int32_t)head[2] != station_count) stop("other stations", folder);
    t.paths.offsets = malloc(4 * ((size_t)station_count + 1)); memcpy(t.paths.offsets, head + 4, 4 * ((size_t)station_count + 1)); t.paths.count = head[3]; t.paths.targets = malloc(4 * (size_t)head[3]); memcpy(t.paths.targets, head + 5 + station_count, 4 * (size_t)head[3]);
    t.paths.seconds = malloc(4 * (size_t)head[3]); const uint16_t *seconds = (uint16_t *)(head + 5 + station_count + head[3]); for (uint32_t at = 0; at < head[3]; at++) t.paths.seconds[at] = seconds[at]; free(data);
    int longest = 0; for (int32_t at = 0; at < tile_count; at++) if (t.offsets[at + 1] - t.offsets[at] > longest) longest = t.offsets[at + 1] - t.offsets[at];
    printf("%s: %lld list entries, longest list %d, %lld footpaths\n", folder, (long long)count, longest, (long long)t.paths.count); return t;
}
int main(int count, char **arguments) {
    if (count < 5) return 1;
    load_inputs(arguments[1], count > 5 ? atoi(arguments[5]) : 0); load_stations(arguments[1]); int32_t places[64]; const int place_count = parse_places(arguments[4], places, 64);
    Container tiles = read_container(arguments[1], "tiles.bin"); int32_t number; residents = stream(&tiles, "population", &number); h3_high = stream(&tiles, "h3_high", &number);
    for (int value = 0; value <= 1440; value++) { while (step_of[value] < 15 && value >= BORDERS[step_of[value]]) step_of[value]++; }
    int32_t show[64]; const int show_count = getenv("SHOW") ? parse_places(getenv("SHOW"), show, 64) : 0;      // SHOW=tile,tile: their 24 values as well
    const Tables tables[2] = { read_tables(arguments[2]), read_tables(arguments[3]) }; uint16_t *result[2]; for (int c = 0; c < 2; c++) result[c] = malloc(48 * (size_t)tile_count);
    for (int index = 0; index < place_count; index++) { const int32_t place = places[index]; walk_straight(place);
        for (int direction = 0; direction < 2; direction++) { double search[2], step[2];
            for (int c = 0; c < 2; c++) { const Tables *t = &tables[c]; use_walks(2, 0, &t->paths); double started = now_seconds();
                if (scan(direction, t->offsets[place + 1] - t->offsets[place], t->stations + t->offsets[place], t->seconds + t->offsets[place], 1) < 0) stop("scan", ""); double middle = now_seconds();
                evaluate_tiles(tile_count, t->offsets, t->stations, t->seconds, direct_walk, 0, result[c]); step[c] = now_seconds() - middle; search[c] = middle - started; }
            char label[200]; snprintf(label, sizeof label, "%d %s search %.2f > %.2f tiles %.2f > %.2f", place, direction ? "from" : "to", search[0], search[1], step[0], step[1]); compare(label, result[0], result[1]);
            int most = 0; for (size_t at = 0; at < 24 * (size_t)tile_count; at++) if (result[1][at] - result[0][at] > most) most = result[1][at] - result[0][at]; printf("    largest rise %d min\n", most);
            for (int at = 0; at < show_count; at++) for (int c = 0; c < 2; c++) { printf("    tile %d %s, minutes per hour:", show[at], c ? "new" : "old"); for (int hour = 0; hour < 24; hour++) printf(" %d", result[c][24 * (size_t)show[at] + hour]); printf("\n"); }
            int shown = 0; for (int32_t tile = 0; tile < tile_count && shown < 3; tile++) for (int hour = 0; hour < 24 && shown < 3; hour++) { const size_t at = 24 * (size_t)tile + (size_t)hour; if (result[1][at] > result[0][at]) { printf("    WORSE tile %d hour %d: %d > %d\n", tile, hour, result[0][at], result[1][at]); shown++; } } } }
    return 0;
}
