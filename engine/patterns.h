// Timetables as running patterns: opens pattern files (pattern_file.h) and scans them without writing out the single rides.
// Part of engine.c, which includes this file. Any number of pattern files (countries, regions, joined trips) lie side by
// side; each holds all four kinds of day and both ticket settings, so that changing these needs no loading.
//
// In memory a ride of a pattern takes 4 bytes: the step to the next station's number, and the number of its "code" (ride seconds,
// dwell and rules; a few thousand combinations cover nearly everything). A trip takes 4 bytes.
//
// Why no sorted list of rides is needed: whoever changes needs the getting-off part and the boarding part of a change, each
// at least least_change_part. So two rides that leave less than twice that apart cannot follow one another by a change, and
// within a window of that length the trips may be read in any order, as long as each trip's own rides stay in order.
// A few stations with a very short change must not make the windows short for all: only the patterns that touch such a station (or
// a neighbour of one) are read in short windows. Two patterns without one never meet at a station with a shorter change, and a ride
// of one kind depends on one of the other only through a station that both touch or walk between; then both would be of the first kind.
// Half an hour of such windows is prepared at once: every trip under way is visited once and its rides are put into the lists of
// their windows; then the windows are worked through one after the other, with the same rules as in scan_hops.

#include "pattern_file.h"

typedef struct { int16_t step; uint16_t code; } PatternRide;
typedef struct { int32_t ride; uint32_t rules; } RideCode;                         // rules as in pattern_file.h
typedef struct { int32_t step; RideCode code; } WideRide;                          // a ride that does not fit into 4 bytes
typedef struct { uint32_t first_ride, first_station, last_station, span, first_trip; } PatternHead;     // ride and trip: address / 4; stations: | kind of vehicle << 20 | COVERED | QUICK; span: from the first departure to the last
typedef struct { PatternHead *heads; uint32_t *trips; int32_t pattern_count, trip_count, in_use; } PatternBlock;
#define PATTERN_BLOCK_LIMIT 1024
#define COVERED (1u << 22)                 /* the ticket covers at least one ride of the pattern */
#define QUICK (1u << 23)                   /* the pattern touches a station of quick_stations */
#define WIDE_CODES 0xFF00u                 /* codes from here on: the low 8 bits and the step are the number of a wide ride */
#define WIDE_PAGE_BITS 12
#define TICKET_KINDS_SHIFT (START_BITS + PATTERN_KINDS)      /* a trip in memory: start, kinds of day it runs on, the same for "only with the ticket" */
static PatternBlock pattern_blocks[PATTERN_BLOCK_LIMIT];                          // pattern_block_count: engine.c
static RideCode *ride_codes; static uint32_t *code_places; static int32_t ride_code_count = 0;
#define CODE_PLACE_BITS 17
static uint32_t *quick_stations; static int32_t usual_change_part;                 // see find_quick_stations
static WideRide *wide_pages[1 << (24 - WIDE_PAGE_BITS)]; static int32_t wide_page_count = 0;
#ifdef __wasm__
#define IN_MEMORY(address) ((size_t)(address) << 2)
#define ADDRESS_OF(pointer) ((uint32_t)((size_t)(pointer) >> 2))
#else
#define IN_MEMORY(address) (arena_start + ((size_t)(address) << 2))
#define ADDRESS_OF(pointer) ((uint32_t)(((size_t)(pointer) - arena_start) >> 2))
#endif

static __attribute__((noinline)) int32_t read_patterns(PatternStreams *streams, Patterns *all, uint32_t *memory) { return code_patterns(streams, all, memory, 1); }

// The number of a code; a new one gets the next number. WIDE_CODES when all numbers are taken.
static uint32_t number_of_code(int32_t ride, uint32_t rules) {
    uint32_t place = (((uint32_t)ride * 0x9E3779B1u) ^ (rules * 0x85EBCA77u)) * 0xC2B2AE3Du >> (32 - CODE_PLACE_BITS);
    for (; code_places[place]; place = (place + 1) & ((1u << CODE_PLACE_BITS) - 1)) {
        const RideCode *code = &ride_codes[code_places[place] - 1];
        if (code->ride == ride && code->rules == rules) return code_places[place] - 1;
    }
    if (ride_code_count == (int32_t)WIDE_CODES) return WIDE_CODES;
    ride_codes[ride_code_count].ride = ride; ride_codes[ride_code_count].rules = rules;
    code_places[place] = (uint32_t)++ride_code_count;
    return (uint32_t)ride_code_count - 1;
}

