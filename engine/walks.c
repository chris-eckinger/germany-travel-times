// From stations to tiles, a block of neighbouring tiles at a time. Goes behind engine.c (page_engine.c).
// Gives the same values as evaluate_tiles (method 0, TECHNICAL-NOTES 3.6 and 3.7), several times as fast, and keeps the walks in the engine in 21 to 25
// instead of about 44 bytes per tile. research/walks-and-tiles.md says why it is built this way and what it was measured against.
//
// The walks. Up to 128 tiles that follow each other in the tile list form a block (fewer where they have more than 256 stations
// together). A block lists its stations once; a walk is then the station's number inside the block (8 bits) and the seconds (16 bits),
// and a tile is the number of its walks (8 bits). A walk of 65,536 seconds or more, as the lists for the Deutschlandticket abroad have them, does
// not fit into 16 bits: its station then stands in the block a second time, marked FAR, and FAR_SECONDS come on top of its walks.
//
// The calculation. Through one station the arrival is a staircase over the second of leaving. All staircases of a block are laid on
// one axis, so that a station is a plain row of numbers and a tile is found by comparing rows, four numbers at a time:
//   from the place: the axis holds the seconds of leaving after which some station's arrival changes, and the last second of every
//                   hour. Row: the station's arrival for each stretch of the axis. Tile: the smallest of row + walk.
//   to the place:   the axis holds the arrivals at the place. Row: the latest second to be at the station for each of them.
//                   Tile: the largest of row - walk, which is the latest second to leave the tile for each arrival.
// One pass along the axis then gives the 24 sums. They are kept modulo 2^32; an hour's true sum is below 2^31.
#ifndef BLOCK_TILES
#define BLOCK_TILES 128
#endif
#define BLOCK_STATIONS 256
#define WALKS_PER_TILE 255
#define TILES_WORTH_A_BLOCK 4                     // fewer tiles of a block are done one by one
#define FAR 0x40000000                            // a mark on a station's number
#define FAR_SECONDS 65536
#define ADDED_TILES_LIMIT 16384                   // in one call of add_walks
#define STAIR_ROOM (1 << 18)                      // steps of all staircases of a block
#define ROW_ROOM (1 << 19)                        // stations x axis of a block
#define AXIS_ROOM 16384
#define TOO_LATE (2 * DAY_SECONDS)                // an arrival from here on is more than 24 hours away from every second of the day: no connection
#define NO_ARRIVAL 0x20000000                     // leaves room for adding a walk
typedef struct { int32_t first_tile, first_walk, station_count; const int32_t *stations; } WalkBlock;
typedef int32_t Four __attribute__((vector_size(16), aligned(4)));

static WalkBlock *walk_blocks; static uint8_t *walks_of_tile, *walk_station; static uint16_t *walk_seconds;
static int32_t walk_block_count, walk_block_room, walk_tile_count, walk_count, walk_tile_room, walk_room;
static int32_t stair_key[STAIR_ROOM], stair_value[STAIR_ROOM], rows[ROW_ROOM], axis[AXIS_ROOM + 4], stretch_start[AXIS_ROOM + 4], stretch_seconds[AXIS_ROOM + 4], best[AXIS_ROOM + 4];
static inline int32_t without_mark(int32_t station) { return station & ~FAR; }
static inline int32_t added_seconds(int32_t station) { return station & FAR ? FAR_SECONDS : 0; }
static size_t walk_memory_start, walk_memory_end;   // where the walks lie, so that other walks can take their place
static uint32_t running_sum[AXIS_ROOM + 4];
static uint32_t axis_bits[(TOO_LATE >> 5) + 32], axis_words[(TOO_LATE >> 10) + 1];

// ---- the walks

