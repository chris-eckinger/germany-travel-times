# engine.c with one line changed: whoever changes arrives late by chance (see late.c)
import sys
s=open(sys.argv[1]).read()
def r(a,b):
    global s; assert s.count(a)==1,a; s=s.replace(a,b)
r("static inline __attribute__((always_inline)) void scan_hops(","static int32_t late_steps, late_seconds[3][16], late_weight[3][16], late_mean[3]; static uint8_t *late_kind;\nstatic inline int32_t late_change(const StationState *state, int32_t ready, int32_t trip) {\n    const int32_t *d = late_seconds[late_kind[trip]], *w = late_weight[late_kind[trip]]; int64_t sum = 0;\n    for (int32_t i = 0; i < late_steps; i++) if (w[i]) { const int32_t a = profile_evaluate(state, ready + d[i]); if (a == NEVER) return NEVER; sum += (int64_t)w[i] * a; }\n    return (int32_t)(sum / 1000);\n}\nstatic inline __attribute__((always_inline)) void scan_hops(")
r("const int32_t change = profile_evaluate(state, ready);","const int32_t change = late_change(state, ready, trip);")
r("int32_t walked = alight_time + walk_to_place[alight_station];","int32_t walked = alight_time + walk_to_place[alight_station] + late_mean[late_kind[trip]];")
open(sys.argv[2],'w').write(s)
