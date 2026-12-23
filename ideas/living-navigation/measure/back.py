# engine.c with one addition: trains and S-Bahn do not stop at the stations marked in "closed"
import sys
s=open(sys.argv[1]).read()
def r(a,b):
    global s; assert s.count(a)==1,a; s=s.replace(a,b)
r("static inline __attribute__((always_inline)) void scan_hops(","static uint8_t *closed;\nstatic inline __attribute__((always_inline)) void scan_hops(")
r("            int32_t best = seats[trip];  ","            if ((closed[board_station] | closed[alight_station]) && trip_modes[trip]) { if (closed[board_station]) may_board = 0; if (closed[alight_station]) may_alight = 0; }\n            int32_t best = seats[trip];  ")
open(sys.argv[2],'w').write(s)
