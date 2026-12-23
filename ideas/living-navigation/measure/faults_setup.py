"""Copy of inputs.h in which trips, stations and walks can be broken: python3 faults_setup.py inputs.h inputs_fault.h"""
import sys
s=open(sys.argv[1]).read()
def r(a,b):
    global s; assert s.count(a)==1,a; s=s.replace(a,b)
r('    int32_t table = begin_table(trips, hops);','''    if (fault_trip) { int64_t at = 0; for (int32_t t = 0; t < trips; t++) { int32_t from_station = first[t];
        if (fault_trip[t] == 2) ((int32_t *)start)[t] += 3600;
        for (int h = 0; h < lengths[t]; h++, at++) { uint8_t f = flags[at]; int32_t to = arrival[at]; if (fault_trip[t] == 1) f = 0; if (modes[t]) { if (fault_station[from_station]) f &= 2; if (fault_station[to]) f &= 1; } ((uint8_t *)flags)[at] = f; from_station = to; } } }
    int32_t table = begin_table(trips, hops);''')
r('static int32_t tile_count;','static uint8_t *fault_trip, *fault_station, *fault_walk;\nstatic int32_t tile_count;')
r('seconds[at] = walk[at];','seconds[at] = walk[at];\n    if (fault_walk) for (int32_t s = 0; s < station_total; s++) for (int32_t at = offsets[s]; at < offsets[s + 1]; at++) if (target[at] != s && (fault_walk[s] || fault_walk[target[at]])) seconds[at] = 60000;')
open(sys.argv[2],'w').write(s)
