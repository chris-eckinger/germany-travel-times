// The way home for every minute of leaving, from the page's own engine and timetables: for each home one scan "to the home".
//   last_way INPUTS PLACES.i32 OUT KIND [night]      KIND 0 to 3: weekday, friday, saturday, sunday; PLACES: tile numbers, all are homes and meeting places
// Writes per home, per meeting place 1,800 travel times in seconds (leaving at 0:00 to 29:59) and 24 hourly means in minutes, all int32.
// "night": only departures from 18:00 to 32:00 are read, to see what a calculation for the evening alone would cost.
#include "../../engine/engine.c"
#include "inputs.h"
int main(int argc, char **argv) {
    int kind = atoi(argv[4]), night = argc > 5; load_inputs(argv[1], kind);
    if (night) { int t[3]; const int32_t from[3] = { 42 * 3600, 18 * 3600, 0 }, before[3] = { 56 * 3600, 32 * 3600, 8 * 3600 };
        for (int d = 0; d < 3; d++) t[d] = load_day(argv[1], KINDS[DAYS_OF[kind][d]], from[d], before[d]);
        if (choose_days(t[0], t[1], t[2])) stop("choose_days", ""); }
    int32_t places[256]; FILE *in = fopen(argv[2], "rb"); int n = (int)fread(places, 4, 256, in); fclose(in);
    FILE *out = fopen(argv[3], "wb"); int32_t *row = malloc(4 * 1824); double spent = 0, slowest = 0;
    for (int h = 0; h < n; h++) {
        int32_t home = places[h], first = access_offsets[home], many = access_offsets[home + 1] - first; double start = now_seconds();
        if (scan(0, many, access_stations + first, access_seconds + first, 1) < 0) stop("scan", "");
        double took = now_seconds() - start; spent += took; if (took > slowest) slowest = took;
        walk_straight(home);
        for (int m = 0; m < n; m++) {
            int32_t at = places[m], a = access_offsets[at], b = access_offsets[at + 1], own[2] = { 0, b - a }; uint16_t means[24];
            for (int minute = 0; minute < 1800; minute++) {
                int32_t leave = minute * 60, best = direct_walk[at];
                for (int e = a; e < b; e++) { int32_t arrival = earliest_arrival(access_stations[e], leave + access_seconds[e]); if (arrival < NEVER && arrival - leave < best) best = arrival - leave; }
                row[minute] = best;
            }
            evaluate_tiles(1, own, access_stations + a, access_seconds + a, direct_walk + at, 0, means);
            for (int hour = 0; hour < 24; hour++) row[1800 + hour] = means[hour];
            fwrite(row, 4, 1824, out);
        }
    }
    fclose(out); printf("%s%s: %d calculations, %.2f s each, slowest %.2f\n", KINDS[kind], night ? " night only" : "", n, spent / n, slowest); return 0;
}
