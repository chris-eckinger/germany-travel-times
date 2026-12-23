// Trial (trials/browser/README.md): the step from stations to tiles on "timelines", one contiguous form of the scan's result that
// helper threads and the graphics processor can read. Two modules come from this file:
//   with -DWITH_ENGINE: the unchanged engine plus pack_timelines (after a scan);
//   without: evaluate_timelines alone, a small module for the helpers. Its values are those of evaluate_tiles, method 0.
// A timeline is a station's list of (through, arrival) in rising time: up to the second "through" the earliest arrival is "arrival".
//   To the place, a tile that walks w seconds to the station reads (through - w, arrival); from the place (through, arrival + w).
#ifdef WITH_ENGINE
#include "../../engine/engine.c"
static uint32_t *timeline_starts; static int32_t *timeline_pairs; static uint32_t timeline_length;
// longest_walk: per station the longest walk of any tile to it, -1 where no tile uses the station. Returns the number of pairs, -1: no memory.
// The lists stay valid until the next scan.
EXPORT(pack_timelines) int32_t pack_timelines(const int32_t *longest_walk) {
    uint32_t most = 0;
    for (int32_t station = 0; station < station_count; station++) if (longest_walk[station] >= 0) most += station_states[station].count;
    timeline_starts = (uint32_t *)take_memory(4 * ((size_t)station_count + 1)); timeline_pairs = (int32_t *)take_memory(8 * (size_t)most);
    if (!timeline_starts || !timeline_pairs) return -1;
    const int to_place = scan_direction == DIRECTION_TO_PLACE; uint32_t length = 0;
    for (int32_t station = 0; station < station_count; station++) {
        timeline_starts[station] = length;
        if (longest_walk[station] < 0) continue;
        const Pair *pairs = pairs_of(&station_states[station]); const int32_t count = (int32_t)station_states[station].count, last_needed = DAY_SECONDS - 1 + (to_place ? longest_walk[station] : 0);
        for (int32_t number = 0; number < count; number++) {
            const int32_t index = to_place ? count - 1 - number : number;
            const int32_t through = to_place ? pairs[index].leave + taken_off(pairs[index].arrive) : -arrival_of(pairs[index].arrive);
            if (through < 0) continue;
            timeline_pairs[2 * length] = through; timeline_pairs[2 * length + 1] = to_place ? arrival_of(pairs[index].arrive) : true_arrival(pairs, index, count); length++;
            if (through >= last_needed) break;
        }
    }
    timeline_starts[station_count] = length; timeline_length = length;
    return (int32_t)length;
}
EXPORT(timeline_starts_at) const uint32_t *timeline_starts_at(void) { return timeline_starts; }
EXPORT(timeline_pairs_at) const int32_t *timeline_pairs_at(void) { return timeline_pairs; }
#else
typedef unsigned char uint8_t; typedef unsigned short uint16_t; typedef int int32_t; typedef unsigned int uint32_t; typedef __SIZE_TYPE__ size_t;
#define EXPORT(name) __attribute__((export_name(#name)))
#define NEVER 0x3fffffff
#define CEILING_SECONDS 86400
extern unsigned char __heap_base;
static size_t top = 0;
EXPORT(allocate) void *allocate(size_t bytes) {
    if (!top) top = ((size_t)&__heap_base + 15) & ~(size_t)15;
    size_t at = top, end = (at + bytes + 15) & ~(size_t)15, have = __builtin_wasm_memory_size(0) * 65536;
    if (end > have && __builtin_wasm_memory_grow(0, (end - have + 65535) / 65536) == (size_t)-1) return 0;
    top = end; return (void *)at;
}
#endif

#define TIMELINE_CURSORS 1024
EXPORT(evaluate_timelines) void evaluate_timelines(int32_t to_place, const uint32_t *starts, const int32_t *pairs, int32_t tile_count, const uint32_t *access_offsets, const int32_t *access_stations,
                                                   const uint16_t *access_seconds, const int32_t *direct_walk_seconds, uint16_t *minutes) {
    const int32_t *next[TIMELINE_CURSORS], *end[TIMELINE_CURSORS]; int32_t through[TIMELINE_CURSORS], arrival[TIMELINE_CURSORS], earlier[TIMELINE_CURSORS], later[TIMELINE_CURSORS];
    for (int32_t tile = 0; tile < tile_count; tile++, minutes += 24) {
        int32_t count = 0;
        for (uint32_t entry = access_offsets[tile]; entry < access_offsets[tile + 1] && count < TIMELINE_CURSORS; entry++) {
            const int32_t station = access_stations[entry], walk = access_seconds[entry];
            const int32_t *at = pairs + 2 * (size_t)starts[station], *stop = pairs + 2 * (size_t)starts[station + 1];
            earlier[count] = to_place ? walk : 0; later[count] = to_place ? 0 : walk;
            while (at < stop && at[0] < earlier[count]) at += 2;
            if (at == stop) continue;
            through[count] = at[0] - earlier[count]; arrival[count] = at[1] + later[count]; next[count] = at + 2; end[count++] = stop;
        }
        const int32_t direct = direct_walk_seconds[tile], limit = direct < CEILING_SECONDS ? direct : CEILING_SECONDS;
        int32_t second = 0;
        for (int32_t hour = 0; hour < 24; hour++) {
            const int32_t hour_end = (hour + 1) * 3600; int32_t sum = 0;              // at most 3,600 x 86,400: fits 32 bits
            while (second < hour_end) {
                int32_t best = NEVER, best_through = -0x7fffffff - 1, last = hour_end - 1;
                for (int32_t index = 0; index < count; index++) if (arrival[index] < best || (arrival[index] == best && through[index] > best_through)) { best = arrival[index]; best_through = through[index]; }
                if (count && best_through < last) last = best_through;
                int32_t from = best - limit;                                         // before it the limit counts
                if (from < second) from = second;
                if (from > last + 1) from = last + 1;
                const int32_t on_the_line = last + 1 - from;
                sum += (from - second) * limit + (on_the_line ? on_the_line * (best - from) - on_the_line * (on_the_line - 1) / 2 : 0);
                second = last + 1;
                for (int32_t index = 0; index < count; index++) {
                    if (through[index] >= second) continue;
                    const int32_t *at = next[index], *stop = end[index], needed = second + earlier[index];
                    while (at < stop && at[0] < needed) at += 2;
                    if (at == stop) { count--; next[index] = next[count]; end[index] = end[count]; through[index] = through[count]; arrival[index] = arrival[count]; earlier[index] = earlier[count]; later[index] = later[count]; index--; continue; }
                    through[index] = at[0] - earlier[index]; arrival[index] = at[1] + later[index]; next[index] = at + 2;
                }
            }
            minutes[hour] = (uint16_t)((sum / 3600 + 30) / 60);
        }
    }
}
