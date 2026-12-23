// Compares evaluate_walks with evaluate_tiles (method 0) on made-up timetables that hold what real data hardly does: stations without
// connections, tiles without or with 255 walks, walks up to 18.2 hours, the same station twice, arrivals days later, staircases too long
// for one block, blocks with more than 256 stations, direct walks from 0 seconds on, tiles asked for in any order and more than once.
// Usage: cc -O1 -g -fsanitize=address,undefined -o <program> checks/walks_small_cases.c && <program> [CASES]
#include "../engine/page_engine.c"
#include <stdio.h>
#include <stdlib.h>
static uint64_t state_of_chance = 88172645463325252ull;
static int32_t chance(int32_t below) { state_of_chance ^= state_of_chance << 13; state_of_chance ^= state_of_chance >> 7; state_of_chance ^= state_of_chance << 17; return (int32_t)(state_of_chance % (uint64_t)below); }
#define STATIONS 900
#define TILES 700
int main(int argument_count, char **arguments) {
    const int cases = argument_count > 1 ? atoi(arguments[1]) : 300; long values = 0, halved = 0;
    static int32_t no_footpaths[STATIONS + 1], none[1]; if (set_stations(STATIONS, no_footpaths, none, none) != 0) return 1;
    static int32_t offsets[TILES + 1], stations[TILES * 256], seconds[TILES * 256], direct[TILES], asked[2 * TILES], asked_direct[2 * TILES]; static uint16_t plain[TILES * 24], ours[2 * TILES * 24];
    most_taken_off = 7 * CHANGE_UNIT_SECONDS;                                          // the pairs below have between -4 and 7 units taken off
    for (int number = 0; number < cases; number++) {
        const int32_t pattern = chance(6), used = pattern == 0 ? 3 : pattern == 1 ? STATIONS : 60, tiles = 1 + chance(TILES); int32_t walks = 0;
        for (int32_t tile = 0; tile < tiles; tile++) {
            const int32_t kind = chance(40), wanted = kind == 0 ? 0 : kind == 1 && pattern == 1 ? 255 : 1 + chance(9), nearby = pattern == 1 ? 0 : (tile / 64 * 11) % (STATIONS - used);
            offsets[tile] = walks; direct[tile] = chance(4) == 0 ? chance(4) * chance(3000) : chance(2) ? NEVER : chance(100000);
            for (int32_t walk = 0; walk < wanted; walk++) { stations[walks] = nearby + chance(used); seconds[walks++] = chance(30) == 0 ? chance(100000) : chance(200) == 0 ? 65530 + chance(12) : chance(3000); }
        }
        offsets[tiles] = walks;
        if (begin_walks(tiles, walks) != 0) return 1;
        for (int32_t first = 0; first < tiles;) { int32_t count = 128 * (1 + chance(3)); if (count > tiles - first) count = tiles - first; if (add_walks(count, offsets + first, stations, seconds) != 0) { printf("add_walks refused\n"); return 1; } first += count; }
        if (!profile_memory_start) profile_memory_start = heap_top;                       // as scan does; from the second case on begin_walks has emptied the profiles
        int32_t own_stations[255], own_seconds[255]; const int32_t some = chance(tiles), own = walks_of(some, own_stations, own_seconds);
        int same = own == offsets[some + 1] - offsets[some]; for (int32_t walk = 0; walk < own && same; walk++) same = own_stations[walk] == stations[offsets[some] + walk] && own_seconds[walk] == seconds[offsets[some] + walk];
        if (!same) { printf("walks_of gives other walks\n"); return 1; }
        scan_direction = chance(2);
        const int32_t busiest = pattern == 5 ? 6000 : 120, resolution = chance(2) ? 1 : 300;
        for (int32_t station = 0; station < STATIONS; station++) {
            const int32_t pairs = chance(12) == 0 ? 0 : 1 + chance(busiest);
            for (int32_t pair = 0; pair < pairs; pair++) {
                const int32_t leave = chance(180000 / resolution) * resolution, arrive = leave + chance(chance(20) == 0 ? 300000 : 20000), part = chance(12) - 4;
                if (scan_direction == DIRECTION_TO_PLACE) profile_insert_anywhere(&station_states[station], leave - part * 15, pack_arrival(arrive, part));
                else profile_insert_anywhere(&station_states[station], -arrive - part * 15, pack_arrival(-(leave > DAY_SECONDS ? DAY_SECONDS : leave), part));
            }
        }
        evaluate_tiles(tiles, offsets, stations, seconds, direct, 0, plain);
        for (int way = 0; way < 2; way++) {
            const int32_t count = way ? 1 + chance(2 * tiles) : tiles;
            for (int32_t index = 0; index < count; index++) { asked[index] = !way ? index : index && chance(3) ? (asked[index - 1] + 1) % tiles : chance(tiles); asked_direct[index] = direct[asked[index]]; }
            if (evaluate_walks(count, way ? asked : 0, 0, asked_direct, ours) != 0) { printf("evaluate_walks refused\n"); return 1; }
            for (int32_t index = 0; index < count * 24; index++, values++) if (ours[index] != plain[asked[index / 24] * 24 + index % 24]) {
                printf("case %d, %s the place, tile %d, hour %d: %d instead of %d\n", number, scan_direction ? "from" : "to", asked[index / 24], index % 24, ours[index], plain[asked[index / 24] * 24 + index % 24]); return 1; }
        }
        if (pattern == 5) halved++;
    }
    if (walk_memory_start - arena_start > ((size_t)1 << 20)) { printf("memory of earlier walks is not used again\n"); return 1; }
    const int32_t too_many[2] = { 0, 256 };
    if (begin_walks(1, 10) != 0 || add_walks(1, too_many, stations, seconds) != -2 || begin_walks(1, 256) != 0 || add_walks(1, too_many, stations, seconds) != -4) { printf("wrong input was not refused\n"); return 1; }
    printf("%d cases, %ld values, all equal (%ld cases with very long staircases)\n", cases, values, halved);
    return 0;
}
