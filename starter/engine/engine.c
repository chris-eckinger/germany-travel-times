// Whole-day travel-time profile "everyone -> one place", built for WebAssembly (no C library).
// One service day is stored once and scanned as three shifted copies: yesterday's trips that are still
// running after midnight, today's trips, and tomorrow's trips.
typedef unsigned char uint8_t; typedef unsigned short uint16_t; typedef int int32_t; typedef unsigned int uint32_t; typedef __SIZE_TYPE__ size_t;

#define NEVER 0x3fffffff
#define CHANGE_SLACK_SECONDS 120
#define ACCESS_STRAIGHT_LINE_METRES 640.0f   /* about 800 m on real streets */
#define DETOUR_FACTOR 1.25f
#define WALK_METRES_PER_SECOND (4.8f / 3.6f)
#define DAY_SECONDS 86400
#define CEILING_SECONDS (24 * 3600)
#define EIGHTEEN_BITS 0x3FFFFu

typedef struct { int32_t departure, arrival; } Pair;
typedef struct { Pair *pairs; int32_t count, capacity; } Profile;

extern unsigned char __heap_base;
static size_t heap_top = 0;
static int32_t out_of_memory = 0;

__attribute__((export_name("allocate"))) void *allocate(size_t bytes) {
    if (!heap_top) heap_top = ((size_t)&__heap_base + 15) & ~(size_t)15;
    bytes = (bytes + 15) & ~(size_t)15;
    size_t at = heap_top, need = at + bytes, have = __builtin_wasm_memory_size(0) * 65536;
    if (need < at) return 0;
    if (need > have) {                                         // grow in steps of at least 16 MB, so that small blocks do not each ask the browser for memory
        size_t pages = (need - have + 65535) / 65536, step = pages < 256 ? 256 : pages;
        if (__builtin_wasm_memory_grow(0, step) == (size_t)-1 && __builtin_wasm_memory_grow(0, pages) == (size_t)-1) return 0;
    }
    heap_top = need; return (void *)at;
}

// blocks of profile entries, in sizes that are powers of two, reused when a profile outgrows its block
static Pair *free_blocks[32];
static Pair *take_block(int32_t capacity) {
    int size_class = 31 - __builtin_clz((uint32_t)capacity); Pair *block = free_blocks[size_class];
    if (block) { free_blocks[size_class] = *(Pair **)block; return block; }
    return (Pair *)allocate(sizeof(Pair) * (size_t)capacity);
}
static void give_block(Pair *block, int32_t capacity) { int size_class = 31 - __builtin_clz((uint32_t)capacity); *(Pair **)block = free_blocks[size_class]; free_blocks[size_class] = block; }

// Profile invariant: index ascending -> departure strictly descending, arrival strictly descending.
static inline int32_t profile_evaluate(const Profile *profile, int32_t time) {
    int32_t index = profile->count - 1; const Pair *pairs = profile->pairs;
    while (index >= 0 && pairs[index].departure < time) index--;
    return index >= 0 ? pairs[index].arrival : NEVER;
}
static inline void profile_insert(Profile *profile, int32_t departure, int32_t arrival) {
    Pair *pairs = profile->pairs; int32_t position = profile->count;
    while (position > 0 && pairs[position - 1].departure < departure) position--;
    if (position > 0 && pairs[position - 1].arrival <= arrival) return;               // dominated
    while (position > 0 && pairs[position - 1].departure == departure) position--;     // same departure, worse arrival
    int32_t end = position;
    while (end < profile->count && pairs[end].arrival >= arrival) end++;                // earlier departures that arrive no sooner
    int32_t tail = profile->count - end, new_count = position + 1 + tail;
    if (new_count > profile->capacity) {
        int32_t capacity = profile->capacity ? profile->capacity * 2 : 4; while (capacity < new_count) capacity *= 2;
        Pair *bigger = take_block(capacity); if (!bigger) { out_of_memory = 1; return; }
        for (int32_t i = 0; i < profile->count; i++) bigger[i] = pairs[i];
        if (pairs) give_block(pairs, profile->capacity);
        profile->pairs = pairs = bigger; profile->capacity = capacity;
    }
    if (tail > 0 && end > position + 1) for (int32_t i = 0; i < tail; i++) pairs[position + 1 + i] = pairs[end + i];
    else if (tail > 0 && end < position + 1) for (int32_t i = tail - 1; i >= 0; i--) pairs[position + 1 + i] = pairs[end + i];
    pairs[position].departure = departure; pairs[position].arrival = arrival;
    profile->count = new_count;
}

