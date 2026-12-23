// A quick picture for a list of places: "everybody uses the same stop". Goes behind engine.c and walks.c.
// After every search the hourly means of each station are added up, times the place's weight. A tile is then worked out once for the whole
// list: the smallest of (walk + the station's sum) over its stations, instead of once per place. From the places the value is never
// quicker than the exact one (up to rounding); to the place it is read between two hours and can be off either way.
// The direct walk between tiles is left out. ideas/genetics-search.md has the measurements.
typedef float FourSums __attribute__((vector_size(16), aligned(4)));
#define NO_CONNECTION 1440.f
// sums: 25 floats per station of the list, cleared before the first place; the last one repeats hour 23. Weights should add up to 1.
EXPORT(add_station_sums) void add_station_sums(int32_t count, const int32_t *stations, float weight, float *sums) {
    const int32_t no_walk = 0; uint16_t minutes[24];
    for (int32_t index = 0; index < count; index++, sums += 25) {
        const int32_t station = stations ? stations[index] : index;
        if (scan_direction == DIRECTION_TO_PLACE) every_second_means_to_place(1, &station, &no_walk, NEVER, minutes); else every_second_means_from_place(1, &station, &no_walk, NEVER, minutes);
        for (int32_t hour = 0; hour < 25; hour++) sums[hour] += weight * (float)minutes[hour < 24 ? hour : 23];
    }
}
// 24 values per tile. offsets, stations (their places in sums) and seconds: the walks, as evaluate_tiles takes them.
EXPORT(quick_tiles) void quick_tiles(int32_t to_place, int32_t tiles, const int32_t *offsets, const int32_t *stations, const int32_t *seconds, const float *sums, float *minutes) {
    for (int32_t tile = 0; tile < tiles; tile++, minutes += 24) {
        for (int32_t hour = 0; hour < 24; hour++) minutes[hour] = NO_CONNECTION;
        for (int32_t entry = offsets[tile]; entry < offsets[tile + 1]; entry++) {
            const float *sum = sums + 25 * (size_t)stations[entry], walk = (float)seconds[entry] / 60.f; float share = to_place ? walk / 60.f : 0.f; if (share > 1.f) share = 1.f;
            for (int32_t hour = 0; hour < 24; hour += 4) {
                const FourSums here = *(const FourSums *)(sum + hour), next = *(const FourSums *)(sum + hour + 1), value = here + (next - here) * share + walk, best = *(FourSums *)(minutes + hour);
                const Four smaller = value < best; *(FourSums *)(minutes + hour) = (FourSums)(((Four)value & smaller) | ((Four)best & ~smaller));
            }
        }
    }
}

// ---- When a weight changes, a place leaves or one comes: finished picture + (quick picture after - quick picture before)
// One number per station and place is kept: minutes, mean over the hours that count (2 bytes). No tile result of a single place is needed.
typedef uint16_t FourKept __attribute__((vector_size(8), aligned(2)));
// kept: "places" rows of "count" numbers. weights should add up to 1. sums: count floats.
EXPORT(weigh_stations) void weigh_stations(int32_t count, int32_t places, const uint16_t *kept, const float *weights, float *sums) {
    for (int32_t station = 0; station < count; station++) sums[station] = 0;
    for (int32_t place = 0; place < places; place++) {
        const uint16_t *row = kept + (size_t)place * (size_t)count; const float weight = weights[place]; int32_t station = 0;
        if (weight == 0.f) continue;
        for (; station + 4 <= count; station += 4) *(FourSums *)(sums + station) += __builtin_convertvector(*(const FourKept *)(row + station), FourSums) * weight;
        for (; station < count; station++) sums[station] += weight * (float)row[station];
    }
}
// One value per tile: the smallest of walk + sum.
EXPORT(quick_values) void quick_values(int32_t tiles, const int32_t *offsets, const int32_t *stations, const uint16_t *seconds, const float *sums, float *values) {
    for (int32_t tile = 0; tile < tiles; tile++) {
        float best = NO_CONNECTION;
        for (int32_t entry = offsets[tile]; entry < offsets[tile + 1]; entry++) { const float value = sums[stations[entry]] + (float)seconds[entry] * (1.f / 60.f); best = value < best ? value : best; }
        values[tile] = best;
    }
}