// Takes the memory for the walks of so many tiles. Then add_walks, piece by piece, in the order of the tiles.
// May be called again when the tiles change: the walks before, and the results of the last scan, are gone then. Call it after everything else
// that is allocated for long; otherwise the memory of the walks before is not used again. Returns 0, or -1 when memory ran out.
EXPORT(begin_walks) int32_t begin_walks(int32_t tile_count, int32_t total_walks) {
    discard_profiles();
    if (walk_memory_start && walk_memory_end == heap_top) { heap_top = release_floor = walk_memory_start; if (profile_memory_start) profile_memory_start = heap_top; }
    if (!grow_heap(16)) return -1;
    walk_memory_start = heap_top; walk_memory_end = 0;
    walk_tile_room = tile_count; walk_room = total_walks; walk_tile_count = walk_count = walk_block_count = 0;
    // One block per 128 tiles, one more at the end of every piece, and where a block is full early, it and the next one hold more than 256 walks together.
    walk_block_room = 2 * (tile_count / BLOCK_TILES + 1) + total_walks / (BLOCK_STATIONS / 2) + 2;
    walks_of_tile = allocate_for_engine((size_t)tile_count + 1); walk_station = allocate_for_engine((size_t)total_walks + 1);
    walk_seconds = allocate_for_engine(2 * ((size_t)total_walks + 1)); walk_blocks = allocate_for_engine(sizeof(WalkBlock) * (size_t)walk_block_room);
    walk_memory_end = heap_top;
    return walks_of_tile && walk_station && walk_seconds && walk_blocks ? 0 : -1;
}
// The walks of the next tiles, as evaluate_tiles takes them; offsets need not start at 0. A multiple of 128
// tiles in every call but the last, at most 16,384.
// Returns 0, -1 (no memory left), -2 (more than begin_walks was told, or not a multiple of 128) or -4 (a number out of range).
EXPORT(add_walks) int32_t add_walks(int32_t tile_count, const int32_t *offsets, const int32_t *stations, const int32_t *seconds) {
    static int32_t found[(ADDED_TILES_LIMIT / BLOCK_TILES + 1) * BLOCK_STATIONS]; int32_t found_count = 0;
    if (tile_count < 0 || tile_count > ADDED_TILES_LIMIT || walk_tile_count + tile_count > walk_tile_room || (tile_count % BLOCK_TILES && walk_tile_count + tile_count != walk_tile_room) || offsets[tile_count] - offsets[0] > walk_room - walk_count) return -2;
    for (int32_t tile = 0; tile < tile_count;) {
        if (walk_block_count == walk_block_room) return -2;
        if (found_count + BLOCK_STATIONS > (int32_t)(sizeof found / sizeof found[0])) found_count = 0;
        int32_t *here = found + found_count, here_count = 0;
        WalkBlock *block = &walk_blocks[walk_block_count++]; block->first_tile = walk_tile_count; block->first_walk = walk_count;
        for (int32_t in_block = 0; in_block < BLOCK_TILES && tile < tile_count; in_block++, tile++) {
            const int32_t first = offsets[tile], end = offsets[tile + 1], count_before = here_count;
            if (end - first > WALKS_PER_TILE || end < first) return -4;
            int32_t entry = first;
            for (; entry < end; entry++) {
                if (stations[entry] < 0 || stations[entry] >= station_count || seconds[entry] < 0 || seconds[entry] >= 2 * FAR_SECONDS) return -4;
                const int32_t station = stations[entry] | (seconds[entry] >= FAR_SECONDS ? FAR : 0);
                int32_t number = 0; while (number < here_count && here[number] != station) number++;
                if (number == BLOCK_STATIONS) break;
                if (number == here_count) here[here_count++] = station;
                walk_station[walk_count + entry - first] = (uint8_t)number; walk_seconds[walk_count + entry - first] = (uint16_t)(seconds[entry] % FAR_SECONDS);
            }
            if (entry < end) { here_count = count_before; break; }                             // the block is full: this tile starts the next one
            walks_of_tile[walk_tile_count++] = (uint8_t)(end - first); walk_count += end - first;
        }
        int32_t *kept = allocate_for_engine(sizeof(int32_t) * (size_t)(here_count ? here_count : 1)); if (!kept) return -1;
        for (int32_t number = 0; number < here_count; number++) kept[number] = here[number];
        block->stations = kept; block->station_count = here_count; walk_memory_end = heap_top;
    }
    return 0;
}
static int32_t block_of_tile(int32_t tile) {
    int32_t low = 0, high = walk_block_count - 1;
    while (low < high) { const int32_t middle = (low + high + 1) >> 1; if (walk_blocks[middle].first_tile <= tile) low = middle; else high = middle - 1; }
    return low;
}
// The walks of one tile, into two lists with room for 255 numbers each. Returns how many there are, or -2 for a tile without walks from add_walks.
EXPORT(walks_of) int32_t walks_of(int32_t tile, int32_t *stations, int32_t *seconds) {
    if (tile < 0 || tile >= walk_tile_count) return -2;
    const WalkBlock *block = &walk_blocks[block_of_tile(tile)]; int32_t walk = block->first_walk;
    for (int32_t before = block->first_tile; before < tile; before++) walk += walks_of_tile[before];
    for (int32_t index = 0; index < walks_of_tile[tile]; index++) { const int32_t station = block->stations[walk_station[walk + index]]; stations[index] = without_mark(station); seconds[index] = walk_seconds[walk + index] + added_seconds(station); }
    return walks_of_tile[tile];
}

