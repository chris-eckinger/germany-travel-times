// Compares the tile step in groups of eight with the same step tile by tile (a call with a single tile never forms a group):
// all tiles in their order, then a random choice of tiles in random order. Every value must be the same.
//   check_groups INPUT_FOLDER KIND(0-3) TILE,TILE,...
#include "../../engine/engine.c"
#include "inputs.h"
int main(int count, char **arguments) {
    if (count < 4) return 1;
    load_inputs(arguments[1], atoi(arguments[2])); int32_t places[64]; int place_count = parse_places(arguments[3], places, 64); long long differing = 0, compared = 0;
    uint16_t *grouped = malloc(48 * (size_t)tile_count), *single = malloc(48 * (size_t)tile_count), *mixed = malloc(48 * 40000);
    int32_t *offsets = malloc(4 * 40001), *stations = malloc(4 * 4000000), *seconds = malloc(4 * 4000000), *direct = malloc(4 * 40000), *chosen = malloc(4 * 40000); srand(1);
    for (int index = 0; index < place_count; index++) for (int direction = 0; direction < 2; direction++) {
        const int32_t place = places[index], first = access_offsets[place]; walk_straight(place);
        if (index % 2) for (int32_t tile = 0; tile < tile_count; tile++) direct_walk[tile] = NEVER;                   // every second place without the direct walk
        if (scan(direction, access_offsets[place + 1] - first, access_stations + first, access_seconds + first, 1) < 0) stop("scan", "");
        evaluate_tiles(tile_count, access_offsets, access_stations, access_seconds, direct_walk, 0, grouped);
        for (int32_t tile = 0; tile < tile_count; tile++) evaluate_tiles(1, access_offsets + tile, access_stations, access_seconds, direct_walk + tile, 0, single + 24 * (size_t)tile);
        for (size_t at = 0; at < 24 * (size_t)tile_count; at++) differing += grouped[at] != single[at];
        int32_t at = 0; for (int32_t row = 0; row < 40000; row++) { int32_t tile = (int32_t)(((long long)rand() * 32768 + rand()) % tile_count); chosen[row] = tile; offsets[row] = at; direct[row] = direct_walk[tile]; for (int32_t entry = access_offsets[tile]; entry < access_offsets[tile + 1]; entry++, at++) { stations[at] = access_stations[entry]; seconds[at] = access_seconds[entry]; } } offsets[40000] = at;
        evaluate_tiles(40000, offsets, stations, seconds, direct, 0, mixed);
        for (int32_t row = 0; row < 40000; row++) differing += memcmp(mixed + 24 * (size_t)row, single + 24 * (size_t)chosen[row], 48) != 0;
        compared += 24ll * tile_count + 24 * 40000;
    }
    printf("%s kind %s: %d places, both directions, %lld values compared, %lld different\n", arguments[1], arguments[2], place_count, compared, differing); return differing != 0;
}
