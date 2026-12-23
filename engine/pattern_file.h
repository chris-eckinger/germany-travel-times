// The pattern file: the timetable of one region or country for all four kinds of day. The format is described in
// engine/PATTERN-FILE.md. Encoder and decoder are one function (code_patterns): with "decoding" it reads each number from the
// stream, without it writes the number it is given. So the two cannot drift apart.
// No C library, so that it compiles to WebAssembly. Needs the integer types and size_t from the file that includes it.

#define PATTERN_FILE_MAGIC 0x31544150u     /* "PAT1" */
#define PATTERN_HEADER_BYTES 64
#define PATTERN_KINDS 4
#define START_BITS 19                      /* a trip: start second, then one bit per kind of day */
#define START_LIMIT (1 << START_BITS)

// ---------------------------------------------------------------------------------------------------------------------
// Range coder for yes/no decisions. Every decision has a cell that estimates how likely "yes" is, as the mean of a quick and a
// slow estimate (16 bits each).

typedef struct { uint16_t quick, slow; } Likelihood;
typedef struct { uint32_t low, high, value; const uint8_t *in, *in_end; uint8_t *out, *out_end; int32_t decoding, failed; } Coder;

static inline __attribute__((always_inline)) uint32_t code_decision(Coder *coder, Likelihood *cell, uint32_t yes, const int32_t decoding) {
    const uint32_t likely = ((uint32_t)cell->quick + cell->slow) >> 1, range = coder->high - coder->low;
    const uint32_t middle = coder->low + (range >> 16) * likely + (((range & 0xFFFF) * likely) >> 16);     // low..middle: yes
    if (decoding) yes = coder->value <= middle;
    if (yes) { coder->high = middle; cell->quick += (uint16_t)((65535 - cell->quick) >> 4); cell->slow += (uint16_t)((65535 - cell->slow) >> 7); }
    else { coder->low = middle + 1; cell->quick -= cell->quick >> 4; cell->slow -= cell->slow >> 7; }
    while (((coder->low ^ coder->high) >> 24) == 0) {
        if (decoding) coder->value = (coder->value << 8) | (coder->in < coder->in_end ? *coder->in++ : 0);
        else if (coder->out < coder->out_end) *coder->out++ = (uint8_t)(coder->high >> 24); else coder->failed = 1;
        coder->low <<= 8; coder->high = (coder->high << 8) | 255;
    }
    return yes;
}
// A number of a fixed count of bits, highest bit first; every prefix has a cell of its own.
static inline __attribute__((always_inline)) uint32_t code_bits(Coder *coder, Likelihood *cells, uint32_t value, int32_t bits, const int32_t decoding) {
    uint32_t prefix = 1;
    for (int32_t bit = bits - 1; bit >= 0; bit--) prefix = 2 * prefix + code_decision(coder, &cells[prefix], (value >> bit) & 1, decoding);
    return prefix - (1u << bits);
}
// Any number below 2^31: its count of binary digits step by step, then the digits; the first three with cells by prefix. Uses 1,344 cells.
#define NUMBER_CELLS 1344
static __attribute__((noinline)) uint32_t code_number(Coder *coder, Likelihood *cells, uint32_t value, const int32_t decoding) {
    int32_t digits = 0; const int32_t wanted = decoding ? 0 : 31 - __builtin_clz(value + 1); uint32_t prefix = 1;
    while (digits < 31 && code_decision(coder, &cells[digits], digits < wanted, decoding)) digits++;
    uint32_t number = 1;
    for (int32_t digit = digits - 1; digit >= 0; digit--) {
        const uint32_t bit = ((value + 1) >> digit) & 1;
        if (digits - 1 - digit < 3) { const uint32_t coded = code_decision(coder, &cells[32 + digits * 8 + (int32_t)prefix], bit, decoding); prefix = 2 * prefix + coded; number = 2 * number + coded; }
        else number = 2 * number + code_decision(coder, &cells[320 + digits * 32 + digit], bit, decoding);
    }
    return number - 1;
}
static inline uint32_t fold_sign(int32_t value) { return ((uint32_t)value << 1) ^ (uint32_t)(value >> 31); }
static inline int32_t unfold_sign(uint32_t value) { return (int32_t)(value >> 1) ^ -(int32_t)(value & 1); }