// ---- the calculation

static inline void mark_on_axis(int32_t second) { axis_bits[second >> 5] |= (uint32_t)1 << (second & 31); axis_words[second >> 10] |= (uint32_t)1 << ((second >> 5) & 31); }
// Reads the marked seconds in rising order and clears the marks. Returns how many there are; only the first AXIS_ROOM are kept.
static int32_t read_axis(void) {
    int32_t count = 0;
    for (int32_t group = 0; group <= TOO_LATE >> 10; group++) {
        for (uint32_t words = axis_words[group]; words; words &= words - 1) {
            const int32_t word = group * 32 + __builtin_ctz(words);
            for (uint32_t bits = axis_bits[word]; bits; bits &= bits - 1) { if (count < AXIS_ROOM) axis[count] = word * 32 + __builtin_ctz(bits); count++; }
            axis_bits[word] = 0;
        }
        axis_words[group] = 0;
    }
    return count;
}
// One station's staircase: the last second each step serves (key) and its arrival (value), both rising, marked on the axis. A closing step
// follows: from the place it says "no arrival"; to the place the keys stand one further on, behind "never in time". Returns the entries written.
static int32_t read_stairs(int32_t to_place, const StationState *profile, int32_t last_needed, int32_t *key, int32_t *value) {
    const Pair *pairs = pairs_of(profile); const int32_t count = (int32_t)profile->count; int32_t steps = 0, before = -1;
    if (to_place) {
        *key++ = -NO_ARRIVAL;
        for (int32_t index = count - 1; index >= 0 && before < last_needed; index--) {
            const int32_t through = pairs[index].leave + taken_off(pairs[index].arrive), arrival = arrival_of(pairs[index].arrive);
            if (through <= before) continue;
            if (arrival >= TOO_LATE) break;
            if (steps && value[steps - 1] == arrival) steps--; else mark_on_axis(arrival);
            key[steps] = before = through; value[steps++] = arrival;
        }
        value[steps] = 0x7fffffff;
    } else {
        for (int32_t index = 0; index < count && before < DAY_SECONDS - 1; index++) {
            int32_t through = -arrival_of(pairs[index].arrive);
            if (through <= before) continue;
            const int32_t arrival = true_arrival(pairs, index, count);
            if (arrival >= TOO_LATE) break;
            if (through > DAY_SECONDS - 1) through = DAY_SECONDS - 1;
            key[steps] = before = through; value[steps++] = arrival; mark_on_axis(through);
        }
        key[steps] = 0x7fffffff; value[steps] = NO_ARRIVAL;
    }
    return steps + 1;
}

// The part of an hour's sum that comes from "seconds" starting seconds from "start" on, all of which arrive at "arrival". A travel time counts
// as "limit" at most. The starting seconds themselves are taken off at the end, once per hour (minutes_from_sum).
static inline uint32_t part_with_limit(int32_t start, int32_t seconds, int32_t arrival, int32_t limit) {
    int32_t limited = arrival - limit - start; if (limited < 0) limited = 0; if (limited > seconds) limited = seconds;
    return (uint32_t)limited * (uint32_t)limit + (uint32_t)limited * (uint32_t)(2 * start + limited - 1) / 2 + (uint32_t)(seconds - limited) * (uint32_t)arrival;
}
static inline uint16_t minutes_from_sum(uint32_t sum, int32_t hour) {
    const uint32_t starting_seconds = 3600u * 3600u * (uint32_t)hour + 3600u * 3599u / 2;
    return (uint16_t)((sum - starting_seconds + 30u * 3600u) / (60u * 3600u));                  // the same as (sum / 3600 + 30) / 60
}