static inline __attribute__((always_inline)) void read_ride(const PatternRide *ride, int32_t *step, const RideCode **code) {
    if (__builtin_expect(ride->code >= WIDE_CODES, 0)) {
        const uint32_t number = (uint32_t)(ride->code & 0xFF) << 16 | (uint16_t)ride->step; const WideRide *wide = &wide_pages[number >> WIDE_PAGE_BITS][number & ((1u << WIDE_PAGE_BITS) - 1)];
        *step = wide->step; *code = &wide->code;
    } else { *step = ride->step; *code = &ride_codes[ride->code]; }
}

// The usual change part: the smallest part of the row that most stations have, rounded down to a multiple of the smallest of all.
// quick_stations: one bit per station, set where the station or a neighbour on foot has a smaller one.
static int32_t find_quick_stations(void) {
    int32_t stations_of_row[CHANGE_CLASS_LIMIT] = {0}, smallest[CHANGE_CLASS_LIMIT], most = 0;
    for (int32_t station = 0; station < station_count; station++) stations_of_row[station_states[station].change_class]++;
    for (int32_t row = 0; row < CHANGE_CLASS_LIMIT; row++) {
        smallest[row] = change_parts[row][0]; for (int32_t mode = 1; mode < 3; mode++) if (change_parts[row][mode] < smallest[row]) smallest[row] = change_parts[row][mode];
        if (stations_of_row[row] > stations_of_row[most]) most = row;
    }
    usual_change_part = smallest[most] / least_change_part * least_change_part;
    const size_t words = ((size_t)station_count + 31) / 32;
    quick_stations = (uint32_t *)allocate_for_engine(4 * words); if (!quick_stations) return -1;
    for (size_t word = 0; word < words; word++) quick_stations[word] = 0;
    for (int32_t station = 0; station < station_count; station++) if (smallest[station_states[station].change_class] < usual_change_part) {
        quick_stations[station >> 5] |= 1u << (station & 31);
        for (int32_t path = footpath_offsets[station]; path < footpath_offsets[station + 1]; path++) quick_stations[footpath_targets[path] >> 5] |= 1u << (footpath_targets[path] & 31);
    }
    return 0;
}

