// The tile half of the engine alone: door to door from profiles that a search has left, without a timetable.
// The rule is the engine's own code (engine.c), not a copy.
//     clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -mbulk-memory -Wl,--no-entry -Wl,--strip-all -o tiles.wasm tiles.c
#include "../engine/engine.c"
#include "unpack_walks.c"

// The profiles of the stations 0 to stations - 1: counts of pairs, and the pairs of all of them behind each other, each list
// beginning at an even number of pairs (blocks are counted in steps of 16 bytes). states: room of 32 bytes per station.
EXPORT(use_profiles) void use_profiles(int32_t direction, int32_t most_seconds_taken_off, int32_t stations, const uint32_t *counts, const Pair *pairs, StationState *states) {
    scan_direction = direction; most_taken_off = most_seconds_taken_off; station_states = states;
    size_t at = (size_t)pairs;
    for (int32_t station = 0; station < stations; station++) {
        states[station].count = counts[station]; states[station].block = (uint32_t)((at - block_base) >> 4);
        at += sizeof(Pair) * (size_t)((counts[station] + 1) & ~1u);
    }
}