static inline __attribute__((always_inline)) void sums_to_place(int32_t axis_count, const int32_t limited, int32_t limit, int32_t *longest, uint16_t *minutes) {
    int32_t second = 0, hour = 0, hour_end = 3600, most = 0; uint32_t sum = 0;
    for (int32_t at = 0; at <= axis_count; at++) {
        const int32_t leave = at < axis_count ? best[at] : DAY_SECONDS, arrival = at < axis_count ? axis[at] : NO_ARRIVAL;
        if (leave < second) continue;
        if (arrival - second > most) most = arrival - second;
        while (leave >= hour_end - 1) {
            sum += limited ? part_with_limit(second, hour_end - second, arrival, limit) : (uint32_t)(hour_end - second) * (uint32_t)arrival;
            minutes[hour] = minutes_from_sum(sum, hour);
            second = hour_end; hour_end += 3600; sum = 0; if (++hour == 24) { *longest = most; return; }
        }
        sum += limited ? part_with_limit(second, leave + 1 - second, arrival, limit) : (uint32_t)(leave + 1 - second) * (uint32_t)arrival;
        second = leave + 1;
    }
}

// The smallest or largest of row + walk over the tile's walks. The first rows are taken together, so that "best" is written less often.
static inline __attribute__((always_inline)) Four better(const int32_t to_place, Four a, Four b) { const Four first = to_place ? a > b : a < b; return (a & first) | (b & ~first); }
static inline __attribute__((always_inline)) void find_best(const int32_t to_place, int32_t width, int32_t count, const uint8_t *numbers, const uint16_t *seconds, const int32_t *row_of) {
#define ROW(index) rows + row_of[numbers[index]]
#define WALK(index) ((Four){ 0, 0, 0, 0 } + (to_place ? -(int32_t)seconds[index] : (int32_t)seconds[index]))
    int32_t index = 0;
    if (count & 1) {
        const int32_t *a = ROW(0); const Four walk_a = WALK(0); index = 1;
        for (int32_t at = 0; at < width; at += 4) *(Four *)(best + at) = *(const Four *)(a + at) + walk_a;
    } else {
        const int32_t *a = ROW(0), *b = ROW(1); const Four walk_a = WALK(0), walk_b = WALK(1); index = 2;
        for (int32_t at = 0; at < width; at += 4) *(Four *)(best + at) = better(to_place, *(const Four *)(a + at) + walk_a, *(const Four *)(b + at) + walk_b);
    }
    for (; index < count; index += 2) {
        const int32_t *a = ROW(index), *b = ROW(index + 1); const Four walk_a = WALK(index), walk_b = WALK(index + 1);
        for (int32_t at = 0; at < width; at += 4) *(Four *)(best + at) = better(to_place, *(Four *)(best + at), better(to_place, *(const Four *)(a + at) + walk_a, *(const Four *)(b + at) + walk_b));
    }
#undef ROW
#undef WALK
}

// One tile by itself, the plain way: for tiles that stand alone in their block a common axis does not pay.
static void single_tile(int32_t to_place, const WalkBlock *block, const int32_t *walk_from, int32_t inside, int32_t direct_walk_seconds, uint16_t *minutes) {
    int32_t stations[WALKS_PER_TILE], seconds[WALKS_PER_TILE], count = 0;
    for (int32_t walk = walk_from[inside]; walk < walk_from[inside + 1]; walk++) { const int32_t station = block->stations[walk_station[walk]]; stations[count] = without_mark(station); seconds[count++] = walk_seconds[walk] + added_seconds(station); }
    if (to_place) every_second_means_to_place(count, stations, seconds, direct_walk_seconds, minutes); else every_second_means_from_place(count, stations, seconds, direct_walk_seconds, minutes);
}