// Opens a pattern file. streams, lengths: where its 17 unpacked streams lie in the engine's memory, in the order of pattern_file.h,
// and how many bytes each has. Station s of the file gets the number station_numbers[s], or first_station + s without such a list.
// Call after set_stations and set_change_times. The streams are not needed afterwards. The results of the last scan are gone after this.
// Returns the number of the block, or a negative result: -1 no memory left, -2 wrong call, -3 the streams do not fit together,
// -4 a station or a time is out of range.
EXPORT(open_patterns) int32_t open_patterns(int32_t file_stations, int32_t file_rides, int32_t file_trips, uint8_t *const *streams, const uint32_t *lengths, const int32_t *station_numbers, int32_t first_station) {
    if (station_count == 0 || pattern_block_count >= PATTERN_BLOCK_LIMIT || file_stations < 0 || file_rides < 0 || file_trips < 0) return -2;
    const size_t stations = (size_t)file_stations, patterns = lengths[PATTERN_MODE], rides = (size_t)file_rides, trips = (size_t)file_trips;
    if (stations > STATION_LIMIT || patterns > rides || patterns > trips || rides >= 1u << 28 || trips >= 1u << 28) return -3;
    PatternStreams packed = { .failed = 0 };
    for (int32_t number = 0; number < PATTERN_STREAMS; number++) { packed.streams[number].at = streams[number]; packed.streams[number].end = streams[number] + lengths[number]; }
    discard_profiles();
    if (!ride_codes) {
        ride_codes = (RideCode *)allocate_for_engine(sizeof(RideCode) * WIDE_CODES); code_places = (uint32_t *)allocate_for_engine(sizeof(uint32_t) << CODE_PLACE_BITS);
        if (!ride_codes || !code_places) { ride_codes = 0; return -1; }
        for (uint32_t place = 0; place < 1u << CODE_PLACE_BITS; place++) code_places[place] = 0;
    }
    if (!quick_stations && find_quick_stations()) return -1;
    PatternBlock *block = &pattern_blocks[pattern_block_count];
    PatternRide *ride_list = (PatternRide *)allocate_for_engine(sizeof(PatternRide) * rides);
    block->heads = (PatternHead *)allocate_for_engine(sizeof(PatternHead) * (patterns + 1)); block->trips = (uint32_t *)allocate_for_engine(4 * trips);
    if (!ride_list || !block->heads || !block->trips) return -1;

    // Room that is given back at the end: first what the reader remembers (later the wide rides), then the unpacked file.
    const size_t before = heap_top, memory_bytes_here = pattern_memory_bytes((uint32_t)stations);
    uint32_t *memory = take_memory(memory_bytes_here); Patterns all = {.station_count = (uint32_t)stations, .pattern_count = (uint32_t)patterns, .ride_count = (uint32_t)rides, .trip_count = (uint32_t)trips};
    all.pattern_first_ride = take_memory(4 * (patterns + 1)); all.pattern_first_trip = take_memory(4 * (patterns + 1)); all.pattern_mode = take_memory(patterns + 1);
    all.ride_from = take_memory(4 * rides); all.ride_to = take_memory(4 * rides); all.ride_seconds = take_memory(4 * rides); all.ride_rules = take_memory(4 * rides); all.trips = block->trips;
    if (!memory || !all.pattern_first_ride || !all.pattern_first_trip || !all.pattern_mode || !all.ride_from || !all.ride_to || !all.ride_seconds || !all.ride_rules) { heap_top = before; return -1; }
    if (read_patterns(&packed, &all, memory)) { heap_top = before; return -3; }

    WideRide *wide = (WideRide *)memory; const size_t wide_room = memory_bytes_here / sizeof(WideRide), wide_before = (size_t)wide_page_count << WIDE_PAGE_BITS; size_t wide_count = 0;
    for (size_t pattern = 0; pattern < patterns; pattern++) {
        PatternHead *head = &block->heads[pattern]; const uint32_t mode = (uint32_t)all.pattern_mode[pattern], first = all.pattern_first_ride[pattern], end = all.pattern_first_ride[pattern + 1];
        uint32_t marks = 0; long long clock = 0, last_departure = 0; int32_t from = 0;
        if (mode > MODE_TRAIN) { heap_top = before; return -4; }
        for (uint32_t ride = first; ride < end; ride++) {
            const uint32_t from_file = all.ride_from[ride] & ~LAST_RIDE, to_file = all.ride_to[ride], rules = all.ride_rules[ride];
            const int32_t to = station_numbers ? station_numbers[to_file] : first_station + (int32_t)to_file, seconds = (int32_t)all.ride_seconds[ride];
            if (ride == first) { from = station_numbers ? station_numbers[from_file] : first_station + (int32_t)from_file; head->first_station = (uint32_t)from | mode << 20; }
            clock += rules & DWELL_SECONDS; last_departure = clock; clock += all.ride_seconds[ride];
            if (from < 0 || from >= station_count || to < 0 || to >= station_count || clock > NEVER / 2) { heap_top = before; return -4; }
            if (rules & TICKET && rules & (BOARD | ALIGHT)) marks |= COVERED;
            if ((quick_stations[from >> 5] >> (from & 31) | quick_stations[to >> 5] >> (to & 31)) & 1) marks |= QUICK;
            const int32_t step = to - from; const uint32_t code = number_of_code(seconds, rules);
            if (step == (int16_t)step && code < WIDE_CODES) { ride_list[ride].step = (int16_t)step; ride_list[ride].code = (uint16_t)code; }
            else {
                if (wide_count == wide_room || wide_before + wide_count >= 1u << 24) { heap_top = before; return -1; }
                wide[wide_count].step = step; wide[wide_count].code.ride = seconds; wide[wide_count].code.rules = rules;
                const uint32_t number = (uint32_t)(wide_before + wide_count++);
                ride_list[ride].step = (int16_t)(number & 0xFFFF); ride_list[ride].code = (uint16_t)(WIDE_CODES | number >> 16);
            }
            from = to;
        }
        head->first_station |= marks; head->last_station = (uint32_t)from | mode << 20 | marks; head->span = (uint32_t)last_departure;
        head->first_ride = ADDRESS_OF(ride_list + first); head->first_trip = ADDRESS_OF(block->trips + all.pattern_first_trip[pattern]);
    }
    block->heads[patterns].first_ride = ADDRESS_OF(ride_list + rides); block->heads[patterns].first_trip = ADDRESS_OF(block->trips + trips);
    for (size_t trip = 0; trip < trips; trip++) block->trips[trip] |= (block->trips[trip] >> START_BITS) << TICKET_KINDS_SHIFT;
    heap_top = before;                                             // the wide rides stay where they are: the next block starts at the same address
    if (wide_count) {
        if (!allocate_for_engine(sizeof(WideRide) * wide_count)) return -1;
        for (size_t first = 0; first < wide_count; first += (size_t)1 << WIDE_PAGE_BITS) wide_pages[wide_page_count++] = wide + first;
    }
    block->pattern_count = (int32_t)patterns; block->trip_count = (int32_t)trips; block->in_use = 1;
    return pattern_block_count++;
}

