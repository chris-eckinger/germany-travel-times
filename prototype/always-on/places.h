// One search for several places at once. Goes behind engine.c, whose tables, stations and change times it uses, and in front of packed.h.
//   seed_places    what is known at some stations beforehand, per place (like set_seeds, for the next search only)
//   scan_places    the search for COLUMNS places; it always extends their lists by the footpaths. A short last group: name its last place again.
//   take_place     makes one of them the place that evaluate_tiles, crossing_values, gather_profiles, profile_length and the like answer for
//   forget_places  belongs into reset_engine, and in front of begin_table when a table is loaded after a search
// Every ride and every station is visited once for all places; the arrivals of the places ("columns") lie side by side.
//   Row: "leave at", and per column the earliest arrival when leaving at that time or later. Going up a station's list the times fall
//   and no column ever rises; a row is kept when it is better than the row before it in at least one column. Reading one column and
//   keeping the rows where it falls gives the pairs the engine keeps for that place alone, except that here and there one of two
//   pairs with the same arrival is missing or added. No answer changes by that.
// The rows lie in the engine's memory, in front of the profiles of the place taken last. Rules and names follow scan_hops in engine.c.
#ifndef COLUMNS
#define COLUMNS 8                              /* 4, 8 or 16. research and figures: trials/search/README.md */
#endif
typedef int32_t Wide __attribute__((vector_size(4 * COLUMNS), aligned(4)));
typedef int32_t WideFast __attribute__((vector_size(4 * COLUMNS), aligned(16)));
#define WIDE_NEVER 0xFFFFFF                    /* the largest arrival that fits a packed number */
typedef struct { int32_t leave; Wide arrive; } Row;
typedef struct { WideFast newest, second, boarding; int32_t newest_leave, second_leave, boarding_leave; uint32_t block, count : 24, room : 8; } WideState;
#define WIDE_WALK_LIMIT 4096                   /* stations near the places of one search */
static WideState *wide_states; static WideFast *wide_seats[3], *wide_walks; static uint16_t *wide_walk_number;
static size_t wide_start, wide_end; static uint32_t wide_free[32]; static int32_t wide_station_room, wide_trip_room[3];
#define wide_min(a, b) __builtin_elementwise_min((WideFast)(a), (WideFast)(b))
#define wide_max(a, b) __builtin_elementwise_max((WideFast)(a), (WideFast)(b))
#define wide_all(value) ((WideFast){ 0 } + (value))
static inline __attribute__((always_inline)) int wide_any(WideFast mask) {
#if COLUMNS == 16
    typedef int32_t Half __attribute__((vector_size(16))); const Half half = __builtin_shufflevector(mask, mask, 0, 1, 2, 3) | __builtin_shufflevector(mask, mask, 4, 5, 6, 7) | __builtin_shufflevector(mask, mask, 8, 9, 10, 11) | __builtin_shufflevector(mask, mask, 12, 13, 14, 15);
#elif COLUMNS == 8
    typedef int32_t Half __attribute__((vector_size(16))); const Half half = __builtin_shufflevector(mask, mask, 0, 1, 2, 3) | __builtin_shufflevector(mask, mask, 4, 5, 6, 7);
#else
    const WideFast half = mask;
#endif
#ifdef __wasm_simd128__
    return __builtin_wasm_any_true_v128(half);
#else
    typedef long long Two __attribute__((vector_size(16))); const Two two = (Two)half; return (two[0] | two[1]) != 0;
#endif
}
static inline Row *rows_of(const WideState *state) { return (Row *)(block_base + (size_t)state->block * 16); }
static uint32_t wide_take(int32_t room) {
    if (wide_free[room]) { const uint32_t block = wide_free[room]; wide_free[room] = *(uint32_t *)(block_base + (size_t)block * 16); return block; }
    const size_t at = (size_t)take_memory(sizeof(Row) << room); if (!at) { out_of_memory = 1; return 0; }
    return (uint32_t)((at - block_base) >> 4);
}
static inline WideFast wide_arrival(WideFast packed) { return packed >> CHANGE_UNIT_BITS; }
static inline WideFast wide_pack(WideFast arrival, int32_t units) { return (arrival << CHANGE_UNIT_BITS) + (CHANGE_UNIT_LIMIT - units) | ((arrival == WIDE_NEVER) & 127); }