// timetable: three 32-bit words per hop, sorted by departure, latest first
//   word 0: departure station (18 bits) | ride seconds, low 14 bits
//   word 1: arrival station (18 bits) | may board (1) | may alight (1) | trip number, low 12 bits
//   word 2: departure second of the service day (18 bits) | trip number, high 8 bits | ride seconds, high 6 bits
static const uint32_t *hops; static int32_t hop_count, trip_count, station_count;
static const float *station_xy; static const int32_t *footpath_offsets, *footpath_targets, *footpath_seconds;
static Profile *profiles; static int32_t *trip_arrival, *walk_to_target; static uint16_t *hourly_minutes;
static int32_t first_before_one_day, first_before_two_days;
static int32_t last_access_stations, last_profile_pairs;
// Reading ahead: while one hop is worked on, the memory that a later hop of the same reader will need is already asked for.
// WebAssembly has no "fetch this soon" instruction, so the engine simply reads one value from each place and adds it to a throwaway sum.
static int32_t read_ahead = 0; static uint32_t throwaway_sum = 0;
__attribute__((export_name("set_read_ahead"))) void set_read_ahead(int32_t hops_ahead) { read_ahead = hops_ahead < 0 ? 0 : hops_ahead; }
__attribute__((export_name("throwaway"))) uint32_t throwaway(void) { return throwaway_sum; }

__attribute__((export_name("setup"))) int32_t setup(const uint32_t *hop_words, int32_t hops_given, int32_t trips_given, int32_t stations_given,
                                                     const float *xy, const int32_t *offsets, const int32_t *targets, const int32_t *seconds) {
    hops = hop_words; hop_count = hops_given; trip_count = trips_given; station_count = stations_given;
    station_xy = xy; footpath_offsets = offsets; footpath_targets = targets; footpath_seconds = seconds;
    profiles = (Profile *)allocate(sizeof(Profile) * (size_t)station_count);
    trip_arrival = (int32_t *)allocate(sizeof(int32_t) * 3 * (size_t)trip_count);
    walk_to_target = (int32_t *)allocate(sizeof(int32_t) * (size_t)station_count);
    hourly_minutes = (uint16_t *)allocate(sizeof(uint16_t) * 24 * (size_t)station_count);
    if (!profiles || !trip_arrival || !walk_to_target || !hourly_minutes) return -1;
    for (int32_t s = 0; s < station_count; s++) { profiles[s].pairs = 0; profiles[s].count = 0; profiles[s].capacity = 0; }
    first_before_one_day = 0; while (first_before_one_day < hop_count && (int32_t)(hops[3 * (size_t)first_before_one_day + 2] & EIGHTEEN_BITS) >= DAY_SECONDS) first_before_one_day++;
    first_before_two_days = 0; while (first_before_two_days < hop_count && (int32_t)(hops[3 * (size_t)first_before_two_days + 2] & EIGHTEEN_BITS) >= 2 * DAY_SECONDS) first_before_two_days++;
    return 0;
}