// Takes a trip out of the timetable on the given kinds of day (one bit each), for trips that joined trips across a border
// replace. Trips are numbered as in the file.
EXPORT(close_trips) int32_t close_trips(int32_t block_number, int32_t count, const int32_t *trips, const uint8_t *kinds) {
    if (block_number < 0 || block_number >= pattern_block_count) return -2;
    PatternBlock *block = &pattern_blocks[block_number];
    for (int32_t index = 0; index < count; index++) if (trips[index] < 0 || trips[index] >= block->trip_count) return -4;
    for (int32_t index = 0; index < count; index++) {
        const uint32_t kinds_here = kinds[index] & ((1u << PATTERN_KINDS) - 1);
        block->trips[trips[index]] &= ~(kinds_here << TICKET_KINDS_SHIFT | kinds_here << START_BITS);
    }
    return 0;
}
// Says that the ticket does not cover some rides of some trips after all (a trip of one country that runs on into another, once
// both are in use). One entry per ride: the trip (numbered as in the file), the kinds of day, the ride within the trip. Entries of
// one trip stand together and have the same kinds of day. Such a trip gives way, in the calculations "only with the ticket", to a
// copy with these rides uncovered. Trips that are closed by then stay closed, so call close_trips first.
// Returns the number of the new block, or a negative result.
EXPORT(uncover_rides) int32_t uncover_rides(int32_t block_number, int32_t count, const int32_t *trips, const uint8_t *kinds, const int32_t *rides) {
    if (block_number < 0 || block_number >= pattern_block_count || pattern_block_count >= PATTERN_BLOCK_LIMIT || count < 0) return -2;
    discard_profiles();
    PatternBlock *source = &pattern_blocks[block_number], *block = &pattern_blocks[pattern_block_count];
#define PATTERN_OF(trip, low) do { const uint32_t address = ADDRESS_OF(source->trips + (trip)); int32_t high = source->pattern_count - 1; low = 0; \
    while (low < high) { const int32_t middle = low + (high - low + 1) / 2; if (source->heads[middle].first_trip <= address) low = middle; else high = middle - 1; } } while (0)
    size_t copies = 0, ride_total = 0; int32_t pattern;
    for (int32_t index = 0; index < count; index++) {
        if (trips[index] < 0 || trips[index] >= source->trip_count) return -4;
        PATTERN_OF(trips[index], pattern);
        const uint32_t length = source->heads[pattern + 1].first_ride - source->heads[pattern].first_ride;
        if (rides[index] < 0 || (uint32_t)rides[index] >= length) return -4;
        if (index == 0 || trips[index] != trips[index - 1]) { copies++; ride_total += length; }
    }
    // The copied rides get codes of their own; a ride that finds none left, or was wide before, becomes a wide one.
    PatternRide *list = (PatternRide *)allocate_for_engine(sizeof(PatternRide) * ride_total);
    block->heads = (PatternHead *)allocate_for_engine(sizeof(PatternHead) * (copies + 1)); block->trips = (uint32_t *)allocate_for_engine(4 * copies);
    if (!list || !block->heads || !block->trips) return -1;
    WideRide *wide = 0; size_t copy = 0, at = 0;
    for (int32_t index = 0; index < count; copy++) {
        const int32_t trip = trips[index]; PATTERN_OF(trip, pattern);
        const PatternHead *from = &source->heads[pattern]; const uint32_t length = from[1].first_ride - from->first_ride; uint32_t covered = 0;
        const uint32_t kinds_here = (uint32_t)(kinds[index] & ((1u << PATTERN_KINDS) - 1)) << TICKET_KINDS_SHIFT, word = source->trips[trip];
        PatternHead *head = &block->heads[copy]; *head = *from; head->first_ride = ADDRESS_OF(list + at); head->first_trip = ADDRESS_OF(block->trips + copy);
        block->trips[copy] = (word & (START_LIMIT - 1)) | (word & kinds_here); source->trips[trip] = word & ~kinds_here;
        for (uint32_t ride = 0; ride < length; ride++, at++) {
            list[at] = ((const PatternRide *)IN_MEMORY(from->first_ride))[ride];
            int32_t step; const RideCode *code; read_ride(&list[at], &step, &code);
            int32_t is_uncovered = 0; for (int32_t entry = index; entry < count && trips[entry] == trip; entry++) is_uncovered |= rides[entry] == (int32_t)ride;
            if (is_uncovered && code->rules & TICKET) {
                const RideCode changed = { code->ride, code->rules & ~TICKET }; const uint32_t number = step == (int16_t)step ? number_of_code(changed.ride, changed.rules) : WIDE_CODES;
                if (number < WIDE_CODES) { list[at].step = (int16_t)step; list[at].code = (uint16_t)number; }
                else {                                             // rare: a page of wide rides for each one
                    if (wide_page_count >= 1 << (24 - WIDE_PAGE_BITS) || !(wide = (WideRide *)allocate_for_engine(sizeof(WideRide)))) return -1;
                    wide->step = step; wide->code = changed; const uint32_t place = (uint32_t)wide_page_count << WIDE_PAGE_BITS; wide_pages[wide_page_count++] = wide;
                    list[at].step = (int16_t)(place & 0xFFFF); list[at].code = (uint16_t)(WIDE_CODES | place >> 16);
                }
            } else if (code->rules & TICKET && code->rules & (BOARD | ALIGHT)) covered = COVERED;
        }
        head->first_station = (head->first_station & ~COVERED) | covered; head->last_station = (head->last_station & ~COVERED) | covered;
        while (index < count && trips[index] == trip) index++;
    }
    block->heads[copies].first_ride = ADDRESS_OF(list + ride_total); block->heads[copies].first_trip = ADDRESS_OF(block->trips + copies);
    block->pattern_count = block->trip_count = (int32_t)copies; block->in_use = 1;
    return pattern_block_count++;