static __attribute__((noinline)) void wide_insert_anywhere(WideState *state, int32_t leave, WideFast arrive) {
    int32_t count = (int32_t)state->count, position = count; Row *rows = rows_of(state);
    while (position > 0 && rows[position - 1].leave < leave) position--;
    if (position > 0) { const WideFast before = rows[position - 1].arrive; if (!wide_any(arrive < before)) return; arrive = wide_min(arrive, before); }
    if (position > 0 && rows[position - 1].leave == leave) { position--; rows[position].arrive = arrive; }
    else {
        const int32_t room = state->room ? 1 << state->room : 0;
        if (count + 1 > room) {
            const int32_t bigger = state->room ? state->room + 1 : 2; const uint32_t block = wide_take(bigger); if (!block) return;
            Row *moved = (Row *)(block_base + (size_t)block * 16); if (count) __builtin_memcpy(moved, rows, sizeof(Row) * (size_t)count);
            if (state->room) { *(uint32_t *)rows = wide_free[state->room]; wide_free[state->room] = state->block; }
            rows = moved; state->block = block; state->room = (uint32_t)bigger;
        }
        for (int32_t at = count; at > position; at--) rows[at] = rows[at - 1];
        rows[position].leave = leave; rows[position].arrive = arrive; count++;
    }
    // the rows that leave earlier take over what is better now; those that no longer are better than the row before them go
    int32_t kept = position + 1;
    for (int32_t at = position + 1; at < count; at++) {
        const WideFast before = rows[kept - 1].arrive, own = rows[at].arrive;
        if (!wide_any(own < before)) continue;
        rows[kept].leave = rows[at].leave; rows[kept].arrive = wide_min(own, before); kept++;
    }
    state->count = (uint32_t)kept; state->newest = rows[kept - 1].arrive; state->newest_leave = rows[kept - 1].leave;
    if (kept > 1) { state->second = rows[kept - 2].arrive; state->second_leave = rows[kept - 2].leave; } else { state->second = wide_all(0x7fffffff); state->second_leave = EXHAUSTED; }
}
static inline __attribute__((always_inline)) void wide_insert(WideState *state, int32_t leave, WideFast arrive) {
    if (state->newest_leave >= leave) { if (!wide_any(arrive < state->newest)) return; }
    const uint32_t count = state->count;
    if (leave < state->newest_leave && count >> state->room == 0) {
        arrive = wide_min(arrive, state->newest);
        Row *row = rows_of(state) + count; row->leave = leave; row->arrive = arrive;
        state->second = state->newest; state->second_leave = state->newest_leave; state->newest = arrive; state->newest_leave = leave; state->count = count + 1; return;
    }
    wide_insert_anywhere(state, leave, arrive);
}
static inline __attribute__((always_inline)) WideFast wide_evaluate(const WideState *state, int32_t time) {
    if (state->newest_leave >= time) return wide_arrival(state->newest);
    if (state->second_leave >= time) return wide_arrival(state->second);
    const Row *rows = rows_of(state); int32_t index = (int32_t)state->count - 3; while (index >= 0 && rows[index].leave < time) index--;
    return index >= 0 ? wide_arrival(rows[index].arrive) : wide_all(WIDE_NEVER);
}
static __attribute__((noinline)) void wide_spread_on_foot(WideState *state, int32_t board_time, int32_t part, int32_t extra, int32_t extra_getting_off, int32_t walk_seconds, WideFast arrival) {   // as spread_on_foot
    int32_t between = walk_seconds - extra_getting_off; if (between < extra) between = extra;
    if (part + between - walk_seconds < CHANGE_UNIT_LEAST * CHANGE_UNIT_SECONDS) between = CHANGE_UNIT_LEAST * CHANGE_UNIT_SECONDS + walk_seconds - part;
    const int32_t taken = part + between - walk_seconds - CHANGE_UNIT_LEAST * CHANGE_UNIT_SECONDS;
    wide_insert(state, board_time - part - between, wide_pack(arrival, taken / CHANGE_UNIT_SECONDS + CHANGE_UNIT_LEAST));
}
static __attribute__((noinline)) void wide_board(int32_t station, int32_t board_time, int32_t mode, WideFast arrival) {
    WideState *state = &wide_states[station]; const int32_t *parts = change_parts[station_states[station].change_class], part = parts[mode], extra = mode == MODE_TRAIN ? parts[3] : 0, is_large = parts[3] != 0;
    const int32_t ready = board_time - part - extra; const WideFast arrive = wide_pack(arrival, (part + extra) / CHANGE_UNIT_SECONDS);
    WideState *twin = is_large ? &wide_states[station_twin[station]] : state, *keeper = is_large && !extra ? twin : state;
    if (keeper->boarding_leave >= ready && !wide_any(arrive < keeper->boarding)) return;
    keeper->boarding = keeper->boarding_leave >= ready ? wide_min(arrive, keeper->boarding) : arrive; keeper->boarding_leave = ready;
    wide_insert(state, ready, arrive); if (is_large) wide_insert(twin, ready, arrive);
    for (int32_t footpath = footpath_offsets[station]; footpath < footpath_offsets[station + 1]; footpath++) {
        const int32_t neighbour = footpath_targets[footpath], walk = footpath_seconds[footpath], neighbour_extra = change_parts[station_states[neighbour].change_class][3];
        if (neighbour_extra) { wide_spread_on_foot(&wide_states[neighbour], board_time, part, extra, neighbour_extra, walk, arrival); wide_spread_on_foot(&wide_states[station_twin[neighbour]], board_time, part, extra, 0, walk, arrival); }
        else if (is_large) wide_spread_on_foot(&wide_states[neighbour], board_time, part, extra, 0, walk, arrival);
        else wide_insert(&wide_states[neighbour], ready - walk, arrive);
    }
}
static inline __attribute__((always_inline)) void wide_scan_hops(const int32_t reversed) {                                                 // as scan_hops
    const int32_t step = reversed ? -1 : 1, sign = reversed ? -1 : 1, least_part = least_change_part; int32_t cursor[3], stop_position[3], key[3];
    for (int32_t day = 0; day < 3; day++) { const DayCopy *copy = &day_copies[day]; cursor[day] = reversed ? copy->end - 1 : copy->first; stop_position[day] = reversed ? copy->first - 1 : copy->end; key[day] = cursor[day] != stop_position[day] ? sign * (hop_departure_second(copy->hops, cursor[day]) + copy->shift) : EXHAUSTED; }
    for (;;) {
        int32_t day, threshold;
        if (key[TOMORROW] >= key[TODAY]) { day = TOMORROW; threshold = key[TODAY]; } else { day = TODAY; threshold = key[TOMORROW] + 1; }
        if (key[YESTERDAY] > key[day]) { threshold = key[day] + 1; day = YESTERDAY; } else if (key[YESTERDAY] > threshold) threshold = key[YESTERDAY];
        if (key[day] == EXHAUSTED) break;
        const DayCopy *copy = &day_copies[day]; const uint32_t *hops = copy->hops; WideFast *seats = wide_seats[day]; const uint8_t *trip_modes = copy->table->trip_modes; const int32_t shift = copy->shift, stop_at = stop_position[day]; int32_t position = cursor[day];
        for (;;) {
            const uint32_t *hop = hops + 3 * (size_t)position; const uint32_t word0 = hop[0], word1 = hop[1], word2 = hop[2]; const int32_t departure = (int32_t)(word2 & EIGHTEEN_BITS) + shift;
            if (sign * departure < threshold) break;
            int32_t ride = (int32_t)((word0 >> 20) | ((word2 >> 31) << 12)); if (ride == LONG_RIDE_MARK) ride = long_ride_of(copy->table, position);
            const int32_t trip = (int32_t)((word1 >> 22) | (((word2 >> 18) & 0x1FFF) << 10)), arrival_seconds = departure + ride;
            const int32_t board_station = (int32_t)((reversed ? word1 : word0) & TWENTY_BITS), alight_station = (int32_t)((reversed ? word0 : word1) & TWENTY_BITS);
            const int32_t board_time = reversed ? -arrival_seconds : departure, alight_time = reversed ? -departure : arrival_seconds, may_board = (int32_t)(word1 >> (reversed ? 21 : 20) & 1), may_alight = (int32_t)(word1 >> (reversed ? 20 : 21) & 1);
            WideFast best = seats[trip];
            if (may_alight) {
                if (walk_marks[alight_station >> 5] >> (alight_station & 31) & 1) {
                    const WideFast walk = wide_walks[wide_walk_number[alight_station]]; WideFast walked = walk + alight_time; if (reversed) walked = wide_max(walked, wide_all(-DAY_SECONDS));
                    const WideFast is_near = walk != WIDE_NEVER; best = wide_min(best, (walked & is_near) | (wide_all(WIDE_NEVER) & ~is_near));
                }
                const WideState *state = &wide_states[alight_station];
                if (wide_any(wide_arrival(state->newest) < best) && wide_any(wide_evaluate(state, alight_time + least_part) < best)) {
                    const int32_t mode = trip_modes[trip], *parts = change_parts[station_states[alight_station].change_class]; int32_t ready = alight_time + parts[mode];
                    if (parts[3]) { if (mode == MODE_TRAIN) ready += parts[3]; else state = &wide_states[station_twin[alight_station]]; }
                    best = wide_min(best, wide_evaluate(state, ready));
                }
            }
            if (wide_any(best < WIDE_NEVER)) {
                seats[trip] = best;
                if (may_board) { const WideState *state = &wide_states[board_station]; if (!(state->boarding_leave >= board_time - least_part && !wide_any((best << CHANGE_UNIT_BITS) + 127 < state->boarding))) wide_board(board_station, board_time, trip_modes[trip], best); }
            }
            position += step; if (position == stop_at) break;
        }
        cursor[day] = position; key[day] = position != stop_at ? sign * (hop_departure_second(hops, position) + shift) : EXHAUSTED;
    }
}
static __attribute__((noinline)) void wide_scan_to(void) { wide_scan_hops(0); }
static __attribute__((noinline)) void wide_scan_from(void) { wide_scan_hops(1); }
static const int32_t *wide_seed_offsets, *wide_seed_stations, *wide_seed_leave, *wide_seed_arrival;
// At this station, whoever is there by "leave" (time of the scan) reaches the end at "arrival". Entries offsets[p] .. offsets[p+1] belong
// to place p. The arrays are the caller's and must stay until the search is over.
EXPORT(seed_places) void seed_places(const int32_t *offsets, const int32_t *stations, const int32_t *leave, const int32_t *arrival) { wide_seed_offsets = offsets; wide_seed_stations = stations; wide_seed_leave = leave; wide_seed_arrival = arrival; }
EXPORT(forget_places) void forget_places(void) { wide_states = 0; wide_seed_offsets = 0; }
EXPORT(places_at_once) int32_t places_at_once(void) { return COLUMNS; }

