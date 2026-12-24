// Average travel time from one tile to every tile over all 24 hours (Monday to Thursday), waiting included: the measure of Riedel 1911.
//   whole_day INPUTS START OUT     per tile two float32 minutes: average over 288 moments, shortest (1440 = not reached within a day)
#include "../../engine/engine.c"
#include "inputs.h"
int main(int argc, char **argv) {
    if (argc < 4) return 1; load_inputs(argv[1], 0); int32_t s = atoi(argv[2]), first = access_offsets[s]; FILE *out = fopen(argv[3], "wb");
    if (scan(1, access_offsets[s + 1] - first, access_stations + first, access_seconds + first, 1) < 0) return 2;
    for (int32_t e = 0; e < tile_count; e++) {
        int32_t t[SAMPLES_PER_DAY], best = 86400; double sum = 0; for (int k = 0; k < SAMPLES_PER_DAY; k++) t[k] = 86400;
        double north = (tile_latitude[e] - tile_latitude[s]) * 1.112e-5, east = (tile_longitude[e] - tile_longitude[s]) * 1.112e-5 * cos(tile_latitude[s] * 1e-7 * M_PI / 180);
        double walk = hypot(north, east) * 1.3 / 4.8 * 3600; if (walk < 7200) for (int k = 0; k < SAMPLES_PER_DAY; k++) t[k] = (int32_t)walk;   // on foot all the way, up to two hours
        for (int a = access_offsets[e]; a < access_offsets[e + 1]; a++) sample_through_station(access_stations[a], access_seconds[a], t);
        for (int k = 0; k < SAMPLES_PER_DAY; k++) { sum += t[k]; if (t[k] < best) best = t[k]; }
        float r[2] = {(float)(sum / SAMPLES_PER_DAY / 60), best / 60.f}; fwrite(r, 4, 2, out);
    }
    fclose(out); return 0;
}