#undef PATTERN_OF
}
// Switches a block on (1) or off (0) for the following calculations.
EXPORT(use_patterns) int32_t use_patterns(int32_t block_number, int32_t in_use) {
    if (block_number < 0 || block_number >= pattern_block_count) return -2;
    pattern_blocks[block_number].in_use = in_use; return 0;
}

// ---------------------------------------------------------------------------------------------------------------------
// The scan

#define PATTERN_SPAN (2 * DAY_SECONDS)     /* today and tomorrow; later departures cannot matter within 24 hours */
#ifndef STEP_SECONDS
#define STEP_SECONDS 1800                  /* the windows prepared at once cover about this long */
#endif
#define STEP_WINDOW_LIMIT 64
#define SLOT_LIMIT 1048576                 /* trips under way within one step */
typedef struct { uint32_t head; int32_t clock; } PatternStart;                     // a trip that begins in a step: address / 4 of its head, and the departure of the ride the scan reads first
typedef struct { uint32_t ride; int32_t clock; uint32_t station, left; } TripUnderWay;   // address / 4 of the next ride, its departure, the station where the scan enters it | kind << 20, rides left
typedef struct { uint32_t from, to; int32_t departure, arrival; } PlacedRide;      // from | board << 20 | alight << 21 | kind << 22 | slot (high 8 bits) << 24;  to | slot (low 12 bits) << 20
#define RIDES_PER_PIECE 511
typedef struct RidePiece { struct RidePiece *next; int32_t count; uint32_t unused; PlacedRide rides[RIDES_PER_PIECE]; } RidePiece;
static RidePiece *free_pieces;

static __attribute__((noinline)) RidePiece *next_piece(RidePiece *last) {
    RidePiece *piece = free_pieces;
    if (piece) free_pieces = piece->next; else { piece = (RidePiece *)take_memory(sizeof(RidePiece)); release_floor = heap_top; }
    if (!piece) { out_of_memory = 1; return 0; }
    piece->next = 0; piece->count = 0;
    if (last) last->next = piece;
    return piece;
}

// The rides of one window, with the rules of scan_hops.
// least_part: no change at a station of these rides has a smaller part.
static inline __attribute__((always_inline)) void scan_window(const int32_t reversed, const RidePiece *piece, int32_t *seats, const int32_t least_part) {
    for (; piece; piece = piece->next) for (const PlacedRide *ride = piece->rides, *end = ride + piece->count; ride < end; ride++) {
        const uint32_t from = ride->from, to = ride->to, slot = (from >> 24) << 12 | to >> 20;
        const int32_t mode = from >> 22 & 3;
        const int32_t board_station = (int32_t)((reversed ? to : from) & TWENTY_BITS), alight_station = (int32_t)((reversed ? from : to) & TWENTY_BITS);
        const int32_t board_time = reversed ? -ride->arrival : ride->departure, alight_time = reversed ? -ride->departure : ride->arrival;
        const uint32_t may_board = from >> (reversed ? 21 : 20) & 1, may_alight = from >> (reversed ? 20 : 21) & 1;
        int32_t best = seats[slot];
        if (may_alight) {
            if (walk_marks[alight_station >> 5] >> (alight_station & 31) & 1) {
                int32_t walked = alight_time + walk_to_place[alight_station];
                if (reversed && walked < -DAY_SECONDS) walked = -DAY_SECONDS;
                if (walked < best) best = walked;
            }
            const StationState *state = &station_states[alight_station];
            if (arrival_of(state->newest.arrive) < best && profile_evaluate(state, alight_time + least_part) < best) {
                const int32_t *parts = change_parts[state->change_class]; int32_t ready = alight_time + parts[mode];
                if (parts[3]) { if (mode == MODE_TRAIN) ready += parts[3]; else state = &station_states[station_twin[alight_station]]; }
                const int32_t change = profile_evaluate(state, ready);
                if (change < best) best = change;
            }
        }
        if (best == NEVER) continue;
        seats[slot] = best;
        if (may_board) {
            StationState *state = &station_states[board_station];
            if (!(state->boarding.leave >= board_time - least_part && state->boarding.arrive <= best * (1 << CHANGE_UNIT_BITS) + (1 << CHANGE_UNIT_BITS) - 1))
                board(state, board_station, board_time, mode, best);
        }
    }
}

