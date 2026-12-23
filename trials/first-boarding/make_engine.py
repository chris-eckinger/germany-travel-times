# Writes a copy of engine.c in which the first boarding (from the place: the last getting off) is truly free: python3 make_engine.py engine.c <out> [measure]
# The cheap way: the list of a station stays as it is; a connection it drops although it leaves later (without the change time) goes into a second,
# usually empty list of the station, and the tile step reads that list as if it were one more station.
# With "measure" the copy also keeps a complete second list per station with every boarding, without any change time: the truth to compare with.
import sys
text = open(sys.argv[1], encoding="utf-8").read(); measure = len(sys.argv) > 3
def swap(old, new, times=1):
    global text
    if text.count(old) != times: sys.exit(f"engine.c has changed: {text.count(old)} instead of {times} times: {old}")
    text = text.replace(old, new)
swap("static inline __attribute__((always_inline)) void profile_insert(StationState *state, int32_t leave, int32_t arrive) {",
     "static inline __attribute__((always_inline)) void profile_insert(StationState *state, int32_t leave, int32_t arrive) {\n"
     "    if (state->newest.leave >= leave && state->newest.arrive <= arrive && leave + taken_off(arrive) > state->newest.leave + taken_off(state->newest.arrive)) keep_apart(state, leave, arrive);")
swap("static __attribute__((noinline)) void profile_insert_anywhere(", "static void keep_apart(StationState *state, int32_t leave, int32_t arrive);\nstatic __attribute__((noinline)) void profile_insert_anywhere(")
swap("    if (position > 0 && pairs[position - 1].arrive <= arrive) return;                 // beaten",
     "    if (position > 0 && pairs[position - 1].arrive <= arrive) { if (leave + taken_off(arrive) > pairs[position - 1].leave + taken_off(pairs[position - 1].arrive)) keep_apart(state, leave, arrive); return; }   // beaten")
swap("    const int32_t tail = count - end, new_count = position + 1 + tail;",
     "    for (int32_t index = position; index < end; index++) if (pairs[index].leave + taken_off(pairs[index].arrive) > leave + taken_off(arrive)) keep_apart(state, pairs[index].leave, pairs[index].arrive);\n"
     "    const int32_t tail = count - end, new_count = position + 1 + tail;")
swap("static void empty_station_states(void) {\n", """static StationState *apart_states, *free_states; static int32_t apart_kept;
static __attribute__((noinline)) void keep_apart(StationState *state, int32_t leave, int32_t arrive) {
    const size_t station = (size_t)(state - station_states); if (state < station_states || station >= (size_t)station_count) return;     // the second list of a large station is never read by a tile
    apart_kept++; profile_insert(&apart_states[station], leave + taken_off(arrive), pack_arrival(arrival_of(arrive), 0));
}
static void empty_list(StationState *state) { state->newest = NO_PAIR; state->second = NO_PAIR; state->boarding = NO_PAIR; state->count = 0; state->room = 0; state->block = 0; }
static void empty_station_states(void) {
    apart_kept = 0; for (int32_t station = 0; station < station_count; station++) { empty_list(&apart_states[station]); if (free_states) empty_list(&free_states[station]); }
""")
swap("    walk_to_place = (int32_t *)allocate_for_engine(sizeof(int32_t) * (size_t)stations);",
     "    walk_to_place = (int32_t *)allocate_for_engine(sizeof(int32_t) * (size_t)stations); apart_states = (StationState *)allocate_for_engine(sizeof(StationState) * (size_t)stations); if (!apart_states) return -1;"
     + (" free_states = (StationState *)allocate_for_engine(sizeof(StationState) * (size_t)stations);" if measure else ""))
swap("    if (state->boarding.leave >= ready && state->boarding.arrive <= arrive) return;", "    if (state->boarding.leave >= ready && state->boarding.arrive <= arrive && state->boarding.leave + taken_off(state->boarding.arrive) >= board_time) return;")
swap("    if (earlier->leave >= ready && earlier->arrive <= arrive) return;", "    if (earlier->leave >= ready && earlier->arrive <= arrive && earlier->leave + taken_off(earlier->arrive) >= board_time) return;")
if measure:
    swap("    const int32_t *parts = change_parts[state->change_class], part = parts[mode];\n",
         "    const int32_t *parts = change_parts[state->change_class], part = parts[mode];\n"
         "    profile_insert(&free_states[station], board_time, pack_arrival(arrival, 0)); for (int32_t path = footpath_offsets[station]; path < footpath_offsets[station + 1]; path++) profile_insert(&free_states[footpath_targets[path]], board_time - footpath_seconds[path], pack_arrival(arrival, 0));\n")
# The tile step: the second list of a station is one more list to read.
swap("    for (int32_t entry = 0; entry < entry_count && cursor_count < CURSOR_LIMIT; entry++) {\n        const StationState *profile = &station_states[entry_stations[entry]];",
     "    for (int32_t half = 0; half < (read_apart ? 2 : 1); half++) for (int32_t entry = 0; entry < entry_count && cursor_count < CURSOR_LIMIT; entry++) {\n        const StationState *profile = &(half ? apart_states : read_free ? free_states : station_states)[entry_stations[entry]];")
swap("#define CURSOR_LIMIT 1024", "static int32_t read_apart = 1, read_free = 0;\n#define CURSOR_LIMIT 1024")
text += "\nEXPORT(apart_pairs) int32_t apart_pairs(void) { int32_t sum = 0; for (int32_t station = 0; station < station_count; station++) sum += (int32_t)apart_states[station].count; return sum; }\n"
open(sys.argv[2], "w", encoding="utf-8").write(text)
