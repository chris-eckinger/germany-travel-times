# make_labels.py ENGINE.C OUT.C : the engine for labels.c. Arrivals are counted in 1/16 second during the scan; the 16 steps carry a label.
import sys
t=open(sys.argv[1]).read()
def sub(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a);t=t.replace(a,b)
sub("static inline __attribute__((always_inline)) void scan_hops(const int32_t reversed) {","static uint8_t *station_label; static int ticket_flag, ticket_only;\nstatic inline __attribute__((always_inline)) void scan_hops(const int32_t reversed) {")
sub("            int32_t ride = (int32_t)((word0 >> 20)","            const int uncovered = (ticket_flag | ticket_only) && !covered[copy->table - tables][(int32_t)((word1 >> 22) | (((word2 >> 18) & 0x1FFF) << 10))];\n            if (ticket_only && uncovered) { position += step; if (position == stop_at) break; continue; }\n            int32_t ride = (int32_t)((word0 >> 20)")
sub("                    if (walked < best) best = walked;","                    walked = walked * 16 + station_label[alight_station];\n                    if (walked < best) best = walked;")
sub("            if (best != NEVER) {\n                seats[trip] = best;","            if (best != NEVER) {\n                if (ticket_flag && uncovered) best |= 1;\n                seats[trip] = best;")
sub("        table->trip_modes[trip_number[trip]] = ","        if (!covered[table_number]) covered[table_number] = calloc(table->trip_count + 1, 1);\n        if (ticket_stream) covered[table_number][trip_number[trip]] = ticket_stream[trip];\n        table->trip_modes[trip_number[trip]] = ")
sub("typedef struct { Pair newest, second, boarding;","#include <stdlib.h>\nstatic uint8_t *covered[8]; static const uint8_t *ticket_stream;\ntypedef struct { Pair newest, second, boarding;")
open(sys.argv[2],'w').write(t)