typedef struct { int32_t step_seconds, steps, most_under_way; PatternStart *starts[3]; int32_t *first_start[3]; } PatternPlan;

// Lists the trips of the three days by the step in which the scan meets them; within a step in the order of the memory.
static inline __attribute__((always_inline)) int32_t plan_starts(const int32_t reversed, const int32_t *kinds, int32_t with_ticket, PatternPlan *plan) {
    const int32_t step_seconds = plan->step_seconds, steps = plan->steps;
    int32_t *change = take_memory(4 * ((size_t)steps + 2)); if (!change) return -1;
    for (int32_t step = 0; step < steps + 2; step++) change[step] = 0;
    for (int32_t day = 0; day < 3; day++) {
        const int32_t shift = (day - TODAY) * DAY_SECONDS; const uint32_t runs = 1u << (kinds[day] + (with_ticket ? TICKET_KINDS_SHIFT : START_BITS));
        int32_t *first = plan->first_start[day] = take_memory(4 * ((size_t)steps + 2)); if (!first) return -1;
        for (int32_t step = 0; step < steps + 2; step++) first[step] = 0;
        for (int32_t pass = 0; pass < 2; pass++) {
            for (int32_t number = 0; number < pattern_block_count; number++) {
                const PatternBlock *block = &pattern_blocks[number]; if (!block->in_use) continue;
                for (const PatternHead *head = block->heads, *end = head + block->pattern_count; head < end; head++) {
                    if (with_ticket && !(head->first_station & COVERED)) continue;
                    const int32_t span = (int32_t)head->span; const uint32_t *trip = (const uint32_t *)IN_MEMORY(head->first_trip), *trip_end = (const uint32_t *)IN_MEMORY(head[1].first_trip);
                    for (; trip < trip_end; trip++) {
                        if (!(*trip & runs)) continue;
                        const int32_t departure = (int32_t)(*trip & (START_LIMIT - 1)) + shift, last = departure + span;
                        if (last < 0 || departure >= PATTERN_SPAN) continue;
                        const int32_t low = departure < 0 ? 0 : departure, high = last >= PATTERN_SPAN ? PATTERN_SPAN - 1 : last;
                        const int32_t step = (reversed ? low : PATTERN_SPAN - 1 - high) / step_seconds;
                        if (pass == 0) { first[step + 2]++; change[step]++; change[(reversed ? high : PATTERN_SPAN - 1 - low) / step_seconds + 1]--; }
                        else { PatternStart *start = &plan->starts[day][first[step + 1]++]; start->head = ADDRESS_OF(head); start->clock = reversed ? departure : last; }
                    }
                }
            }
            if (pass == 0) {
                for (int32_t step = 0; step < steps; step++) first[step + 2] += first[step + 1];
                plan->starts[day] = take_memory(sizeof(PatternStart) * (size_t)first[steps + 1] + 1); if (!plan->starts[day]) return -1;
            }
        }
    }
    int32_t under_way = 0; plan->most_under_way = 1;
    for (int32_t step = 0; step < steps; step++) { under_way += change[step]; if (under_way > plan->most_under_way) plan->most_under_way = under_way; }
    return plan->most_under_way > SLOT_LIMIT ? -3 : 0;
}