// Place p has the stations offsets[p] .. offsets[p+1] with their walking seconds (none is allowed).
// Returns 0, -1 (no memory left), -2 (setup incomplete or a number out of range) or -3 (too many stations near the places: search them one by one).
EXPORT(scan_places) int32_t scan_places(int32_t direction, const int32_t *offsets, const int32_t *stations, const int32_t *seconds) {
    if (!days_chosen || station_count == 0 || (direction != DIRECTION_TO_PLACE && direction != DIRECTION_FROM_PLACE)) return -2;
    const int32_t states = station_count + twin_count; int32_t fits = wide_states != 0 && states <= wide_station_room;
    for (int32_t day = 0; day < 3; day++) fits = fits && day_copies[day].trip_count <= wide_trip_room[day];
    if (!profile_memory_start) profile_memory_start = heap_top;
    if (!fits) {
        wide_states = 0; discard_profiles();
        WideState *room = allocate_for_engine(sizeof(WideState) * (size_t)states); wide_walks = allocate_for_engine(sizeof(WideFast) * WIDE_WALK_LIMIT); wide_walk_number = allocate_for_engine(sizeof(uint16_t) * (size_t)states);
        for (int32_t day = 0; day < 3; day++) { wide_trip_room[day] = day_copies[day].trip_count; wide_seats[day] = allocate_for_engine(sizeof(WideFast) * (size_t)wide_trip_room[day]); }
        if (!room || !wide_walks || !wide_walk_number || !wide_seats[0] || !wide_seats[1] || !wide_seats[2]) return -1;
        wide_states = room; wide_station_room = states; wide_start = heap_top;
    } else if (profile_memory_start != wide_end) wide_start = profile_memory_start;      // the caller has taken memory since: stay behind it
    profile_memory_start = wide_start; discard_profiles(); out_of_memory = 0; for (int32_t at = 0; at < 32; at++) wide_free[at] = 0;
    for (int32_t at = 0; at < states; at++) { WideState *state = &wide_states[at]; state->newest = state->second = state->boarding = wide_all(0x7fffffff); state->newest_leave = state->second_leave = state->boarding_leave = EXHAUSTED; state->count = 0; state->room = 0; state->block = 0; }
    for (int32_t day = 0; day < 3; day++) for (int32_t trip = 0; trip < day_copies[day].trip_count; trip++) wide_seats[day][trip] = wide_all(WIDE_NEVER);
    for (int32_t word = 0; word < (station_count + 31) / 32; word++) walk_marks[word] = 0;
    int32_t numbers = 0;
#define WALK(station, value) do { const int32_t s_ = (station), v_ = (value); \
        if (!(walk_marks[s_ >> 5] >> (s_ & 31) & 1)) { if (numbers == WIDE_WALK_LIMIT) { profile_memory_start = wide_end = heap_top; wide_seed_offsets = 0; return -3; } walk_marks[s_ >> 5] |= 1u << (s_ & 31); wide_walk_number[s_] = (uint16_t)numbers; wide_walks[numbers++] = wide_all(WIDE_NEVER); } \
        WideFast *w_ = &wide_walks[wide_walk_number[s_]]; if (v_ < (*w_)[column]) (*w_)[column] = v_; } while (0)
    for (int32_t column = 0; column < COLUMNS; column++) for (int32_t at = offsets[column]; at < offsets[column + 1]; at++) {
        const int32_t station = stations[at], walk = seconds[at]; if (station < 0 || station >= station_count || walk < 0) { profile_memory_start = wide_end = heap_top; wide_seed_offsets = 0; return -2; }
        WALK(station, walk);
        for (int32_t footpath = footpath_offsets[station]; footpath < footpath_offsets[station + 1]; footpath++) WALK(footpath_targets[footpath], walk + footpath_seconds[footpath]);
    }
