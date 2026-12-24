// "Arrive by" (TECHNICAL-NOTES: not in engine.c, which stays as it is): for each tile and each hour of ARRIVAL the mean, over every second t of the hour, of t minus
// the latest departure that is there by t, at most 24 hours or the walk all the way. The mirror image of every_second_means. Whoever wants to be there in the morning
// may have to leave the evening before, so there are two lists of pairs per station: those of the day (use_profiles) and those of the search for the day before,
// each in the time of its own search. From Monday to Thursday both are the same list.
static const StationState *before_states;
EXPORT(use_profiles_before) void use_profiles_before(int32_t stations, const uint32_t *counts, const Pair *pairs, StationState *states) {
    size_t at = (size_t)pairs; before_states = states;
    for (int32_t s = 0; s < stations; s++) { states[s].count = counts[s]; states[s].block = (uint32_t)((at - block_base) >> 4); at += sizeof(Pair) * (size_t)((counts[s] + 1) & ~1u); }
}
// Seconds of arrival are gone through backwards; each cursor stands at the latest departure of its station that still arrives by then.
static inline __attribute__((always_inline)) void arrival_means(const int32_t to_place, int32_t entries, const int32_t *stations, const int32_t *walks, int32_t direct, uint16_t *minutes) {
    const Pair *at[CURSOR_LIMIT], *end[CURSOR_LIMIT]; int32_t arrival[CURSOR_LIMIT], departure[CURSOR_LIMIT], walk[CURSOR_LIMIT], shift[CURSOR_LIMIT], cursors = 0; const int32_t step = to_place ? 1 : -1;
#define SEEK(c, latest) ({ int32_t is_there = 0; for (; at[c] != end[c]; at[c] += step) { \
        const int32_t own = to_place ? arrival_of(at[c]->arrive) + shift[c] : -at[c]->leave - taken_off(at[c]->arrive) + walk[c] + shift[c]; if (own > (latest)) continue; \
        int32_t leave; if (to_place) { leave = at[c]->leave + taken_off(at[c]->arrive); for (const Pair *next = at[c] + 1; next != end[c] && next->leave + most_taken_off > leave; next++) { const int32_t other = next->leave + taken_off(next->arrive); if (other > leave) leave = other; } leave += shift[c] - walk[c]; } \
        else leave = -arrival_of(at[c]->arrive) + shift[c]; \
        arrival[c] = own; departure[c] = leave; is_there = 1; break; } is_there; })
    for (int32_t entry = 0; entry < entries; entry++) for (int32_t before = 0; before < 2 && cursors < CURSOR_LIMIT; before++) {
        const StationState *state = before ? &before_states[stations[entry]] : &station_states[stations[entry]]; const int32_t count = (int32_t)state->count; const Pair *pairs = pairs_of(state); if (!count) continue;
        walk[cursors] = walks[entry]; shift[cursors] = before ? -DAY_SECONDS : 0;
        // Halving instead of walking to the first that can arrive today.
        int32_t low = 0, high = count;
        if (to_place) { while (low < high) { const int32_t middle = (low + high) / 2; if (arrival_of(pairs[middle].arrive) + shift[cursors] >= DAY_SECONDS) low = middle + 1; else high = middle; } at[cursors] = pairs + low; end[cursors] = pairs + count; }
        else { while (low < high) { const int32_t middle = (low + high) / 2; if (-pairs[middle].leave - most_taken_off + walk[cursors] + shift[cursors] >= DAY_SECONDS) high = middle; else low = middle + 1; } at[cursors] = pairs + low - 1; end[cursors] = pairs - 1; }
        if (SEEK(cursors, DAY_SECONDS - 1)) cursors++;
    }
    const long long limit = direct < CEILING_SECONDS ? direct : CEILING_SECONDS; int32_t second = DAY_SECONDS - 1;
    for (int32_t hour = 23; hour >= 0; hour--) {
        const int32_t hour_start = hour * 3600; long long sum = 0;
        while (second >= hour_start) {
            int32_t leave = EXHAUSTED, until = EXHAUSTED;
            for (int32_t c = 0; c < cursors; c++) if (departure[c] > leave || (departure[c] == leave && arrival[c] < until)) { leave = departure[c]; until = arrival[c]; }
            const int32_t first = cursors && until > hour_start ? until : hour_start; const long long here = second - first + 1;
            long long line = cursors ? (long long)leave + limit : (long long)first - 1; if (line > second) line = second;       // up to here arrival - leave, later the limit
            if (line >= first) { const long long on = line - first + 1; sum += (first + line) * on / 2 - on * leave + (here - on) * limit; } else sum += here * limit;
            second = first - 1;
            for (int32_t c = 0; c < cursors; c++) if (arrival[c] > second && !SEEK(c, second)) { cursors--; at[c] = at[cursors]; end[c] = end[cursors]; walk[c] = walk[cursors]; shift[c] = shift[cursors]; arrival[c] = arrival[cursors]; departure[c] = departure[cursors]; c--; }
        }
        minutes[hour] = (uint16_t)((sum / 3600 + 30) / 60);
    }
}
EXPORT(evaluate_arrivals) void evaluate_arrivals(int32_t tiles, const int32_t *offsets, const int32_t *stations, const int32_t *seconds, const int32_t *direct, uint16_t *out) {
    for (int32_t t = 0; t < tiles; t++) { const int32_t first = offsets[t], count = offsets[t + 1] - first;
        if (scan_direction == DIRECTION_TO_PLACE) arrival_means(1, count, stations + first, seconds + first, direct[t], out + 24 * (size_t)t); else arrival_means(0, count, stations + first, seconds + first, direct[t], out + 24 * (size_t)t); }
}
