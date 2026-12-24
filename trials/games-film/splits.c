// Splits: how much of the average travel time (hours 6 to 22) is waiting for the next departure, and the walk between tile and stop.
//   splits INPUTS KIND DIRECTION(0 to, 1 from) TILE,TILE,... STEP OUTPUT     every STEP-th tile; OUTPUT: per place and tile 3 floats: minutes in all, waiting, walk
// inputs.h: trials/search on the branch claude/research-search. engine/engine.c needs splits-engine.patch.
#include "engine/engine.c"
#include "inputs.h"
int main(int n, char **a) { (void)n;
    load_inputs(a[1], atoi(a[2])); const int32_t direction = atoi(a[3]), step = atoi(a[5]); int32_t places[64]; const int count = parse_places(a[4], places, 64); FILE *out = fopen(a[6], "wb"); double spent = 0; long tiles = 0;
    for (int p = 0; p < count; p++) { const int32_t f = access_offsets[places[p]]; walk_straight(places[p]);
        if (scan(direction, access_offsets[places[p] + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", "");
        const double began = now_seconds();
        for (int32_t t = 0; t < tile_count; t += step, tiles++) { uint16_t m[24]; const int32_t o = access_offsets[t], c = access_offsets[t + 1] - o;
            if (direction == DIRECTION_TO_PLACE) every_second_means_to_place(c, access_stations + o, access_seconds + o, direct_walk[t], m); else every_second_means_from_place(c, access_stations + o, access_seconds + o, direct_walk[t], m);
            double all = 0, wait = 0, walk = 0; for (int h = 6; h < 22; h++) { all += m[h]; wait += split_wait[h] / 216000.; walk += split_walk[h] / 216000.; }
            const float row[3] = { all / 16, wait / 16, walk / 16 }; fwrite(row, 4, 3, out); }
        spent += now_seconds() - began; }
    printf("%.2f microseconds a tile\n", 1e6 * spent / tiles); return fclose(out); }
