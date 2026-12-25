"""Writes a copy of engine/engine.c that keeps long walks between two rides in lists of their own.

  python3 -I trials/walks/patch_engine.py <engine.c> <output.c>

With far_on = 1, a boarding is also spread along far_offsets/far_targets/far_seconds, into far_states, and only a change of vehicle
asks far_states. The start and the end of a journey do not see these walks. With far_on = 0 the engine is the unchanged one.
"""
import sys
text = open(sys.argv[1]).read()
def put(old, new, count=1):
    global text
    assert text.count(old) == count, (text.count(old), old)
    text = text.replace(old, new)
put("static __attribute__((noinline)) void spread_on_foot(StationState *state,", """static int far_on = 0; static const int32_t *far_offsets, *far_targets, *far_seconds; static StationState *far_states;
static __attribute__((noinline)) void spread_far(int32_t station, int32_t leave, int32_t part, int32_t arrival) {
    const int32_t arrive = pack_arrival(arrival, part / CHANGE_UNIT_SECONDS);
    for (int32_t at = far_offsets[station]; at < far_offsets[station + 1]; at++) profile_insert(&far_states[far_targets[at]], leave - far_seconds[at], arrive);
}
static __attribute__((noinline)) void spread_on_foot(StationState *state,""")
put("    profile_insert(state, ready, arrive); profile_insert(twin, ready, arrive);", "    profile_insert(state, ready, arrive); profile_insert(twin, ready, arrive);\n    if (far_on) spread_far(station, board_time - part, part, arrival);")
put("    profile_insert(state, ready, arrive);\n    for (int32_t footpath", "    profile_insert(state, ready, arrive);\n    if (far_on) spread_far(station, ready, part, arrival);\n    for (int32_t footpath")
put("""                    if (change < best) best = change;
                }
""", """                    if (change < best) best = change;
                }
                if (far_on) { const StationState *far = &far_states[alight_station];
                    if (arrival_of(far->newest.arrive) < best) { const int32_t change = profile_evaluate(far, alight_time + change_parts[state->change_class][trip_modes[trip]]); if (change < best) best = change; } }
""")
put("static void empty_station_states(void) {", "static StationState *far_states;\nstatic void empty_station_states(void) {\n    if (far_states) for (int32_t station = 0; station < station_count; station++) { StationState *state = &far_states[station]; state->newest = state->second = state->boarding = NO_PAIR; state->count = 0; state->room = 0; state->block = 0; }")
put("static const int32_t *far_offsets, *far_targets, *far_seconds; static StationState *far_states;", "static const int32_t *far_offsets, *far_targets, *far_seconds;")
open(sys.argv[2], "w").write(text)
