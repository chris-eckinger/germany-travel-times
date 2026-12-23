// The step from stations to tiles with all walks and with only those that useless_walks keeps: every value of every tile and hour compared.
//   check <input folder> <kind of day 0 to 3> <0 to, 1 from> <file of useless_walks, or a second input folder with thinned lists> <tile number>,<tile number>,...
// Built from the project folder with engine/ and the folder of inputs.h (trials/search, branch claude/research-search) on the include path.
// Two settings in the environment take away what the engine itself does differently; with both, no value may differ:
//   SAME_CHANGE=120  every change takes the same time. The engine then loses no first boarding.
//   WALK_ON=1        one may walk to a station and on to the place. The engine knows only the straight walk, which can be reckoned longer.
#include "page_engine.c"
#include <stdlib.h>
static int32_t change_times(const uint8_t *station_rows, int32_t row_count, const int32_t *rows) {
    const char *same = getenv("SAME_CHANGE"); int32_t *changed = malloc(16 * (size_t)row_count);
    for (int32_t at = 0; at < 4 * row_count; at++) changed[at] = !same ? rows[at] : at % 4 == 3 ? 0 : atoi(same);
    const int32_t answer = set_change_times(station_rows, row_count, changed); free(changed); return answer;
}
#define set_change_times change_times
#include "inputs.h"
static void walk_on(int32_t place) {
    int32_t *walk = malloc(4 * (size_t)station_count); for (int32_t station = 0; station < station_count; station++) walk[station] = NEVER;
    for (int32_t entry = access_offsets[place]; entry < access_offsets[place + 1]; entry++) {
        const int32_t station = access_stations[entry], seconds = access_seconds[entry]; if (seconds < walk[station]) walk[station] = seconds;
        for (int32_t path = footpath_offsets[station]; path < footpath_offsets[station + 1]; path++) if (seconds + footpath_seconds[path] < walk[footpath_targets[path]]) walk[footpath_targets[path]] = seconds + footpath_seconds[path];
    }
    for (int32_t tile = 0; tile < tile_count; tile++) for (int32_t entry = access_offsets[tile]; entry < access_offsets[tile + 1]; entry++) if (access_seconds[entry] + walk[access_stations[entry]] < direct_walk[tile]) direct_walk[tile] = access_seconds[entry] + walk[access_stations[entry]];
    free(walk);
}
int main(int count, char **arguments) {
    if (count != 6) stop("check <input folder> <kind of day> <direction> <file> <places>", "");
    const int kind = atoi(arguments[2]), direction = atoi(arguments[3]); load_inputs(arguments[1], kind);
    int32_t places[64]; const int place_count = parse_places(arguments[5], places, 64); const size_t entries = access_offsets[tile_count], values = 24 * (size_t)tile_count;
    int32_t *offsets = malloc(4 * ((size_t)tile_count + 1)), *stations = malloc(4 * entries), *seconds = malloc(4 * entries), kept = 0; char inside[1100]; snprintf(inside, sizeof inside, "%s/tiles.bin", arguments[4]);
    FILE *file = fopen(inside, "rb");
    if (file) {                                                      // a second folder: its lists
        fclose(file); Container other = read_container(arguments[4], "tiles.bin"); int32_t many; const int32_t *from = stream(&other, "access_offsets", &many), *to = stream(&other, "access_stations", &kept); const uint16_t *walk = stream(&other, "access_seconds", &kept);
        if (many != tile_count + 1 || (size_t)kept > entries) stop("not the same tiles in", arguments[4]);
        memcpy(offsets, from, 4 * (size_t)many); memcpy(stations, to, 4 * (size_t)kept); for (int32_t at = 0; at < kept; at++) seconds[at] = walk[at];
    } else {
        uint8_t *keep = malloc(entries); file = fopen(arguments[4], "rb"); if (!file || fread(keep, 1, entries, file) != entries) stop("could not read", arguments[4]);
        for (int32_t tile = 0; tile < tile_count; tile++) {
            offsets[tile] = kept;
            for (int32_t entry = access_offsets[tile]; entry < access_offsets[tile + 1]; entry++) if (keep[entry]) { stations[kept] = access_stations[entry]; seconds[kept++] = access_seconds[entry]; }
        }
        offsets[tile_count] = kept;
    }
    uint16_t *all = malloc(2 * values * place_count), *fewer = malloc(2 * values); double time[2] = { 0, 0 }; long different = 0, larger = 0, quicker = 0; int most = 0;
    for (int way = 0; way < 2; way++) {
        const int32_t *start = way ? offsets : access_offsets, *station = way ? stations : access_stations, *walk = way ? seconds : access_seconds;
        if (begin_walks(tile_count, start[tile_count])) stop("begin_walks", "");
        for (int32_t tile = 0; tile < tile_count; tile += 16384) add_walks(tile_count - tile < 16384 ? tile_count - tile : 16384, start + tile, station, walk);
        if (walk_tile_count != tile_count) stop("add_walks", "");
        for (int place = 0; place < place_count; place++) {
            const int32_t first = start[places[place]]; uint16_t *minutes = way ? fewer : all + values * place; walk_straight(places[place]); if (getenv("WALK_ON")) walk_on(places[place]);      // the place's own walks are thinned as well
            if (scan(direction, start[places[place] + 1] - first, station + first, walk + first, 1) < 0) stop("scan", "");
            const double before = now_seconds(); if (evaluate_walks(tile_count, 0, 0, direct_walk, minutes)) stop("evaluate_walks", ""); time[way] += now_seconds() - before;
            if (way) for (size_t at = 0; at < values; at++) { const int by = (int)minutes[at] - all[values * place + at]; if (by) { different++; larger += abs(by) > 1; quicker += by < 0; if (abs(by) > most) most = abs(by); } }
        }
    }
    printf("kind of day %d, %s: %d of %zu walks; of %zu values %ld differ, %ld by more than a minute, %ld are quicker, the most %d min; step to the tiles %.3f -> %.3f s per place\n", kind, direction ? "from" : "to",
           kept, entries, values * place_count, different, larger, quicker, most, time[0] / place_count, time[1] / place_count);
    return 0;
}
