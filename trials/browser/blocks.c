// Trial (trials/browser/README.md): the block step (engine/walks.c) shared out to helpers. Two modules come from this file:
//   with -DWITH_ENGINE: the page's engine plus pack_timelines, for the worker that searches;
//   without: the block step alone, fed with timelines instead of a scan, for a helper that holds the walks of a share of the tiles.
// A helper's station takes its staircase from the timeline, which already holds the true arrivals; everything after that is walks.c as it is.
#ifdef WITH_ENGINE
#include "timelines.c"
#include "../../engine/walks.c"
#else
#include "../../engine/engine.c"
static const uint32_t *given_starts; static const int32_t *given_pairs;
static int32_t read_stairs(int32_t to_place, const StationState *profile, int32_t last_needed, int32_t *key, int32_t *value);
#include "walks_for_helpers.h"
static int32_t read_stairs(int32_t to_place, const StationState *profile, int32_t last_needed, int32_t *key, int32_t *value) {
    (void)read_stairs_of_engine;
    const int32_t station = (int32_t)(profile - station_states); const int32_t *at = given_pairs + 2 * (size_t)given_starts[station], *stop = given_pairs + 2 * (size_t)given_starts[station + 1];
    int32_t steps = 0, before = -1;
    if (to_place) {
        *key++ = -NO_ARRIVAL;
        for (; at < stop && before < last_needed; at += 2) {
            if (at[0] <= before) continue;
            if (at[1] >= TOO_LATE) break;
            if (steps && value[steps - 1] == at[1]) steps--; else mark_on_axis(at[1]);
            key[steps] = before = at[0]; value[steps++] = at[1];
        }
        value[steps] = 0x7fffffff;
    } else {
        for (; at < stop && before < DAY_SECONDS - 1; at += 2) {
            if (at[0] <= before) continue;
            if (at[1] >= TOO_LATE) break;
            const int32_t through = at[0] > DAY_SECONDS - 1 ? DAY_SECONDS - 1 : at[0];
            key[steps] = before = through; value[steps++] = at[1]; mark_on_axis(through);
        }
        key[steps] = 0x7fffffff; value[steps] = NO_ARRIVAL;
    }
    return steps + 1;
}
// Before begin_walks and add_walks. Returns 0, or -1 without memory.
EXPORT(begin_helper) int32_t begin_helper(int32_t stations) {
    station_count = stations; station_states = (StationState *)allocate_for_engine(sizeof(StationState) * (size_t)stations);
    return station_states ? 0 : -1;
}
// The timelines of the next evaluate_walks. They stay in use until the next call. "count" and "block" are only there for the look ahead in block_values.
EXPORT(use_timelines) void use_timelines(int32_t direction, const uint32_t *starts, const int32_t *pairs) {
    scan_direction = direction; given_starts = starts; given_pairs = pairs;
    for (int32_t station = 0; station < station_count; station++) {
        station_states[station].count = starts[station + 1] - starts[station];
        station_states[station].block = (uint32_t)(((size_t)(pairs + 2 * (size_t)starts[station]) - block_base) >> 4);
    }
}
#endif
