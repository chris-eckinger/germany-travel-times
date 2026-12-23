// A small case for engine/engine.c: "from the place" an arrival can be lost and shown up to a minute late.
// A train leaves the place at 1000 and arrives at 1740; getting off takes 150 s. A bus leaves at 1200 and arrives at 1800; getting off takes 90 s. Both let one change from 1890 on.
// The profile keeps one entry per such moment, the one that leaves the place later: the bus. Whoever leaves at 900 is told 1800 instead of 1740.
// Build and run: clang -O2 -w -o lost_minute trials/regions/lost_minute.c && ./lost_minute
#include "../../engine/engine.c"
#include <stdio.h>
int main(void) {
    static const int32_t offsets[3] = {0, 0, 0}, none[1] = {0}, rows[4] = {90, 120, 150, 0}; static const uint8_t row_of[2] = {0, 0};
    if (set_stations(2, offsets, none, none) || set_change_times(row_of, 1, rows)) return 1;
    for (int with_bus = 0; with_bus < 2; with_bus++) {
        scan_direction = DIRECTION_FROM_PLACE; if (!profile_memory_start) profile_memory_start = heap_top; discard_profiles(); walk_to_place[0] = 0; walk_to_place[1] = NEVER;
        board(&station_states[1], 1, -1740, 2, -1000);                                    // as the scan does it: the timetable turned round, the values are minus the moment of leaving
        if (with_bus) board(&station_states[1], 1, -1800, 0, -1200);
        printf("leaving at 900, %s: arrival %d (right: 1740)\n", with_bus ? "train and bus" : "train alone", earliest_arrival(1, 900));
    }
    return 0;
}