static volatile int32_t fetched;
static void block_values_to_place(const WalkBlock *block, const int32_t *walk_from, int32_t chosen_count, const uint8_t *chosen, const int32_t *direct_walk_seconds, uint16_t *minutes_out);
static void block_values_from_place(const WalkBlock *block, const int32_t *walk_from, int32_t chosen_count, const uint8_t *chosen, const int32_t *direct_walk_seconds, uint16_t *minutes_out);
// Some tiles of one block: chosen[] holds their places inside the block. walk_from[]: where the walks of each tile of the block start.
static inline __attribute__((always_inline)) void block_values(const int32_t to_place, const WalkBlock *block, const int32_t *walk_from, int32_t chosen_count, const uint8_t *chosen, const int32_t *direct_walk_seconds, uint16_t *minutes_out) {
    int32_t longest_walk[BLOCK_STATIONS], row_of[BLOCK_STATIONS]; const StationState *profiles[BLOCK_STATIONS];
    const uint8_t *numbers = walk_station; const uint16_t *seconds = walk_seconds; const int32_t stations_here = block->station_count;
    for (int32_t number = 0; number < stations_here; number++) longest_walk[number] = -1;
    for (int32_t index = 0; index < chosen_count; index++)
        for (int32_t walk = walk_from[chosen[index]]; walk < walk_from[chosen[index] + 1]; walk++) if (seconds[walk] > longest_walk[numbers[walk]]) longest_walk[numbers[walk]] = seconds[walk];
    // Each list of pairs lies somewhere else in memory. Asking for all of them at once lets the processor fetch them side by side.
    int32_t touched = 0;
    for (int32_t number = 0; number < stations_here; number++) { profiles[number] = &station_states[without_mark(block->stations[number])]; touched += (int32_t)profiles[number]->count; }
    if (touched > 0) for (int32_t number = 0; number < stations_here; number++) if (profiles[number]->count) touched += pairs_of(profiles[number])[to_place ? profiles[number]->count - 1 : 0].leave;
    fetched = touched;
    // 1. the staircases and the axis
    int32_t steps = 0, rows_used = 0, fits = 1;
    for (int32_t number = 0; number < stations_here && fits; number++) {
        if (longest_walk[number] < 0) { row_of[number] = -1; continue; }
        if (steps + (int32_t)profiles[number]->count + 2 > STAIR_ROOM) { fits = 0; break; }
        row_of[number] = steps; rows_used++;
        steps += read_stairs(to_place, profiles[number], DAY_SECONDS - 1 + longest_walk[number] + added_seconds(block->stations[number]), stair_key + steps, stair_value + steps);
    }
    if (!to_place) for (int32_t hour = 1; hour <= 24; hour++) mark_on_axis(hour * 3600 - 1);
    const int32_t axis_count = read_axis(), width = (axis_count + 3) & ~3;
    if (!fits || axis_count > AXIS_ROOM || (size_t)width * (size_t)rows_used > ROW_ROOM) {              // too much at once: in two halves
        if (chosen_count > 1) {
            const int32_t half = chosen_count / 2;
            if (to_place) { block_values_to_place(block, walk_from, half, chosen, direct_walk_seconds, minutes_out); block_values_to_place(block, walk_from, chosen_count - half, chosen + half, direct_walk_seconds + half, minutes_out + 24 * (size_t)half); }
            else { block_values_from_place(block, walk_from, half, chosen, direct_walk_seconds, minutes_out); block_values_from_place(block, walk_from, chosen_count - half, chosen + half, direct_walk_seconds + half, minutes_out + 24 * (size_t)half); }
            return;
        }
        single_tile(to_place, block, walk_from, chosen[0], direct_walk_seconds[0], minutes_out);
        return;
    }
    // 2. the rows
    int32_t row = 0;
    for (int32_t number = 0; number < stations_here; number++) {
        if (row_of[number] < 0) continue;
        const int32_t *key = stair_key + row_of[number], *value = stair_value + row_of[number]; const int32_t added = added_seconds(block->stations[number]); int32_t *out = rows + row, step = 0;
        if (to_place) for (int32_t at = 0; at < axis_count; at++) { step += value[step] == axis[at]; out[at] = key[step] - added; }
        else for (int32_t at = 0; at < axis_count; at++) { out[at] = value[step] + added; step += key[step] == axis[at]; }
        for (int32_t at = axis_count; at < width; at++) out[at] = 0;
        row_of[number] = row; row += width;
    }
    int32_t hour_from[25];
    if (!to_place) {
        int32_t before = 0, hour = 0; hour_from[0] = 0;
        for (int32_t at = 0; at < axis_count; at++) { stretch_start[at] = before; stretch_seconds[at] = axis[at] + 1 - before; before = axis[at] + 1; if (before == (hour + 1) * 3600) hour_from[++hour] = at + 1; }
        for (int32_t at = axis_count; at < width; at++) { stretch_start[at] = NO_ARRIVAL; stretch_seconds[at] = 0; }
    }
    // 3. the tiles
    for (int32_t index = 0; index < chosen_count; index++) {
        const int32_t first = walk_from[chosen[index]], count = walk_from[chosen[index] + 1] - first, limit = direct_walk_seconds[index] < CEILING_SECONDS ? direct_walk_seconds[index] : CEILING_SECONDS;
        uint16_t *minutes = minutes_out + 24 * (size_t)index;
        if (count == 0) { for (int32_t hour = 0; hour < 24; hour++) minutes[hour] = (uint16_t)((limit + 30) / 60); continue; }
        find_best(to_place, width, count, numbers + first, seconds + first, row_of);
        if (to_place) {
            int32_t longest;
            sums_to_place(axis_count, 0, limit, &longest, minutes);
            if (longest > limit) sums_to_place(axis_count, 1, limit, &longest, minutes);
        } else {
            Four most = { 0, 0, 0, 0 };
            for (int32_t at = 0; at < width; at += 4) most = better(1, most, *(Four *)(best + at) - *(Four *)(stretch_start + at));
            uint32_t sum = 0;
            if (most[0] > limit || most[1] > limit || most[2] > limit || most[3] > limit) for (int32_t at = 0; at < axis_count; at++) { sum += part_with_limit(stretch_start[at], stretch_seconds[at], best[at], limit); running_sum[at + 1] = sum; }
            else for (int32_t at = 0; at < axis_count; at++) { sum += (uint32_t)stretch_seconds[at] * (uint32_t)best[at]; running_sum[at + 1] = sum; }
            for (int32_t hour = 0; hour < 24; hour++) minutes[hour] = minutes_from_sum(running_sum[hour_from[hour + 1]] - running_sum[hour_from[hour]], hour);
        }
    }
}
static __attribute__((noinline)) void block_values_to_place(const WalkBlock *block, const int32_t *walk_from, int32_t chosen_count, const uint8_t *chosen, const int32_t *direct_walk_seconds, uint16_t *minutes_out) { block_values(1, block, walk_from, chosen_count, chosen, direct_walk_seconds, minutes_out); }
static __attribute__((noinline)) void block_values_from_place(const WalkBlock *block, const int32_t *walk_from, int32_t chosen_count, const uint8_t *chosen, const int32_t *direct_walk_seconds, uint16_t *minutes_out) { block_values(0, block, walk_from, chosen_count, chosen, direct_walk_seconds, minutes_out); }

