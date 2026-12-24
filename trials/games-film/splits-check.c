// Checks splits.c: the waiting of 300 tiles, found again by asking for every minute and searching the latest departure with the same arrival.   check INPUTS PLACE
#include "engine/engine.c"
#include "inputs.h"
static int32_t arrive(int32_t t, int32_t moment) { int32_t best = NEVER; for (int32_t e = access_offsets[t]; e < access_offsets[t + 1]; e++) { const int32_t at = moment + access_seconds[e]; if (at >= 86400) continue; const int32_t v = earliest_arrival(access_stations[e], at); if (v < best) best = v; } return best; }
int main(int n, char **a) { (void)n; load_inputs(a[1], 0); const int32_t p = atoi(a[2]), f = access_offsets[p]; walk_straight(p); scan(0, access_offsets[p + 1] - f, access_stations + f, access_seconds + f, 1);
    double worst = 0, sum = 0; int c = 0; for (int32_t t = 1000; t < tile_count && c < 300; t += 5381) { uint16_t m[24]; const int32_t o = access_offsets[t]; every_second_means_to_place(access_offsets[t + 1] - o, access_stations + o, access_seconds + o, direct_walk[t], m); double w = 0; for (int h = 6; h < 16; h++) w += split_wait[h] / 216000.;
        double own = 0; int bad = 0; for (int32_t s = 6 * 3600 + 30; s < 16 * 3600; s += 60) { const int32_t v = arrive(t, s); if (v == NEVER || v - s >= direct_walk[t] || v - s > 86400) { bad = 1; break; } int32_t lo = s, hi = 86399 - 7200; if (arrive(t, hi) == v) { bad = 1; break; } while (hi - lo > 1) { const int32_t mid = (lo + hi) / 2; if (arrive(t, mid) == v) lo = mid; else hi = mid; } own += (lo - s) / 60.; }
        if (bad) continue; own /= 600; w /= 10; const double d = fabs(own - w); sum += d; if (d > worst) worst = d; c++; }
    printf("%d tiles: mean difference %.3f min, largest %.3f min\n", c, sum / c, worst); return 0; }