// ---------------------------------------------------------------------------------------------------------------------
// The contents. Rides are numbered through all patterns in travel order.

typedef struct {
    uint32_t station_count, pattern_count, ride_count, trip_count;
    uint32_t *pattern_first_ride;          // pattern_count + 1
    uint8_t *pattern_mode;                 // 0 bus, tram and others, 1 underground and suburban rail, 2 train
    uint32_t *pattern_first_trip;          // pattern_count + 1
    uint32_t *ride_from;                   // station; LAST_RIDE is set on the last ride of a pattern
    uint32_t *ride_to;
    uint32_t *ride_seconds;
    uint32_t *ride_rules;                  // dwell seconds before the ride (0 for a pattern's first) | BOARD | ALIGHT | TICKET
    uint32_t *trips;                       // start second | kinds of day << START_BITS; rising within a pattern
} Patterns;
#define LAST_RIDE 0x80000000u
#define DWELL_SECONDS 0x1FFFFFFFu
#define BOARD (1u << 29)                   /* may board where the ride begins */
#define ALIGHT (1u << 30)                  /* may alight where it ends */
#define TICKET (1u << 31)                  /* the Deutschlandticket covers the ride */

// Room the model needs besides the contents, in bytes: tables with the last ride seen in a situation, and the cells.
#define FOLLOWERS 6                        /* remembered next stations per station */
#define SITUATION_BITS 20
#define CELL_COUNT 131072
#define NOTHING 0xFFFFFFFFu
static inline size_t pattern_model_bytes(uint32_t station_count) { return ((size_t)8 << SITUATION_BITS) + 4 * FOLLOWERS * (size_t)station_count + CELL_COUNT * sizeof(Likelihood); }

static inline uint32_t situation(uint32_t before, uint32_t from, uint32_t to) {
    return (((before * 0x9E3779B1u) ^ (from * 0x85EBCA77u + 0x1234567u) ^ (to * 0xC2B2AE3Du)) * 0x27D4EB2Fu) >> (32 - SITUATION_BITS);
}
static inline uint32_t at_most(uint32_t value, uint32_t limit) { return value < limit ? value : limit; }

