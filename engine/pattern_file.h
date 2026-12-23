// The packed form of running patterns: 17 streams of bytes, described in engine/PATTERN-FILE.md. Writer and reader are one
// function (code_patterns): with "reading" it takes every number from the streams, without it writes the number it is given.
// So the two cannot drift apart. The streams are then compressed with deflate, which browsers unpack by themselves.
// No C library, so that it compiles to WebAssembly. Needs the integer types and size_t from the file that includes it.

#define PATTERN_KINDS 4
#define START_BITS 19                      /* a trip: start second, then one bit per kind of day */
#define START_LIMIT (1 << START_BITS)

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

enum { PATTERN_FIRST_STATION, PATTERN_MODE, SAME_RIDES, RIDE_CHANGE, NEW_STATION, RIDE_MINUTES, RIDE_MINUTES_MORE, RIDE_SECONDS, DWELL_MINUTES, DWELL_SECONDS_LONG,
       RIDE_MARKS, PATTERN_TRIPS, TRIP_KINDS, FIRST_HOUR, FIRST_MINUTE, TRIP_STEP, TRIP_SECONDS, PATTERN_STREAMS };
typedef struct { uint8_t *at, *end; } ByteStream;
typedef struct { ByteStream streams[PATTERN_STREAMS]; int32_t failed; } PatternStreams;     // failed: a stream ended too early or has no more room

static inline __attribute__((always_inline)) uint32_t code_byte(PatternStreams *all, int32_t number, uint32_t value, const int32_t reading) {
    ByteStream *stream = &all->streams[number];
    if (stream->at >= stream->end) { all->failed = 1; return 0; }
    if (reading) return *stream->at++;
    *stream->at++ = (uint8_t)value; return value;
}
// Any number: 7 bits in each byte, the lowest first; the high bit says that more follow.
static inline __attribute__((always_inline)) uint32_t code_number(PatternStreams *all, int32_t number, uint32_t value, const int32_t reading) {
    if (reading) {
        uint32_t result = 0;
        for (int32_t shift = 0; shift < 35; shift += 7) { const uint32_t byte = code_byte(all, number, 0, 1); result |= (byte & 127) << shift; if (byte < 128) break; }
        return result;
    }
    uint32_t left = value;
    for (; left > 127; left >>= 7) code_byte(all, number, (left & 127) | 128, 0);
    code_byte(all, number, left, 0);
    return value;
}
// Seconds: whole minutes up to 254 as one byte, everything else as 255 and the seconds in a stream of their own.
static inline __attribute__((always_inline)) uint32_t code_seconds(PatternStreams *all, int32_t minutes_stream, int32_t seconds_stream, uint32_t value, const int32_t reading) {
    const uint32_t minutes = code_byte(all, minutes_stream, value % 60 == 0 && value / 60 < 255 ? value / 60 : 255, reading);
    return minutes < 255 ? 60 * minutes : code_number(all, seconds_stream, value, reading);
}
static inline uint32_t fold_sign(int32_t value) { return ((uint32_t)value << 1) ^ (uint32_t)(value >> 31); }              // 0, -1, 1, -2, 2 ... as 0, 1, 2, 3, 4 ...
static inline int32_t unfold_sign(uint32_t value) { return (int32_t)(value >> 1) ^ -(int32_t)(value & 1); }

// Room for what is remembered on the way, in bytes: per situation the last ride seen in it, and per station the stations that followed it.
#define FOLLOWERS 6
#define SITUATION_BITS 20
#define NOTHING 0xFFFFFFFFu
static inline size_t pattern_memory_bytes(uint32_t station_count) { return ((size_t)8 << SITUATION_BITS) + 4 * FOLLOWERS * (size_t)station_count; }
static inline uint32_t situation(uint32_t before, uint32_t from, uint32_t to) {
    return (((before * 0x9E3779B1u) ^ (from * 0x85EBCA77u + 0x1234567u) ^ (to * 0xC2B2AE3Du)) * 0x27D4EB2Fu) >> (32 - SITUATION_BITS);
}
static inline uint32_t station_of(const Patterns *all, uint32_t ride) { return all->ride_from[ride] & ~LAST_RIDE; }

