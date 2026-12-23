// A small case for engine/engine.c: "to the place" a departure can be lost for whoever starts at the stop itself.
// The place is where both end. A train leaves the stop at 1040 and arrives at 2000; boarding it from another vehicle takes 150 s, so one must be ready at 890.
// A bus leaves at 1000 and arrives a little earlier, at 1990; boarding it takes 90 s, so ready at 910. For whoever changes here the bus is the better one, and the profile keeps only the bus.
// Whoever starts here needs no change time and still catches the train at 1020. The engine answers with the next vehicle instead, here an hour later.
// Build and run: clang -O2 -w -I <folder that holds engine/> -o lost_departure trials/rules/lost_departure.c && ./lost_departure
#include "engine/engine.c"
#include <stdio.h>
int main(void) {
    static const int32_t offsets[3] = {0, 0, 0}, none[1] = {0}, rows[4] = {90, 120, 150, 0}; static const uint8_t row_of[2] = {0, 0};
    if (set_stations(2, offsets, none, none) || set_change_times(row_of, 1, rows)) return 1;
    for (int with_bus = 0; with_bus < 2; with_bus++) {
        scan_direction = DIRECTION_TO_PLACE; if (!profile_memory_start) profile_memory_start = heap_top; discard_profiles(); walk_to_place[0] = 0; walk_to_place[1] = NEVER;
        board(&station_states[1], 1, 4600, 2, 5600);             // the scan runs from late to early: first the vehicle an hour later
        board(&station_states[1], 1, 1040, 2, 2000);
        if (with_bus) board(&station_states[1], 1, 1000, 0, 1990);
        printf("starting at 1020, %s: arrival %d (right: 2000)\n", with_bus ? "train and bus" : "train alone", earliest_arrival(1, 1020));
    }
    return 0;
}