// Codes everything. Returns 0, or -1 when the stream does not fit the counts (decoding) or the room for the output (encoding).
static inline __attribute__((always_inline)) int32_t code_patterns(Coder *coder, Patterns *all, uint8_t *model_room, const int32_t decoding) {
    uint32_t *last_after_two = (uint32_t *)model_room, *last_on_leg = last_after_two + ((size_t)1 << SITUATION_BITS), *followers = last_on_leg + ((size_t)1 << SITUATION_BITS);
    const uint32_t stations = all->station_count;
    Likelihood *cells = (Likelihood *)(followers + FOLLOWERS * (size_t)stations);
    for (size_t index = 0; index < ((size_t)2 << SITUATION_BITS) + FOLLOWERS * (size_t)stations; index++) last_after_two[index] = NOTHING;
    for (uint32_t index = 0; index < CELL_COUNT; index++) cells[index].quick = cells[index].slow = 32768;
    // the cells of each kind of decision
    Likelihood *first_station_cells = cells, *mode_cells = first_station_cells + 2048, *same_cells = mode_cells + 64, *follower_cells = same_cells + 1024, *rank_cells = follower_cells + 1024,
        *new_station_cells = rank_cells + 64, *seconds_same_cells = new_station_cells + 2048, *seconds_minutes_cells = seconds_same_cells + 1024, *seconds_cells = seconds_minutes_cells + 22 * 64 + 64,
        *dwell_cells = seconds_cells + 2 * NUMBER_CELLS, *rules_cells = dwell_cells + 64 + 2 * NUMBER_CELLS, *last_cells = rules_cells + 512, *trip_count_cells = last_cells + 128,
        *kinds_cells = trip_count_cells + 4 * NUMBER_CELLS, *gap_cells = kinds_cells + 1024, *first_minute_cells = gap_cells + 64, *gap_minute_cells = first_minute_cells + 8192,
        *other_time_cells = gap_minute_cells + 5 * 256;
#define DECIDE(cell, yes) code_decision(coder, &(cell), (yes), decoding)
#define BITS(first_cell, value, bits) code_bits(coder, (first_cell), (value), (bits), decoding)
#define NUMBER(first_cell, value) code_number(coder, (first_cell), (value), decoding)
#define SEARCH_FAILED(condition) if (decoding && (condition)) return -1
    uint32_t ride = 0, trip = 0, station_before = 0, mode = 0, kinds = 0, count_context = 0;
    if (decoding) all->pattern_first_ride[0] = all->pattern_first_trip[0] = 0;
    for (uint32_t pattern = 0; pattern < all->pattern_count; pattern++) {
        SEARCH_FAILED(ride >= all->ride_count);
        const uint32_t first_ride = ride;
        uint32_t from = decoding ? 0 : all->ride_from[ride] & ~LAST_RIDE;
        from = station_before + (uint32_t)unfold_sign(NUMBER(first_station_cells, fold_sign((int32_t)(from - station_before)))); station_before = from;
        SEARCH_FAILED(from >= stations);
        mode = BITS(mode_cells + 4 * mode, decoding ? 0 : all->pattern_mode[pattern], 2); if (decoding) all->pattern_mode[pattern] = (uint8_t)mode;
        // model: a ride seen earlier from this station that we follow for as long as it fits; steps: for how long already
        uint32_t model = pattern && (all->ride_from[all->pattern_first_ride[pattern - 1]] & ~LAST_RIDE) == from ? all->pattern_first_ride[pattern - 1] : NOTHING;
        uint32_t steps = 0, before = stations, misses = 0, station_misses = 0, seconds_misses = 0, dwell_misses = 0, is_last;
        do {
            SEARCH_FAILED(ride >= all->ride_count);
            uint32_t to = 0, seconds = 0, rules = 0, same = 0, has_model = model != NOTHING;
            is_last = 0;
            if (!decoding) { to = all->ride_to[ride]; seconds = all->ride_seconds[ride]; rules = all->ride_rules[ride]; is_last = all->ride_from[ride] >> 31; }
            const uint32_t length = at_most(steps, 15), model_last = has_model ? all->ride_from[model] >> 31 : 0;
            uint32_t followed = 0;
            if (has_model) {                                      // everything as in the model?
                if (!decoding) same = to == all->ride_to[model] && seconds == all->ride_seconds[model] && rules == all->ride_rules[model] && is_last == model_last;
                same = DECIDE(same_cells[length * 64 + (misses & 31) * 2 + model_last], same); misses = 2 * misses + !same;
            }
            if (same) {
                to = all->ride_to[model]; seconds = all->ride_seconds[model]; rules = all->ride_rules[model]; is_last = model_last; followed = 1;
                station_misses *= 2; seconds_misses *= 2; dwell_misses *= 2;
            } else {
                // the next station: the model's, else the one that followed here last; else one of the other followers; else a new one
                uint32_t *known = followers + FOLLOWERS * (size_t)from, expected = has_model ? all->ride_to[model] : known[0], hit = 0;
                if (expected != NOTHING) hit = DECIDE(follower_cells[has_model * 256 + length * 16 + (station_misses & 15)], to == expected);
                if (hit) to = expected;
                else {
                    uint32_t rank = 0, found = 0;
                    for (uint32_t place = 0; place < FOLLOWERS && known[place] != NOTHING && !found; place++) {
                        if (known[place] == expected) continue;
                        found = DECIDE(rank_cells[rank * 8 + (station_misses & 3) + 4 * has_model], to == known[place]); rank++;
                        if (found) to = known[place];
                    }
                    if (!found) to = from + (uint32_t)unfold_sign(NUMBER(new_station_cells, fold_sign((int32_t)(to - from))));
                    SEARCH_FAILED(to >= stations);
                }
                station_misses = 2 * station_misses + !hit; followed = hit && has_model;
                // ride seconds: as in the model, else as last time on this leg, else as last time the other way round
                uint32_t source = 0, expected_seconds = 0, equal = 0;
                if (followed) { source = 3; expected_seconds = all->ride_seconds[model]; }
                else {
                    const uint32_t there = last_on_leg[situation(stations, from, to)], back = last_on_leg[situation(stations, to, from)];
                    if (there != NOTHING && (all->ride_from[there] & ~LAST_RIDE) == from && all->ride_to[there] == to) { source = 2; expected_seconds = all->ride_seconds[there]; }
                    else if (back != NOTHING && (all->ride_from[back] & ~LAST_RIDE) == to && all->ride_to[back] == from) { source = 1; expected_seconds = all->ride_seconds[back]; }
                }
                if (source) equal = DECIDE(seconds_same_cells[source * 256 + (seconds_misses & 15) * 16 + length], seconds == expected_seconds);
                if (equal) seconds = expected_seconds;
                else {
                    const uint32_t near = source ? 1 + at_most((expected_seconds + 30) / 60, 20) : 0;
                    const uint32_t whole = DECIDE(seconds_same_cells[source ? 1 + (expected_seconds % 60 == 0) : 0], seconds % 60 == 0);
                    uint32_t minutes = 63;
                    if (whole) minutes = BITS(seconds_minutes_cells + near * 64, at_most(seconds / 60, 63), 6);
                    if (minutes < 63) seconds = 60 * minutes;
                    else seconds = NUMBER(seconds_cells + whole * NUMBER_CELLS, whole ? seconds / 60 : seconds) * (whole ? 60 : 1);
                }
                seconds_misses = 2 * seconds_misses + !equal;
                const uint32_t model_rules = has_model ? all->ride_rules[model] : 0;
                uint32_t dwell = 0;
                if (ride > first_ride) {
                    const uint32_t expected_dwell = model_rules & DWELL_SECONDS; dwell = rules & DWELL_SECONDS;
                    if (DECIDE(dwell_cells[(has_model ? 1 + (expected_dwell > 0) : 0) * 8 + (dwell_misses & 7)], dwell == expected_dwell)) { dwell = expected_dwell; dwell_misses *= 2; }
                    else {
                        const uint32_t whole = DECIDE(dwell_cells[32 + (expected_dwell > 0)], dwell % 60 == 0);
                        dwell = NUMBER(dwell_cells + 64 + whole * NUMBER_CELLS, whole ? dwell / 60 : dwell) * (whole ? 60 : 1); dwell_misses = 2 * dwell_misses + 1;
                    }
                }
                SEARCH_FAILED(dwell > DWELL_SECONDS);
                uint32_t marks = rules >> 29; const uint32_t model_marks = model_rules >> 29, first = ride == first_ride;
                uint32_t as_model = 0;
                if (has_model) as_model = DECIDE(rules_cells[model_marks * 32 + first * 16 + length], marks == model_marks);
                marks = as_model ? model_marks : BITS(rules_cells + 256 + (has_model ? 8 + 8 * model_marks : 0) + first * 72, marks, 3);
                rules = dwell | marks << 29;
                is_last = DECIDE(last_cells[(has_model ? 1 + model_last : 0) * 32 + at_most(steps, 7) * 4 + (station_misses & 3)], is_last);
            }
            if (decoding) { all->ride_from[ride] = from | is_last << 31; all->ride_to[ride] = to; all->ride_seconds[ride] = seconds; all->ride_rules[ride] = rules; }
            // remember: "to" is now the first follower of "from"; "from" is a possible follower of "to"
            {
                uint32_t *known = followers + FOLLOWERS * (size_t)from, place = 0;
                while (place < FOLLOWERS - 1 && known[place] != to) place++;
                for (; place > 0; place--) known[place] = known[place - 1];
                known[0] = to;
                uint32_t *back = followers + FOLLOWERS * (size_t)to; place = 0;
                while (place < FOLLOWERS && back[place] != NOTHING && back[place] != from) place++;
                if (place < FOLLOWERS && back[place] == NOTHING) back[place] = from;
            }
            // the ride to look at next: the one after the model's if the model was followed, else the one after the last ride that came the same way
            uint32_t *same_way = &last_after_two[situation(before, from, to)], *leg = &last_on_leg[situation(stations, from, to)], next = NOTHING;
            if (followed && !model_last) { next = model + 1; steps++; }
            else {
                steps = 0;
                if (*same_way != NOTHING && all->ride_to[*same_way] == to && !(all->ride_from[*same_way] >> 31)) { next = *same_way + 1; steps = 2; }
                else if (*leg != NOTHING && all->ride_to[*leg] == to && !(all->ride_from[*leg] >> 31)) next = *leg + 1;
            }
            *same_way = ride; *leg = ride; model = is_last ? NOTHING : next;
            before = from; from = to; ride++;
        } while (!is_last);
        if (decoding) all->pattern_first_ride[pattern + 1] = ride;

        // the trips of the pattern
        const uint32_t trips_here = 1 + NUMBER(trip_count_cells + at_most(count_context, 3) * NUMBER_CELLS, decoding ? 0 : all->pattern_first_trip[pattern + 1] - trip - 1), first_trip = trip;
        SEARCH_FAILED(trips_here > all->trip_count - trip);
        count_context = 31 - __builtin_clz(trips_here);
        uint32_t start = 0, gap = 0, other_gap = 0, hour_before = trip, hour_missed = 0;
        for (; trip < first_trip + trips_here; trip++) {
            const uint32_t first = trip == first_trip, wanted = decoding ? 0 : all->trips[trip] & (START_LIMIT - 1), wanted_kinds = decoding ? 0 : all->trips[trip] >> START_BITS;
            if (!DECIDE(kinds_cells[first * 16 + kinds], wanted_kinds == kinds)) kinds = BITS(kinds_cells + 64 + first * 256 + kinds * 16, wanted_kinds, 4);
            uint32_t step = wanted - start;
            if (first) {
                const uint32_t whole = DECIDE(gap_cells[0], wanted % 60 == 0);
                uint32_t minute = 4095;
                if (whole) minute = BITS(first_minute_cells, at_most(wanted / 60, 4095), 12);
                start = minute < 4095 ? 60 * minute : NUMBER(other_time_cells, wanted);
            } else {
                // expected: the step that followed an hour ago, the step before, the step before that one, else a number
                while (hour_before < trip - 1 && (all->trips[hour_before] & (START_LIMIT - 1)) + 3600 <= start) hour_before++;
                uint32_t hourly = NOTHING, done = 0;
                if (hour_before > first_trip && (all->trips[hour_before - 1] & (START_LIMIT - 1)) + 3600 == start) hourly = (all->trips[hour_before] & (START_LIMIT - 1)) + 3600 - start;
                if (hourly != NOTHING) { done = DECIDE(gap_cells[8 + (hourly == gap) + 2 * hour_missed], step == hourly); hour_missed = !done; if (done) step = hourly; }
                if (!done && gap && gap != hourly) { done = DECIDE(gap_cells[1 + (trip - first_trip > 3) + 2 * (hourly != NOTHING)], step == gap); if (done) step = gap; }
                if (!done && other_gap && other_gap != gap && other_gap != hourly) { done = DECIDE(gap_cells[5], step == other_gap); if (done) step = other_gap; }
                if (!done) {
                    const uint32_t whole = DECIDE(gap_cells[6], step % 60 == 0), usual = gap == 3600 ? 1 : gap == 1800 ? 2 : gap == 1200 ? 3 : gap == 600 ? 4 : 0;
                    uint32_t minutes = 255;
                    if (whole) minutes = BITS(gap_minute_cells + usual * 256, at_most(step / 60, 255), 8);
                    step = minutes < 255 ? 60 * minutes : NUMBER(other_time_cells, step);
                }
                if (step != gap) { other_gap = gap; gap = step; }
                start += step;
            }
            SEARCH_FAILED(start >= START_LIMIT);
            if (decoding) all->trips[trip] = start | kinds << START_BITS;
        }
        if (decoding) all->pattern_first_trip[pattern + 1] = trip;
    }
    return ride == all->ride_count && trip == all->trip_count && !coder->failed ? 0 : -1;
#undef DECIDE
#undef BITS
#undef NUMBER
#undef SEARCH_FAILED
}

// A check number over the contents, kept in the header, so that a damaged file or a wrong reader is noticed.
static uint32_t pattern_check_number(const Patterns *all) {
    uint32_t sum = 2166136261u;
#define ADD(value) sum = (sum ^ (value)) * 16777619u
    for (uint32_t ride = 0; ride < all->ride_count; ride++) { ADD(all->ride_from[ride]); ADD(all->ride_to[ride]); ADD(all->ride_seconds[ride]); ADD(all->ride_rules[ride]); }
    for (uint32_t pattern = 0; pattern < all->pattern_count; pattern++) { ADD(all->pattern_mode[pattern]); ADD(all->pattern_first_trip[pattern + 1]); }
    for (uint32_t trip = 0; trip < all->trip_count; trip++) ADD(all->trips[trip]);
#undef ADD
    return sum;
}