// Codes everything. Returns 0, or -1 when the streams do not fit the counts (reading) or have no room (writing).
static inline __attribute__((always_inline)) int32_t code_patterns(PatternStreams *streams, Patterns *all, uint32_t *memory, const int32_t reading) {
    uint32_t *last_after_two = memory, *last_on_leg = memory + ((size_t)1 << SITUATION_BITS), *followers = last_on_leg + ((size_t)1 << SITUATION_BITS);
    const uint32_t stations = all->station_count;
    for (size_t index = 0; index < ((size_t)2 << SITUATION_BITS) + FOLLOWERS * (size_t)stations; index++) memory[index] = NOTHING;
#define BYTE(stream, value) code_byte(streams, stream, value, reading)
#define NUMBER(stream, value) code_number(streams, stream, value, reading)
#define STOP_IF(condition) if (reading && (condition)) return -1
    uint32_t ride = 0, trip = 0, station_before = 0;
    if (reading) all->pattern_first_ride[0] = all->pattern_first_trip[0] = 0;
    for (uint32_t pattern = 0; pattern < all->pattern_count; pattern++) {
        STOP_IF(ride >= all->ride_count || streams->failed);
        const uint32_t first_ride = ride;
        uint32_t from = reading ? 0 : station_of(all, ride);
        from = station_before + (uint32_t)unfold_sign(NUMBER(PATTERN_FIRST_STATION, fold_sign((int32_t)(from - station_before)))); station_before = from;
        STOP_IF(from >= stations);
        const uint32_t mode = BYTE(PATTERN_MODE, reading ? 0 : all->pattern_mode[pattern]); if (reading) all->pattern_mode[pattern] = (uint8_t)mode;

        // "model": an earlier ride from this station; the pattern is expected to go on like it. same_left: how many rides are still
        // known to be equal to their models (NOTHING: all to the end of the pattern).
        uint32_t model = pattern && station_of(all, all->pattern_first_ride[pattern - 1]) == from ? all->pattern_first_ride[pattern - 1] : NOTHING;
        uint32_t before = stations, same_left = 0, same_known = 0, is_last;
        do {
            STOP_IF(ride >= all->ride_count);
            const uint32_t has_model = model != NOTHING, model_last = has_model ? all->ride_from[model] >> 31 : 0;
            uint32_t to, seconds, rules, is_same = 0, follows_model;
            if (has_model && !same_known) {
                if (!reading) for (same_left = 0;; same_left++) {
                    const uint32_t here = ride + same_left, there = model + same_left;
                    if (all->ride_to[here] != all->ride_to[there] || all->ride_seconds[here] != all->ride_seconds[there] || all->ride_rules[here] != all->ride_rules[there] || all->ride_from[here] >> 31 != all->ride_from[there] >> 31) break;
                    if (all->ride_from[here] >> 31) { same_left = NOTHING; break; }
                }
                same_left = NUMBER(SAME_RIDES, same_left + 1) - 1; same_known = 1;
            }
            if (has_model && same_left) { is_same = 1; if (same_left != NOTHING) same_left--; } else same_known = 0;
            if (is_same) {
                to = all->ride_to[model]; seconds = all->ride_seconds[model]; rules = all->ride_rules[model]; is_last = model_last; follows_model = 1;
            } else {
                // Where it goes: 0 as expected (the model's station, else the one that followed here last), 1 to 6 another one that
                // followed here before, 7 a station named in full.
                uint32_t *known = followers + FOLLOWERS * (size_t)from; const uint32_t expected = has_model ? all->ride_to[model] : known[0];
                uint32_t change = 0, choice = 7; to = 0; seconds = 0; rules = 0; is_last = 0;
                if (reading) { change = BYTE(RIDE_CHANGE, 0); choice = change & 7; }
                else {
                    to = all->ride_to[ride]; seconds = all->ride_seconds[ride]; rules = all->ride_rules[ride]; is_last = all->ride_from[ride] >> 31;
                    if (to == expected) choice = 0;
                    else for (uint32_t place = 0, rank = 0; place < FOLLOWERS && known[place] != NOTHING; place++) if (known[place] != expected && (rank++, known[place] == to)) { choice = rank; break; }
                }
                if (choice == 0) to = expected;
                else if (choice == 7) to = from + (uint32_t)unfold_sign(NUMBER(NEW_STATION, fold_sign((int32_t)(to - from))));
                else if (reading) { to = NOTHING; for (uint32_t place = 0, rank = 0; place < FOLLOWERS; place++) if (known[place] != expected && ++rank == choice) { to = known[place]; break; } }
                STOP_IF(to >= stations);
                follows_model = choice == 0 && has_model;
                // Expected ride seconds: the model's, else the last ones on this leg, else the last ones the other way round.
                uint32_t is_expected = follows_model, expected_seconds = follows_model ? all->ride_seconds[model] : 0;
                if (!is_expected) {
                    const uint32_t there = last_on_leg[situation(stations, from, to)], back = last_on_leg[situation(stations, to, from)];
                    if (there != NOTHING && station_of(all, there) == from && all->ride_to[there] == to) { is_expected = 1; expected_seconds = all->ride_seconds[there]; }
                    else if (back != NOTHING && station_of(all, back) == to && all->ride_to[back] == from) { is_expected = 1; expected_seconds = all->ride_seconds[back]; }
                }
                const uint32_t model_rules = has_model ? all->ride_rules[model] : BOARD | ALIGHT | TICKET, expected_dwell = ride > first_ride ? model_rules & DWELL_SECONDS : 0;
                if (!reading) {
                    change = choice | (is_expected && seconds == expected_seconds ? 0 : 8) | ((rules & DWELL_SECONDS) == expected_dwell ? 0 : 16) | (rules >> 29 == model_rules >> 29 ? 0 : 32) | (is_last == model_last ? 0 : 64);
                    BYTE(RIDE_CHANGE, change);
                } else { seconds = expected_seconds; is_last = model_last ^ (change >> 6 & 1); }
                if (change & 8) {
                    if (is_expected && expected_seconds % 60 == 0) {        // a few minutes more or less than expected
                        const int32_t more = (int32_t)(seconds - expected_seconds);
                        const uint32_t minutes = BYTE(RIDE_MINUTES_MORE, more % 60 == 0 && more > -6000 && more < 6000 ? fold_sign(more / 60) : 255);
                        seconds = minutes < 255 ? expected_seconds + (uint32_t)(60 * unfold_sign(minutes)) : NUMBER(RIDE_SECONDS, seconds);
                    } else seconds = code_seconds(streams, RIDE_MINUTES, RIDE_SECONDS, seconds, reading);
                }
                const uint32_t dwell = change & 16 ? code_seconds(streams, DWELL_MINUTES, DWELL_SECONDS_LONG, rules & DWELL_SECONDS, reading) : expected_dwell;
                const uint32_t marks = change & 32 ? BYTE(RIDE_MARKS, rules >> 29) : model_rules >> 29;
                STOP_IF(dwell > DWELL_SECONDS || marks > 7);
                rules = dwell | marks << 29;
                // Remember: "to" is now the first follower of "from", and "from" a possible one of "to".
                uint32_t place = 0; while (place < FOLLOWERS - 1 && known[place] != to) place++;
                for (; place > 0; place--) known[place] = known[place - 1];
                known[0] = to;
                uint32_t *back = followers + FOLLOWERS * (size_t)to; place = 0;
                while (place < FOLLOWERS && back[place] != NOTHING && back[place] != from) place++;
                if (place < FOLLOWERS && back[place] == NOTHING) back[place] = from;
            }
            if (reading) { all->ride_from[ride] = from | is_last << 31; all->ride_to[ride] = to; all->ride_seconds[ride] = seconds; all->ride_rules[ride] = rules; }
            // The next model: the ride after this one's if that was followed, else the one after the last ride that came the same way.
            uint32_t *same_way = &last_after_two[situation(before, from, to)], *leg = &last_on_leg[situation(stations, from, to)], next = NOTHING;
            if (follows_model && !model_last) next = model + 1;
            else if (*same_way != NOTHING && all->ride_to[*same_way] == to && !(all->ride_from[*same_way] >> 31)) next = *same_way + 1;
            else if (*leg != NOTHING && all->ride_to[*leg] == to && !(all->ride_from[*leg] >> 31)) next = *leg + 1;
            *same_way = ride; *leg = ride; model = next;
            before = from; from = to; ride++;
        } while (!is_last);
        if (reading) all->pattern_first_ride[pattern + 1] = ride;

        const uint32_t trips_here = 1 + NUMBER(PATTERN_TRIPS, reading ? 0 : all->pattern_first_trip[pattern + 1] - trip - 1), first_trip = trip;
        STOP_IF(trips_here == 0 || trips_here > all->trip_count - trip);
        uint32_t start = 0, step_before = 0, other_step = 0, hour_ago = trip;
#define START_OF(trip) (all->trips[trip] & (START_LIMIT - 1))
        for (; trip < first_trip + trips_here; trip++) {
            const uint32_t wanted = reading ? 0 : START_OF(trip), kinds = BYTE(TRIP_KINDS, reading ? 0 : all->trips[trip] >> START_BITS);
            if (trip == first_trip) {
                const uint32_t hour = BYTE(FIRST_HOUR, wanted % 60 ? 255 : wanted / 3600);
                start = hour < 255 ? 3600 * hour + 60 * BYTE(FIRST_MINUTE, wanted / 60 % 60) : NUMBER(TRIP_SECONDS, wanted);
            } else {
                // The seconds since the trip before: 0 as an hour ago (or, without one, as before; at first an hour), 1 as before,
                // 2 as the last different step, 3 seconds in full, 4 and more: minutes + 4.
                while (hour_ago < trip - 1 && START_OF(hour_ago) + 3600 <= start) hour_ago++;
                uint32_t expected = step_before ? step_before : 3600, step = wanted - start;
                if (hour_ago > first_trip && START_OF(hour_ago - 1) + 3600 == start) expected = START_OF(hour_ago) + 3600 - start;
                const uint32_t code = BYTE(TRIP_STEP, step == expected ? 0 : step == step_before ? 1 : step == other_step ? 2 : step % 60 == 0 && step / 60 < 252 ? 4 + step / 60 : 3);
                step = code == 0 ? expected : code == 1 ? step_before : code == 2 ? other_step : code == 3 ? NUMBER(TRIP_SECONDS, step) : 60 * (code - 4);
                if (step != step_before) { other_step = step_before; step_before = step; }
                start += step;
            }
            STOP_IF(start >= START_LIMIT || kinds >= 1u << PATTERN_KINDS);
            if (reading) all->trips[trip] = start | kinds << START_BITS;
        }
        if (reading) all->pattern_first_trip[pattern + 1] = trip;
    }
    if (reading) for (int32_t number = 0; number < PATTERN_STREAMS; number++) if (streams->streams[number].at != streams->streams[number].end) return -1;     // something is left over
    return ride == all->ride_count && trip == all->trip_count && !streams->failed ? 0 : -1;
#undef BYTE
#undef NUMBER
#undef STOP_IF
#undef START_OF
}