#undef WALK
    if (wide_seed_offsets) for (int32_t column = 0; column < COLUMNS; column++) for (int32_t seed = wide_seed_offsets[column]; seed < wide_seed_offsets[column + 1]; seed++) {
        WideFast arrive = wide_all(wide_pack(wide_all(WIDE_NEVER), 0)[0]); arrive[column] = pack_arrival(wide_seed_arrival[seed], 0);
        wide_insert(&wide_states[wide_seed_stations[seed]], wide_seed_leave[seed], arrive);
    }
    wide_seed_offsets = 0;
    if (direction == DIRECTION_TO_PLACE) wide_scan_to(); else wide_scan_from();
    profile_memory_start = release_floor = wide_end = heap_top;       // the rows stay; the profiles of one place at a time lie behind them
    return out_of_memory ? -1 : 0;
}
// Puts one column into the engine's own profiles, as if scan had been called for that place. Returns 0, -1 or -2.
EXPORT(take_place) int32_t take_place(int32_t column, int32_t direction) {
    if (!wide_states || column < 0 || column >= COLUMNS) return -2;
    scan_direction = direction; hourly_minutes_ready = 0; discard_profiles();
    for (int32_t at = 0; at < station_count; at++) {
        walk_to_place[at] = walk_marks[at >> 5] >> (at & 31) & 1 && wide_walks[wide_walk_number[at]][column] != WIDE_NEVER ? wide_walks[wide_walk_number[at]][column] : NEVER;
        const WideState *wide = &wide_states[at]; if (!wide->count) continue;
        const Row *rows = rows_of(wide); int32_t count = 0, last = WIDE_NEVER << CHANGE_UNIT_BITS;
        Pair *pairs = take_memory(sizeof(Pair) * (size_t)(wide->count + 1)); if (!pairs) return -1;
        for (uint32_t row = 0; row < wide->count; row++) { const int32_t arrive = rows[row].arrive[column]; pairs[count].leave = rows[row].leave; pairs[count].arrive = arrive; const int32_t is_new = arrive < last; last = is_new ? arrive : last; count += is_new; }
        StationState *state = &station_states[at]; state->count = (uint32_t)count; state->block = (uint32_t)(((size_t)pairs - block_base) >> 4);
        heap_top = (size_t)pairs + ((sizeof(Pair) * (size_t)count + 15) & ~(size_t)15);           // what was not needed goes back
    }
    return 0;
}