// Door-to-door hourly values after a scan, as evaluate_tiles with method 0, from the walks kept in the engine.
// tiles: the numbers of the tiles, or 0 for the tiles first_tile, first_tile + 1, ... Any order is right; tiles of one block next to each other are faster.
// direct_walk_seconds and minutes_out are in the order of the call. Returns 0, or -2 for a tile without walks from add_walks.
EXPORT(evaluate_walks) int32_t evaluate_walks(int32_t tile_count, const int32_t *tiles, int32_t first_tile, const int32_t *direct_walk_seconds, uint16_t *minutes_out) {
    int32_t block_number = -1, tiles_in_block = 0, walk_from[BLOCK_TILES + 1];
    for (int32_t index = 0; index < tile_count;) {
        const int32_t tile = tiles ? tiles[index] : first_tile + index;
        if (tile < 0 || tile >= walk_tile_count) return -2;
        const int32_t low = tiles || block_number < 0 ? block_of_tile(tile) : block_number + (index > 0 && tile >= walk_blocks[block_number].first_tile + tiles_in_block);
        const WalkBlock *block = &walk_blocks[low];
        if (low != block_number) {
            block_number = low; tiles_in_block = (low + 1 < walk_block_count ? walk_blocks[low + 1].first_tile : walk_tile_count) - block->first_tile;
            walk_from[0] = block->first_walk; for (int32_t inside = 0; inside < tiles_in_block; inside++) walk_from[inside + 1] = walk_from[inside] + walks_of_tile[block->first_tile + inside];
        }
        uint8_t chosen[BLOCK_TILES]; int32_t chosen_count = 0;
        while (index + chosen_count < tile_count && chosen_count < BLOCK_TILES) {
            const int32_t inside = (tiles ? tiles[index + chosen_count] : first_tile + index + chosen_count) - block->first_tile;
            if (inside < 0 || inside >= tiles_in_block) break;
            chosen[chosen_count++] = (uint8_t)inside;
        }
        if (chosen_count < TILES_WORTH_A_BLOCK) for (int32_t number = 0; number < chosen_count; number++) single_tile(scan_direction == DIRECTION_TO_PLACE, block, walk_from, chosen[number], direct_walk_seconds[index + number], minutes_out + 24 * (size_t)(index + number));
        else (scan_direction == DIRECTION_TO_PLACE ? block_values_to_place : block_values_from_place)(block, walk_from, chosen_count, chosen, direct_walk_seconds + index, minutes_out + 24 * (size_t)index);
        index += chosen_count;
    }
    return 0;
}