static inline __attribute__((always_inline)) int32_t scan_patterns_in(const int32_t reversed, const int32_t *kinds, int32_t with_ticket) {
    PatternPlan plan; free_pieces = 0;
    // Long windows for most patterns; each is divided into "parts" short ones for those that touch a quick station.
    const int32_t short_window = 2 * least_change_part, long_window = 2 * usual_change_part, parts = long_window / short_window;
    int32_t windows = STEP_SECONDS / long_window; if (windows > STEP_WINDOW_LIMIT) windows = STEP_WINDOW_LIMIT; if (windows < 1) windows = 1;
    const int32_t split = parts > 1 && windows * parts <= STEP_WINDOW_LIMIT, seconds[2] = { split || parts == 1 ? long_window : short_window, short_window };
    if (!split) windows = windows * parts > STEP_WINDOW_LIMIT ? STEP_WINDOW_LIMIT : windows * parts;       // far apart: short ones for all
    const int32_t step_seconds = plan.step_seconds = windows * seconds[0], lists = windows * (split ? 1 + parts : 1);
    plan.steps = (PATTERN_SPAN + step_seconds - 1) / step_seconds;
    const int32_t planned = plan_starts(reversed, kinds, with_ticket, &plan); if (planned) return planned;
    TripUnderWay *trips = take_memory(sizeof(TripUnderWay) * (size_t)plan.most_under_way), *trips_after = take_memory(sizeof(TripUnderWay) * (size_t)plan.most_under_way);
    int32_t *seats = take_memory(4 * (size_t)plan.most_under_way), *seats_after = take_memory(4 * (size_t)plan.most_under_way);
    if (!trips || !trips_after || !seats || !seats_after) return -1;
    release_floor = heap_top;
    const uint64_t per_window[2] = { ((uint64_t)1 << 32) / (uint32_t)seconds[0] + 1, ((uint64_t)1 << 32) / (uint32_t)seconds[1] + 1 };     // dividing by the window's length as a multiplication
    const uint32_t only_covered = with_ticket ? 1 : 0;
    int32_t under_way = 0;
    for (int32_t step = 0; step < plan.steps; step++) {
        // this step holds the departures from "low" to before "high"
        int32_t high = reversed ? (step + 1) * step_seconds : PATTERN_SPAN - step * step_seconds, low = reversed ? step * step_seconds : PATTERN_SPAN - (step + 1) * step_seconds;
        if (high > PATTERN_SPAN) high = PATTERN_SPAN;
        if (low < 0) low = 0;
        RidePiece *first_piece[2 * STEP_WINDOW_LIMIT], *last_piece[2 * STEP_WINDOW_LIMIT];     // first the long windows, then the short ones
        for (int32_t list = 0; list < lists; list++) if (!(first_piece[list] = last_piece[list] = next_piece(0))) return -1;
        const TripUnderWay *known = trips, *known_end = trips + under_way; const int32_t *known_seat = seats; int32_t slots = 0;
        const PatternStart *start[3], *start_end[3];
        for (int32_t day = 0; day < 3; day++) { start[day] = plan.starts[day] + plan.first_start[day][step]; start_end[day] = plan.starts[day] + plan.first_start[day][step + 1]; }
        // The trips under way and the new ones of the three days, all four in the order of the memory, merged.
#define HEAD_OF(day) ((const PatternHead *)IN_MEMORY(start[day]->head))
#define ENTRY_OF(day) (reversed ? HEAD_OF(day)->first_ride : HEAD_OF(day)[1].first_ride - 1)
#define CHOOSE_NEXT() do { next_day = -1; next_ride = 0xFFFFFFFFu; for (int32_t day = 0; day < 3; day++) if (start[day] < start_end[day] && ENTRY_OF(day) < next_ride) { next_ride = ENTRY_OF(day); next_day = day; } } while (0)
        int32_t next_day; uint32_t next_ride; CHOOSE_NEXT();
        for (;;) {
            TripUnderWay trip; int32_t seat;
            if (known < known_end && known->ride <= next_ride) { trip = *known++; seat = *known_seat++; }
            else if (next_day >= 0) {
                const PatternHead *head = HEAD_OF(next_day);
                trip.ride = next_ride; trip.clock = start[next_day]->clock; trip.station = reversed ? head->first_station : head->last_station; trip.left = head[1].first_ride - head->first_ride; seat = NEVER;
                start[next_day]++; CHOOSE_NEXT();
            } else break;
            const PatternRide *ride = (const PatternRide *)IN_MEMORY(trip.ride); int32_t clock = trip.clock, station = (int32_t)(trip.station & TWENTY_BITS), step_to_next, goes_on;
            const uint32_t slot = (uint32_t)slots, high_part = (trip.station >> 20 & 3) << 22 | (slot >> 12) << 24, low_part = slot << 20; const RideCode *code;
            const int32_t quick = split && trip.station & QUICK; RidePiece **const last_here = last_piece + (quick ? windows : 0); const uint64_t per_window_here = per_window[quick];
            seats_after[slots] = seat;
            read_ride(ride, &step_to_next, &code);
            for (;;) {
                const int32_t arrival = clock + code->ride, other = reversed ? station + step_to_next : station - step_to_next;
                if (!reversed) { if (clock < low) { goes_on = clock >= 0; break; } } else if (clock >= high) { goes_on = clock < PATTERN_SPAN; break; }
                const uint32_t rules = code->rules;
                if ((reversed ? clock >= low : clock < high) && rules & (BOARD | ALIGHT) && (!only_covered || rules & TICKET)) {   // else: before or after the two days, or nobody gets on or off
                    const int32_t window = (int32_t)(((uint64_t)(uint32_t)(reversed ? clock - low : high - 1 - clock) * per_window_here) >> 32); RidePiece *piece = last_here[window];
                    if (__builtin_expect(piece->count == RIDES_PER_PIECE, 0)) { piece = next_piece(piece); if (!piece) return -1; last_here[window] = piece; }
                    PlacedRide *placed = &piece->rides[piece->count++];
                    placed->from = (uint32_t)(reversed ? station : other) | (rules >> 29 & 3) << 20 | high_part; placed->to = (uint32_t)(reversed ? other : station) | low_part;
                    placed->departure = clock; placed->arrival = arrival;
                }
                station = other;
                if (!--trip.left) { goes_on = 0; break; }
                if (!reversed) { clock -= (int32_t)(rules & DWELL_SECONDS); ride--; read_ride(ride, &step_to_next, &code); clock -= code->ride; }
                else { ride++; read_ride(ride, &step_to_next, &code); clock = arrival + (int32_t)(code->rules & DWELL_SECONDS); }
            }
            TripUnderWay *after = &trips_after[slots++];           // a trip that is over keeps its seat until the step is done
            after->ride = goes_on ? ADDRESS_OF(ride) : 0xFFFFFFFFu; after->clock = clock; after->station = (trip.station & ~TWENTY_BITS) | (uint32_t)station; after->left = trip.left;
        }
        for (int32_t window = 0; window < windows; window++) {
            scan_window(reversed, first_piece[window], seats_after, split ? usual_change_part : least_change_part);
            if (split) for (int32_t list = windows + window * parts, end = list + parts; list < end; list++) scan_window(reversed, first_piece[list], seats_after, least_change_part);
        }
        for (int32_t list = 0; list < lists; list++) { last_piece[list]->next = free_pieces; free_pieces = first_piece[list]; }
        under_way = 0;
        for (int32_t index = 0; index < slots; index++) { trips[under_way] = trips_after[index]; seats[under_way] = seats_after[index]; under_way += trips_after[index].ride != 0xFFFFFFFFu; }
        if (out_of_memory) return -1;
    }
    return 0;
#undef HEAD_OF
#undef ENTRY_OF
#undef CHOOSE_NEXT
}
static __attribute__((noinline)) int32_t scan_patterns_to_place(const int32_t *kinds, int32_t with_ticket) { return scan_patterns_in(0, kinds, with_ticket); }
static __attribute__((noinline)) int32_t scan_patterns_from_place(const int32_t *kinds, int32_t with_ticket) { return scan_patterns_in(1, kinds, with_ticket); }

// One calculation over the open pattern files: like scan(), with the kinds of day of yesterday, today and tomorrow (0 weekday,
// 1 Friday, 2 Saturday, 3 Sunday) and "only with the ticket" chosen for this calculation. Returns what scan() returns, and
// -3 when more than 1,048,576 trips are under way within half an hour.
EXPORT(scan_patterns) int32_t scan_patterns(int32_t direction, int32_t access_count, const int32_t *access_stations, const int32_t *access_seconds, int32_t extend_by_footpaths,
                                            int32_t yesterday, int32_t today, int32_t tomorrow, int32_t with_ticket) {
    const int32_t kinds[3] = { yesterday, today, tomorrow };
    for (int32_t day = 0; day < 3; day++) if (kinds[day] < 0 || kinds[day] >= PATTERN_KINDS) return -2;
    if (!pattern_block_count) return -2;
    const int32_t access_total = begin_scan(direction, access_count, access_stations, access_seconds, extend_by_footpaths);
    if (access_total < 0) return access_total;
    const int32_t result = direction == DIRECTION_TO_PLACE ? scan_patterns_to_place(kinds, with_ticket) : scan_patterns_from_place(kinds, with_ticket);
    return result ? result : end_scan(access_total);
}