__attribute__((export_name("scan"))) int32_t scan(int32_t target) {
    out_of_memory = 0;
    for (int32_t s = 0; s < station_count; s++) profiles[s].count = 0;
    for (int32_t t = 0; t < 3 * trip_count; t++) trip_arrival[t] = NEVER;
    int32_t access_stations = 0;
    for (int32_t s = 0; s < station_count; s++) {
        float dx = station_xy[2 * s] - station_xy[2 * target], dy = station_xy[2 * s + 1] - station_xy[2 * target + 1];
        float distance = __builtin_sqrtf(dx * dx + dy * dy);
        if (distance <= ACCESS_STRAIGHT_LINE_METRES) { walk_to_target[s] = (int32_t)__builtin_ceilf(distance * DETOUR_FACTOR / WALK_METRES_PER_SECOND); access_stations++; }
        else walk_to_target[s] = NEVER;
    }
    // three readers over the same table; each step takes the hop that leaves latest
    int32_t cursor_tomorrow = first_before_one_day;                    // tomorrow's trips, as far as they leave before the end of tomorrow
    int32_t cursor_today = first_before_two_days;                      // today's trips
    int32_t cursor_yesterday = 0, end_yesterday = first_before_one_day; // yesterday's trips that leave after midnight
#define TIME_AT(cursor) ((int32_t)(hops[3 * (size_t)(cursor) + 2] & EIGHTEEN_BITS))
    const uint32_t *hops_end = hops + 3 * (size_t)hop_count; const size_t ahead_words = 3 * (size_t)read_ahead, near_words = 3 * (size_t)(read_ahead / 2); uint32_t sum = 0;
    int32_t time_tomorrow = cursor_tomorrow < hop_count ? TIME_AT(cursor_tomorrow) + DAY_SECONDS : -1;
    int32_t time_today = cursor_today < hop_count ? TIME_AT(cursor_today) : -1;
    int32_t time_yesterday = cursor_yesterday < end_yesterday ? TIME_AT(cursor_yesterday) - DAY_SECONDS : -1;
    for (;;) {
        const uint32_t *hop; int32_t shift, slot;
        if (time_tomorrow >= time_today && time_tomorrow >= time_yesterday) {
            if (time_tomorrow < 0) break;
            hop = hops + 3 * (size_t)cursor_tomorrow++; shift = DAY_SECONDS; slot = 2 * trip_count;
            time_tomorrow = cursor_tomorrow < hop_count ? TIME_AT(cursor_tomorrow) + DAY_SECONDS : -1;
        } else if (time_today >= time_yesterday) {
            hop = hops + 3 * (size_t)cursor_today++; shift = 0; slot = trip_count;
            time_today = cursor_today < hop_count ? TIME_AT(cursor_today) : -1;
        } else {
            hop = hops + 3 * (size_t)cursor_yesterday++; shift = -DAY_SECONDS; slot = 0;
            time_yesterday = cursor_yesterday < end_yesterday ? TIME_AT(cursor_yesterday) - DAY_SECONDS : -1;
        }
        if (ahead_words) {
            const uint32_t *far = hop + ahead_words, *near = hop + near_words;
            if (far < hops_end) {                                   // far ahead: the profile headers of both stations and of the footpath neighbours, and the seat on the trip
                int32_t far_departure = (int32_t)(far[0] & EIGHTEEN_BITS), far_arrival = (int32_t)(far[1] & EIGHTEEN_BITS);
                int32_t far_trip = (int32_t)((far[1] >> 20) | (((far[2] >> 18) & 0xFF) << 12));
                sum += (uint32_t)profiles[far_arrival].count + (uint32_t)profiles[far_departure].count + (uint32_t)trip_arrival[slot + far_trip];
                for (int32_t f = footpath_offsets[far_departure]; f < footpath_offsets[far_departure + 1]; f++) sum += (uint32_t)profiles[footpath_targets[f]].count;
            }
            if (near < hops_end) {                                  // nearer: the newest entry of each of those profiles
                int32_t near_departure = (int32_t)(near[0] & EIGHTEEN_BITS);
                const Profile *arrival_profile = &profiles[near[1] & EIGHTEEN_BITS], *departure_profile = &profiles[near_departure];
                if (arrival_profile->count > 0) sum += (uint32_t)arrival_profile->pairs[arrival_profile->count - 1].arrival;
                if (departure_profile->count > 0) sum += (uint32_t)departure_profile->pairs[departure_profile->count - 1].arrival;
                for (int32_t f = footpath_offsets[near_departure]; f < footpath_offsets[near_departure + 1]; f++) {
                    const Profile *neighbour = &profiles[footpath_targets[f]];
                    if (neighbour->count > 0) sum += (uint32_t)neighbour->pairs[neighbour->count - 1].arrival;
                }
            }
        }
        uint32_t word0 = hop[0], word1 = hop[1], word2 = hop[2];
        int32_t departure_station = (int32_t)(word0 & EIGHTEEN_BITS), ride = (int32_t)((word0 >> 18) | ((word2 >> 26) << 14));
        int32_t arrival_station = (int32_t)(word1 & EIGHTEEN_BITS), can_board = (int32_t)((word1 >> 18) & 1), can_alight = (int32_t)((word1 >> 19) & 1);
        int32_t trip = (int32_t)((word1 >> 20) | (((word2 >> 18) & 0xFF) << 12));
        int32_t departure_seconds = (int32_t)(word2 & EIGHTEEN_BITS) + shift, arrival_seconds = departure_seconds + ride;
        int32_t *seat = &trip_arrival[slot + trip]; int32_t best = *seat;                                  // stay seated
        if (can_alight) {
            int32_t walk = walk_to_target[arrival_station];
            if (walk != NEVER && arrival_seconds + walk < best) best = arrival_seconds + walk;              // get off and walk to the place
            int32_t transfer = profile_evaluate(&profiles[arrival_station], arrival_seconds);                // get off and change
            if (transfer < best) best = transfer;
        }
        if (best == NEVER) continue;
        *seat = best;
        if (!can_board) continue;
        int32_t ready = departure_seconds - CHANGE_SLACK_SECONDS;
        profile_insert(&profiles[departure_station], ready, best);
        for (int32_t f = footpath_offsets[departure_station]; f < footpath_offsets[departure_station + 1]; f++)
            profile_insert(&profiles[footpath_targets[f]], ready - footpath_seconds[f], best);
    }
    throwaway_sum += sum;
    // hourly mean travel time per station for today's departures, sampled every 5 minutes
    int32_t total_pairs = 0;
    for (int32_t s = 0; s < station_count; s++) {
        const Profile *profile = &profiles[s]; total_pairs += profile->count;
        int32_t index = profile->count - 1, direct_walk = walk_to_target[s];
        for (int hour = 0; hour < 24; hour++) {
            int32_t sum = 0;
            for (int sample = 0; sample < 12; sample++) {
                int32_t time = hour * 3600 + sample * 300;
                while (index >= 0 && profile->pairs[index].departure < time - CHANGE_SLACK_SECONDS) index--;   // no slack before the first boarding
                int32_t travel = index >= 0 ? profile->pairs[index].arrival - time : NEVER;
                if (direct_walk != NEVER && direct_walk < travel) travel = direct_walk;
                if (travel > CEILING_SECONDS) travel = CEILING_SECONDS;
                sum += travel;
            }
            hourly_minutes[(size_t)s * 24 + hour] = (uint16_t)((sum / 12 + 30) / 60);
        }
    }
    last_access_stations = access_stations; last_profile_pairs = total_pairs;
    return out_of_memory ? -1 : access_stations;
}
__attribute__((export_name("hourly"))) const uint16_t *hourly(void) { return hourly_minutes; }
__attribute__((export_name("profile_pairs"))) int32_t profile_pairs(void) { return last_profile_pairs; }
__attribute__((export_name("memory_bytes"))) uint32_t memory_bytes(void) { return (uint32_t)(__builtin_wasm_memory_size(0) * 65536u); }
