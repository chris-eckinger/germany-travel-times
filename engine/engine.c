// Whole-day travel times between one place and every station of the timetable, in either direction.
// One source, compiled twice: to WebAssembly without a C library (browser) and natively (checks, ranking run).
// The method and its rules are described in TECHNICAL-NOTES.md, section 3.
//
// How to use it (WebAssembly: the exported functions; natively: include this file, see native_run.c):
//   1. set_stations          once, with the footpaths between stations
//   2. begin_table, then allocate + finish_table      once per service day that is needed
//   3. choose_days           which table is yesterday, today and tomorrow
//   4. scan                  one calculation: direction and the place's access list
//   5. hourly, evaluate_tiles, earliest_arrival, profile_length/profile_data      read the result, until the next scan
// All numbers handed over are 32-bit little-endian integers unless a function says otherwise. Pointers come from allocate.
// Negative results: -1 no memory left, -2 wrong call or wrong order of calls, -3 the streams of a day do not fit together,
// -4 a station number or a time in the streams is out of range.
// Limits of the hop table: 1,048,576 stations, 8,388,608 trips per service day, departures before 72:49:04.
// Rides of 8,191 s (2 h 16 min) or longer are kept in a list next to the table (at most 32,768 per service day; Germany has about 1,200).
#ifdef __wasm__
typedef unsigned char uint8_t; typedef unsigned short uint16_t; typedef int int32_t; typedef unsigned int uint32_t; typedef __SIZE_TYPE__ size_t;
#define EXPORT(name) __attribute__((export_name(#name)))
#else
#include <stdint.h>
#include <stddef.h>
#include <sys/mman.h>
#define EXPORT(name)
#define NATIVE_ARENA_BYTES ((size_t)8 << 30)   /* address space only; memory is used as it is touched */
#endif

#define NEVER 0x3fffffff
#define EXHAUSTED (-0x7fffffff - 1)
#define DEFAULT_CHANGE_PART_SECONDS 60    /* each half of a change, as long as set_change_times has not been called */
#define CHANGE_UNIT_SECONDS 15            /* the free first boarding is kept in a pair in steps of this */
#define CHANGE_UNIT_BITS 7                /* and holds from -4 to 123 of these steps, in 7 bits: each half of a change up to 30:45 */
#define CHANGE_UNIT_LIMIT 123
#define CHANGE_UNIT_LEAST (-4)
#define CHANGE_CLASS_LIMIT 256
#define MODE_TRAIN 2                      /* kinds of vehicle: 0 bus, tram and all others, 1 underground and suburban rail, 2 train */
#define DAY_SECONDS 86400
#define CEILING_SECONDS (24 * 3600)
#define SAMPLES_PER_HOUR 12
#define SAMPLE_STEP_SECONDS 300
#define SAMPLES_PER_DAY (24 * SAMPLES_PER_HOUR)
#define EIGHTEEN_BITS 0x3FFFFu
#define TWENTY_BITS 0xFFFFFu
#define CLOCK_LIMIT 262144               /* departure seconds are stored in 18 bits */
#define STATION_LIMIT 1048576            /* station numbers are stored in 20 bits */
#define TRIP_LIMIT 8388608               /* trip numbers are stored in 23 bits */
#define TABLE_LIMIT 8
#define LISTED_APART 0xFFFF               /* in the ride and dwell streams of the data files: the true seconds are in a list of their own */
#define LONG_RIDE_MARK 0x1FFF             /* in the ride field of a hop: the true ride is in the table's list of long rides */
#define LONG_RIDE_LIMIT 32768
#define DIRECTION_TO_PLACE 0
#define DIRECTION_FROM_PLACE 1
#define YESTERDAY 0
#define TODAY 1
#define TOMORROW 2

// ---------------------------------------------------------------------------------------------------------------------
// Memory: one growing region. Blocks are handed out one after the other and are never returned one by one.

static size_t heap_top = 0, heap_end = 0, heap_peak = 0;
static size_t release_floor = 0;          // nothing below this address may be given back by the caller
static size_t profile_memory_start = 0;   // from here on the memory holds the profiles of the last scan (0 before the first scan)
static int32_t out_of_memory = 0;

#ifdef __wasm__
extern unsigned char __heap_base;
static int grow_heap(size_t need) {
    if (!heap_top) heap_top = ((size_t)&__heap_base + 15) & ~(size_t)15;
    heap_end = __builtin_wasm_memory_size(0) * 65536;
    if (need <= heap_end - heap_top) return 1;
    size_t pages = (need - (heap_end - heap_top) + 65535) / 65536, step = pages < 256 ? 256 : pages;   // at least 16 MB at a time
    if (__builtin_wasm_memory_grow(0, step) == (size_t)-1 && __builtin_wasm_memory_grow(0, pages) == (size_t)-1) return 0;
    heap_end = __builtin_wasm_memory_size(0) * 65536;
    return 1;
}
#else
static size_t arena_start = 0;
static int grow_heap(size_t need) {
    if (!heap_top) {
        void *arena = mmap(0, NATIVE_ARENA_BYTES, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_NORESERVE, -1, 0);
        if (arena == MAP_FAILED) return 0;
        arena_start = heap_top = (size_t)arena; heap_end = heap_top + NATIVE_ARENA_BYTES;
    }
    return need <= heap_end - heap_top;
}
#endif

static void *take_memory(size_t bytes) {
    bytes = (bytes + 15) & ~(size_t)15;
    if (!grow_heap(bytes)) return 0;
    size_t at = heap_top; heap_top += bytes;
    if (heap_top > heap_peak) heap_peak = heap_top;
    return (void *)at;
}
// A block for the caller's data. Returns 0 when there is no memory left.
// Take the blocks that are needed for long before the first scan: every scan reuses the memory behind the last block for
// its profiles, so a block taken after a scan is safe, but the profile memory in front of it is not used again.
EXPORT(allocate) void *allocate(size_t bytes) {
    void *block = take_memory(bytes);
    if (block && profile_memory_start) profile_memory_start = heap_top;
    return block;
}
// Gives back the caller's block at this address and every block handed out after it.
// Refused (-1) when the engine itself has taken memory since, because that memory lies behind the block.
EXPORT(release_from) int32_t release_from(void *block) {
    size_t at = (size_t)block;
    if (at < release_floor || at > heap_top) return -1;
    heap_top = at;
    if (profile_memory_start) profile_memory_start = at;
    return 0;
}
static void *allocate_for_engine(size_t bytes) {
    void *block = allocate(bytes);
    if (block) release_floor = heap_top;
    return block;
}
EXPORT(memory_bytes) uint32_t memory_bytes(void) {
#ifdef __wasm__
    return (uint32_t)(__builtin_wasm_memory_size(0) * 65536u);
#else
    return (uint32_t)(heap_peak - arena_start);
#endif
}

// ---------------------------------------------------------------------------------------------------------------------
// Profiles. A profile is a list of pairs (leave at, arrive at) in the time of the scan.
// Kept in this order: going up the list, "leave" falls strictly and "arrive" falls strictly. No pair is beaten by another.

// A change takes the getting-off part of the one vehicle and the boarding part of the other (TECHNICAL-NOTES 3.3). "leave" has
// the boarding part taken off already; a question to a profile adds the getting-off part. The first boarding of a
// journey needs no change time, so every pair also remembers what was taken off for it: "arrive" holds the arrival in its upper
// 25 bits and, in the lower 7, 123 minus the steps of 15 seconds taken off. Comparing the packed numbers compares the arrivals; among
// equal ones the pair with more taken off is the better one, because it can be reached later as a first boarding.
typedef struct { int32_t leave, arrive; } Pair;
static inline int32_t pack_arrival(int32_t arrival, int32_t taken_off_units) { return arrival * (1 << CHANGE_UNIT_BITS) + (CHANGE_UNIT_LIMIT - taken_off_units); }
static inline int32_t arrival_of(int32_t packed) { return packed >> CHANGE_UNIT_BITS; }
static inline int32_t taken_off(int32_t packed) { return (CHANGE_UNIT_LIMIT - (packed & ((1 << CHANGE_UNIT_BITS) - 1))) * CHANGE_UNIT_SECONDS; }
// What the scan needs of a station at every hop, in one piece of 32 bytes, so that a hop costs one visit to memory for the
// station where it sets down and one for the station where it picks up. The full list of pairs lies elsewhere and is
// visited only when a pair is really added.
//   newest, second: the last two pairs of the list (the two leaving earliest). Nearly every question to a profile during
//                   the scan is settled by one of them. An unused one holds NO_PAIR.
//   boarding:       the last pair that a boarding at this very station put into its profile and spread along its footpaths.
//                   A later boarding here that this pair beats can add nothing, neither here nor at any footpath
//                   neighbour: every neighbour holds the spread copy of the pair (or something that beats that copy), and
//                   the copy beats the new pair by the same margin. Two boardings in three end at this one comparison.
//   count, room:    the length of the list, and the room of its block as a power of two (0: no block yet).
//   block:          where the list lies, in steps of 16 bytes from block_base (a pointer would not fit natively).
//   change_class:   which row of change_parts holds for the station.
typedef struct { Pair newest, second, boarding; uint32_t count : 19, room : 5, change_class : 8; uint32_t block; } StationState;
#define PAIR_LIMIT ((1 << 19) - 1)       /* pairs in one profile; far more than a timetable can produce */
static const Pair NO_PAIR = { EXHAUSTED, NEVER };
static StationState *station_states;
static size_t block_base = 0;

static inline Pair *pairs_of(const StationState *state) { return (Pair *)(block_base + ((size_t)state->block << 4)); }

// blocks of pairs, in sizes that are powers of two, reused when a profile outgrows its block
static Pair *free_blocks[32];
static Pair *take_block(int32_t capacity) {
    int size_class = 31 - __builtin_clz((uint32_t)capacity); Pair *block = free_blocks[size_class];
    if (block) { free_blocks[size_class] = *(Pair **)block; return block; }
    block = (Pair *)take_memory(sizeof(Pair) * (size_t)capacity);
    if (block) release_floor = heap_top;
    return block;
}
static void give_block(Pair *block, int32_t capacity) { int size_class = 31 - __builtin_clz((uint32_t)capacity); *(Pair **)block = free_blocks[size_class]; free_blocks[size_class] = block; }

// The arrival of the pair that leaves earliest among those leaving at this time or later.
static inline int32_t profile_evaluate(const StationState *state, int32_t time) {
    if (state->newest.leave >= time) return arrival_of(state->newest.arrive);
    if (state->second.leave >= time) return arrival_of(state->second.arrive);
    if (state->count <= 2) return NEVER;
    int32_t index = (int32_t)state->count - 3; const Pair *pairs = pairs_of(state);
    while (index >= 0 && pairs[index].leave < time) index--;
    return index >= 0 ? arrival_of(pairs[index].arrive) : NEVER;
}
// Adds a pair unless an existing one beats it, and removes the pairs it beats. The new pair may belong anywhere in the list.
// The loops here run over a handful of pairs; they are kept plain, because the compiler's wide copies cost more than they save.
static __attribute__((noinline)) void profile_insert_anywhere(StationState *state, int32_t leave, int32_t arrive) {
    Pair *pairs = pairs_of(state); const int32_t count = (int32_t)state->count, capacity = state->room ? 1 << state->room : 0;
    int32_t position = count;
    while (position > 0 && pairs[position - 1].leave < leave) position--;
    if (position > 0 && pairs[position - 1].arrive <= arrive) return;                 // beaten: that pair leaves no earlier and arrives no later
    while (position > 0 && pairs[position - 1].leave == leave) position--;            // same leaving time, worse arrival: replaced
    int32_t end = position;
    while (end < count && pairs[end].arrive >= arrive) end++;                         // pairs that leave earlier and arrive no sooner
    const int32_t tail = count - end, new_count = position + 1 + tail;
    if (new_count > capacity) {                                                       // only ever by one pair
        const int32_t room = state->room ? state->room + 1 : 2;
        Pair *bigger = new_count <= PAIR_LIMIT ? take_block(1 << room) : 0; if (!bigger) { out_of_memory = 1; return; }
        #pragma clang loop vectorize(disable) unroll(disable)
        for (int32_t index = 0; index < position; index++) bigger[index] = pairs[index];
        #pragma clang loop vectorize(disable) unroll(disable)
        for (int32_t index = 0; index < tail; index++) bigger[position + 1 + index] = pairs[end + index];
        if (capacity) give_block(pairs, capacity);
        pairs = bigger; state->room = (uint32_t)room; state->block = (uint32_t)(((size_t)bigger - block_base) >> 4);
    } else if (tail > 0 && end > position + 1) {
        #pragma clang loop vectorize(disable) unroll(disable)
        for (int32_t index = 0; index < tail; index++) pairs[position + 1 + index] = pairs[end + index];
    } else if (tail > 0 && end < position + 1) {
        #pragma clang loop vectorize(disable) unroll(disable)
        for (int32_t index = tail - 1; index >= 0; index--) pairs[position + 1 + index] = pairs[end + index];
    }
    pairs[position].leave = leave; pairs[position].arrive = arrive;
    state->count = (uint32_t)new_count; state->newest = pairs[new_count - 1]; state->second = new_count > 1 ? pairs[new_count - 2] : NO_PAIR;
}
static inline __attribute__((always_inline)) void profile_insert(StationState *state, int32_t leave, int32_t arrive) {
    if (state->newest.leave >= leave && state->newest.arrive <= arrive) return;       // beaten by the newest pair: the usual case
    // The other usual case: the pair leaves earlier and arrives sooner than all others and the block has room for it.
    const uint32_t count = state->count;
    if (leave < state->newest.leave && count >> state->room == 0) {
        Pair *pairs = pairs_of(state); pairs[count].leave = leave; pairs[count].arrive = arrive;
        state->second = state->newest; state->newest.leave = leave; state->newest.arrive = arrive; state->count = count + 1;
        return;
    }
    profile_insert_anywhere(state, leave, arrive);
}

// ---------------------------------------------------------------------------------------------------------------------
// Stations and footpaths

static int32_t station_count = 0, table_count = 0;
static const int32_t *footpath_offsets, *footpath_targets, *footpath_seconds;
static int32_t *walk_to_place; static uint16_t *hourly_minutes;
static uint32_t *walk_marks;              // one bit per station: set when the station is in the place's list (walk_to_place is not NEVER)
static int32_t group_mark = 0, *group_marks;      // per station: the group of tiles that saw it last, times GROUP_STATION_LIMIT, plus its place in the group
static int32_t hourly_minutes_ready = 0;  // the hourly values per station are worked out when they are first asked for

// Change times. A row of change_parts: the seconds for getting off or boarding a vehicle of kind 0, 1 and 2, and what a train
// at this station takes on top (the long ways of a large station). On foot between two stations these extras and the walk are not
// added; the longer counts. At a station with an extra, those who get off a train and those who get off anything else
// therefore see different walks to the neighbours, and the others have a profile of their own there, the station's twin
// (behind the last station in station_states). There are about a hundred such stations.
static int32_t change_parts[CHANGE_CLASS_LIMIT][4], least_change_part;      // the smallest of all parts in use
static int32_t most_taken_off;            // the largest part with its extra: no pair has more taken off
static int32_t *station_twin; static int32_t twin_count = 0;     // station_twin is only read for stations with an extra

static void empty_station_states(void) {
    for (int32_t station = 0; station < station_count + twin_count; station++) {
        StationState *state = &station_states[station];
        state->newest = NO_PAIR; state->second = NO_PAIR; state->boarding = NO_PAIR; state->count = 0; state->room = 0; state->block = 0;
    }
}

// Footpaths: for station s, the neighbours are targets[offsets[s] .. offsets[s+1]) with their walking seconds.
// They must be the same in both directions. The three arrays stay in use; do not release them.
EXPORT(set_stations) int32_t set_stations(int32_t stations, const int32_t *offsets, const int32_t *targets, const int32_t *seconds) {
    if (stations <= 0 || stations > STATION_LIMIT) return -2;
    station_count = stations; footpath_offsets = offsets; footpath_targets = targets; footpath_seconds = seconds;
    twin_count = 0;
    station_states = (StationState *)allocate_for_engine(sizeof(StationState) * (size_t)stations);
    walk_to_place = (int32_t *)allocate_for_engine(sizeof(int32_t) * (size_t)stations);
    walk_marks = (uint32_t *)allocate_for_engine(sizeof(uint32_t) * (((size_t)stations + 31) / 32));
    hourly_minutes = (uint16_t *)allocate_for_engine(sizeof(uint16_t) * 24 * (size_t)stations);
    group_marks = (int32_t *)allocate_for_engine(sizeof(int32_t) * (size_t)stations); group_mark = 0;
    if (!station_states || !walk_to_place || !walk_marks || !hourly_minutes || !group_marks) return -1;
    for (int32_t station = 0; station < stations; station++) group_marks[station] = 0;
#ifndef __wasm__
    block_base = arena_start;
#endif
    for (int32_t row = 0; row < CHANGE_CLASS_LIMIT; row++) for (int32_t part = 0; part < 4; part++) change_parts[row][part] = part < 3 ? DEFAULT_CHANGE_PART_SECONDS : 0;
    least_change_part = most_taken_off = DEFAULT_CHANGE_PART_SECONDS;
    for (int32_t station = 0; station < stations; station++) station_states[station].change_class = 0;
    empty_station_states();
    return 0;
}

// The change times (TECHNICAL-NOTES 3.3): one row number per station, and four 32-bit numbers per row (see change_parts). To be
// called after set_stations and before the first begin_table. The arrays are copied. Without this call every change takes 2 minutes.
EXPORT(set_change_times) int32_t set_change_times(const uint8_t *station_rows, int32_t row_count, const int32_t *rows) {
    if (station_count == 0 || table_count > 0 || row_count < 1 || row_count > CHANGE_CLASS_LIMIT) return -2;
    for (int32_t row = 0; row < row_count; row++) {
        for (int32_t part = 0; part < 4; part++) if (rows[4 * row + part] < (part < 3 ? 1 : 0)) return -4;
        for (int32_t mode = 0; mode < 3; mode++) if (rows[4 * row + mode] + (mode == MODE_TRAIN ? rows[4 * row + 3] : 0) > CHANGE_UNIT_LIMIT * CHANGE_UNIT_SECONDS) return -4;
        for (int32_t part = 0; part < 4; part++) change_parts[row][part] = rows[4 * row + part];
    }
    least_change_part = NEVER; most_taken_off = 0;
    for (int32_t row = 0; row < row_count; row++) for (int32_t mode = 0; mode < 3; mode++) {
        const int32_t part = rows[4 * row + mode], with_extra = part + (mode == MODE_TRAIN ? rows[4 * row + 3] : 0);
        if (part < least_change_part) least_change_part = part;
        if (with_extra > most_taken_off) most_taken_off = with_extra;
    }
    int32_t twins = 0;
    for (int32_t station = 0; station < station_count; station++) {
        if (station_rows[station] >= row_count) return -4;
        if (change_parts[station_rows[station]][3]) twins++;
    }
    station_twin = (int32_t *)allocate_for_engine(sizeof(int32_t) * (size_t)station_count);
    StationState *states = (StationState *)allocate_for_engine(sizeof(StationState) * (size_t)(station_count + twins));
    if (!station_twin || !states) return -1;
    station_states = states; twin_count = twins; twins = 0;
    for (int32_t station = 0; station < station_count; station++) {
        states[station].change_class = station_rows[station];
        station_twin[station] = change_parts[station_rows[station]][3] ? station_count + twins : station;
        if (station_twin[station] != station) states[station_count + twins++].change_class = station_rows[station];
    }
    empty_station_states();
    return 0;
}

// Empties all profiles and frees their memory. The results of the last scan are gone after this.
static void discard_profiles(void) {
    if (!profile_memory_start) return;
    heap_top = release_floor = profile_memory_start;
    for (int32_t size_class = 0; size_class < 32; size_class++) free_blocks[size_class] = 0;
    empty_station_states();
}

// ---------------------------------------------------------------------------------------------------------------------
// Timetables. One table holds the hops of one service day, three 32-bit words per hop, sorted by departure, latest first;
// inside one second, later hops of a trip come first.
//   word 0: departure station (20 bits) | ride seconds, low 12 bits
//   word 1: arrival station (20 bits) | may board (1) | may alight (1) | trip number, low 10 bits
//   word 2: departure second of the service day (18 bits) | trip number, high 13 bits | ride seconds, high bit

typedef struct {
    uint32_t *hops; uint8_t *trip_modes; int32_t hop_count, trip_count, hop_capacity;
    int32_t long_ride_count, long_ride_position[LONG_RIDE_LIMIT], long_ride_seconds[LONG_RIDE_LIMIT];   // hops whose ride does not fit into 13 bits, by position
} Table;
static Table tables[TABLE_LIMIT];

static inline int32_t hop_departure_second(const uint32_t *hops, int32_t index) { return (int32_t)(hops[3 * (size_t)index + 2] & EIGHTEEN_BITS); }

// Step 1 of loading a service day: reserves room for its hops. Returns the table number, or a negative number.
// After this call, put the day's streams into blocks from allocate() and call finish_table.
// Loading a table after a scan discards the results of that scan.
EXPORT(begin_table) int32_t begin_table(int32_t trips, int32_t hops) {
    if (table_count >= TABLE_LIMIT || trips < 0 || trips > TRIP_LIMIT || hops < 0) return -2;
    discard_profiles();
    Table *table = &tables[table_count];
    table->trip_modes = (uint8_t *)allocate_for_engine((size_t)trips);
    table->hops = (uint32_t *)allocate_for_engine(12 * (size_t)hops);
    if (!table->hops || !table->trip_modes) return -1;
    table->hop_capacity = hops; table->hop_count = 0; table->trip_count = trips; table->long_ride_count = 0;
    return table_count++;
}

// Puts the list of long rides in the order of the positions, for long_ride_of. (A shell sort: the list is short.)
static void sort_long_rides(Table *table) {
    int32_t *positions = table->long_ride_position, *seconds = table->long_ride_seconds;
    for (int32_t gap = table->long_ride_count / 2; gap > 0; gap /= 2) for (int32_t index = gap; index < table->long_ride_count; index++) {
        const int32_t position = positions[index], ride = seconds[index]; int32_t at = index;
        for (; at >= gap && positions[at - gap] > position; at -= gap) { positions[at] = positions[at - gap]; seconds[at] = seconds[at - gap]; }
        positions[at] = position; seconds[at] = ride;
    }
}

// Step 2: builds the sorted hop table from the streams of prep (the layout of starter/prep/build_service_day.py):
//   per trip: first station, start second, number of hops, kind of vehicle (see MODE_TRAIN; 0 instead of the array: all of them 0);
//   per hop, trip after trip: arrival station, ride seconds, dwell seconds before the hop (unused for a trip's first hop),
//   flags (1 = may board at the departure station, 2 = may alight at the arrival station);
//   mismatches: hops whose departure station is not the previous arrival station, ascending, with that station;
//   long rides and long dwells: hops (ascending) whose ride or dwell stream holds 65535, with the true seconds.
// Only hops leaving at earliest_departure or later and before departure_limit (seconds of the service day) are kept.
// Then gives back the streams, if they are the only blocks taken since begin_table. Returns the number of hops kept, or a negative number.
EXPORT(finish_table) int32_t finish_table(int32_t table_number, const int32_t *trip_first_station, const int32_t *trip_start_time, const uint16_t *trip_hops, const uint8_t *trip_modes,
                                           const int32_t *hop_arrival_station, const uint16_t *hop_ride, const uint16_t *hop_dwell, const uint8_t *hop_flags,
                                           int32_t mismatch_count, const int32_t *mismatch_hop, const int32_t *mismatch_station,
                                           int32_t long_ride_count, const int32_t *long_ride_hop, const int32_t *long_ride_seconds,
                                           int32_t long_dwell_count, const int32_t *long_dwell_hop, const int32_t *long_dwell_seconds,
                                           int32_t earliest_departure, int32_t departure_limit) {
    if (table_number < 0 || table_number >= table_count || station_count == 0) return -2;
    Table *table = &tables[table_number];
    size_t table_end = ((size_t)table->hops + 12 * (size_t)table->hop_capacity + 15) & ~(size_t)15;
    int32_t *position_of_second = (int32_t *)allocate(sizeof(int32_t) * CLOCK_LIMIT);
    if (!position_of_second) return -1;
    if (departure_limit > CLOCK_LIMIT) departure_limit = CLOCK_LIMIT;

    // Trips get new numbers in the order of their start, so that the seats in use at one time of day lie close together in memory.
    int32_t *trip_number = (int32_t *)allocate(sizeof(int32_t) * (size_t)(table->trip_count ? table->trip_count : 1));
    if (!trip_number) return -1;
    for (int32_t second = 0; second < CLOCK_LIMIT; second++) position_of_second[second] = 0;
    for (int32_t trip = 0; trip < table->trip_count; trip++) {
        if (trip_start_time[trip] < 0) return -4;
        position_of_second[trip_start_time[trip] < CLOCK_LIMIT ? trip_start_time[trip] : CLOCK_LIMIT - 1]++;
    }
    for (int32_t second = 0, numbered = 0; second < CLOCK_LIMIT; second++) { int32_t trips_here = position_of_second[second]; position_of_second[second] = numbered; numbered += trips_here; }
    for (int32_t trip = 0; trip < table->trip_count; trip++) trip_number[trip] = position_of_second[trip_start_time[trip] < CLOCK_LIMIT ? trip_start_time[trip] : CLOCK_LIMIT - 1]++;
    for (int32_t trip = 0; trip < table->trip_count; trip++) {
        if (trip_modes && trip_modes[trip] > MODE_TRAIN) return -4;
        table->trip_modes[trip_number[trip]] = trip_modes ? trip_modes[trip] : 0;
    }

    for (int32_t second = 0; second < CLOCK_LIMIT; second++) position_of_second[second] = 0;

    int32_t hop = 0, long_ride = 0, long_dwell = 0;               // pass 1: how many kept hops leave in each second
    for (int32_t trip = 0; trip < table->trip_count; trip++) {
        int32_t clock = trip_start_time[trip];
        for (int32_t step = 0, steps = trip_hops[trip]; step < steps; step++, hop++) {
            if (hop >= table->hop_capacity) return -3;
            int32_t ride = hop_ride[hop], dwell = hop_dwell[hop];
            if (ride == LISTED_APART) {
                while (long_ride < long_ride_count && long_ride_hop[long_ride] < hop) long_ride++;
                if (long_ride >= long_ride_count || long_ride_hop[long_ride] != hop || long_ride_seconds[long_ride] < LISTED_APART) return -3;
            }
            if (dwell == LISTED_APART) {
                while (long_dwell < long_dwell_count && long_dwell_hop[long_dwell] < hop) long_dwell++;
                if (long_dwell >= long_dwell_count || long_dwell_hop[long_dwell] != hop || long_dwell_seconds[long_dwell] < 0) return -3;
                dwell = long_dwell_seconds[long_dwell];
            }
            if (ride == LISTED_APART) ride = long_ride_seconds[long_ride];
            if (step > 0) clock += dwell;
            if (clock < 0 || clock > NEVER / 2) return -4;
            if (clock >= earliest_departure && clock < departure_limit) position_of_second[clock]++;
            clock += ride;
        }
    }
    if (hop != table->hop_capacity) return -3;                    // the streams do not belong together
    int32_t kept = 0;                                             // turn the counts into the last free position of each second
    for (int32_t second = CLOCK_LIMIT - 1; second >= 0; second--) { kept += position_of_second[second]; position_of_second[second] = kept - 1; }

    uint32_t *words = table->hops; int32_t mismatch = 0; hop = 0; long_ride = 0; long_dwell = 0;   // pass 2: write each kept hop to its place
    for (int32_t trip = 0; trip < table->trip_count; trip++) {
        int32_t clock = trip_start_time[trip], departure_station = trip_first_station[trip];
        uint32_t trip_low = ((uint32_t)trip_number[trip] & 0x3FF) << 22, trip_high = ((uint32_t)trip_number[trip] >> 10) << 18;
        for (int32_t step = 0, steps = trip_hops[trip]; step < steps; step++, hop++) {
            int32_t dwell = hop_dwell[hop], true_ride = hop_ride[hop];
            if (dwell == LISTED_APART) { while (long_dwell_hop[long_dwell] < hop) long_dwell++; dwell = long_dwell_seconds[long_dwell]; }   // pass 1 has checked the lists
            if (true_ride == LISTED_APART) { while (long_ride_hop[long_ride] < hop) long_ride++; true_ride = long_ride_seconds[long_ride]; }
            if (step > 0) clock += dwell;
            if (mismatch < mismatch_count && mismatch_hop[mismatch] == hop) departure_station = mismatch_station[mismatch++];
            uint32_t ride = true_ride >= LONG_RIDE_MARK ? LONG_RIDE_MARK : (uint32_t)true_ride; int32_t arrival_station = hop_arrival_station[hop];
            if (departure_station < 0 || departure_station >= station_count || arrival_station < 0 || arrival_station >= station_count) return -4;
            if (clock >= earliest_departure && clock < departure_limit) {
                int32_t position = position_of_second[clock]--; size_t base = 3 * (size_t)position;
                if (ride == LONG_RIDE_MARK) {
                    if (table->long_ride_count >= LONG_RIDE_LIMIT) return -3;
                    table->long_ride_position[table->long_ride_count] = position; table->long_ride_seconds[table->long_ride_count++] = true_ride;
                }
                words[base] = (uint32_t)departure_station | ((ride & 0xFFF) << 20);
                words[base + 1] = (uint32_t)arrival_station | (((uint32_t)hop_flags[hop] & 3) << 20) | trip_low;
                words[base + 2] = (uint32_t)clock | trip_high | ((ride >> 12) << 31);
            }
            clock += true_ride;
            departure_station = arrival_station;
        }
    }
    sort_long_rides(table);
    table->hop_count = kept;
    if (release_floor == table_end) {
        heap_top = release_floor = ((size_t)table->hops + 12 * (size_t)kept + 15) & ~(size_t)15;
        if (profile_memory_start) profile_memory_start = heap_top;
    }
    return kept;
}

// ---------------------------------------------------------------------------------------------------------------------
// The three shifted copies of a service day (TECHNICAL-NOTES 3.4). Each copy reads a part of one table and has its own seats.

typedef struct { const uint32_t *hops; const Table *table; int32_t first, end, shift, trip_count, seat_capacity; int32_t *seats; } DayCopy;
static DayCopy day_copies[3];
static int32_t days_chosen = 0;

static int32_t first_hop_before(const Table *table, int32_t second) {       // hops are sorted latest first
    int32_t low = 0, high = table->hop_count;
    while (low < high) { int32_t middle = low + (high - low) / 2; if (hop_departure_second(table->hops, middle) >= second) low = middle + 1; else high = middle; }
    return low;
}
// Says which loaded table stands for yesterday, today and tomorrow. The same table may be named more than once.
// May be called again to change the days; the results of the last scan are then no longer valid.
// Yesterday's table needs its hops from 24:00 on, today's table its hops before 48:00, tomorrow's table its hops before 24:00.
EXPORT(choose_days) int32_t choose_days(int32_t yesterday_table, int32_t today_table, int32_t tomorrow_table) {
    int32_t chosen[3] = { yesterday_table, today_table, tomorrow_table };
    days_chosen = 0;
    for (int32_t day = 0; day < 3; day++) {
        if (chosen[day] < 0 || chosen[day] >= table_count) return -2;
        const Table *table = &tables[chosen[day]]; DayCopy *copy = &day_copies[day];
        copy->hops = table->hops; copy->table = table; copy->trip_count = table->trip_count; copy->shift = (day - 1) * DAY_SECONDS;
        copy->first = day == YESTERDAY ? 0 : first_hop_before(table, day == TODAY ? 2 * DAY_SECONDS : DAY_SECONDS);
        copy->end = day == YESTERDAY ? first_hop_before(table, DAY_SECONDS) : table->hop_count;
        if (copy->seat_capacity < table->trip_count) {
            discard_profiles();
            copy->seats = (int32_t *)allocate_for_engine(sizeof(int32_t) * (size_t)table->trip_count);
            if (!copy->seats) { copy->seat_capacity = 0; return -1; }
            copy->seat_capacity = table->trip_count;
        }
    }
    days_chosen = 1;
    return 0;
}

// The true ride of a hop whose ride field holds the mark (about one hop in 13,000). finish_table has listed every such hop.
static int32_t long_ride_of(const Table *table, int32_t position) {
    int32_t low = 0, high = table->long_ride_count - 1;
    while (low < high) { const int32_t middle = low + (high - low) / 2; if (table->long_ride_position[middle] < position) low = middle + 1; else high = middle; }
    return table->long_ride_seconds[low];
}

// ---------------------------------------------------------------------------------------------------------------------
// The scan

static int32_t scan_direction = DIRECTION_TO_PLACE;
static int32_t last_access_stations = 0, last_profile_pairs = 0;

// From the place: the arrival at the station by the pair at this index. The pairs are in the order of the arrival plus change
// time, so one of the next pairs (which leave the place later) can arrive a little earlier all the same; then that arrival counts.
static inline int32_t true_arrival(const Pair *pairs, int32_t index, int32_t count) {
    int32_t arrival = -pairs[index].leave - taken_off(pairs[index].arrive);
    for (index++; index < count && -pairs[index].leave - most_taken_off < arrival; index++) {
        const int32_t later = -pairs[index].leave - taken_off(pairs[index].arrive);
        if (later < arrival) arrival = later;
    }
    return arrival;
}

// The travel seconds from a starting point to its end for each of the day's 288 sampling moments, through one station:
// keeps the smaller of what is already in travel_seconds and the trip through this station.
//   To the place:   the starting point is walk_seconds away from the station; the first boarding needs no change time.
//   From the place: the end is walk_seconds behind the station; the moment is the time of leaving the place.
static void sample_through_station(int32_t station, int32_t walk_seconds, int32_t *travel_seconds) {
    const StationState *profile = &station_states[station]; const Pair *pairs = pairs_of(profile); const int32_t count = (int32_t)profile->count;
    // Pair after pair, each for the run of moments it serves, so that the work per moment is one comparison.
    int32_t sample = 0;
    if (scan_direction == DIRECTION_TO_PLACE) {                   // a pair serves the moments up to "leave" minus the walk, without the change time
        for (int32_t index = count - 1; index >= 0 && sample < SAMPLES_PER_DAY; index--) {
            const int32_t last_moment = pairs[index].leave - walk_seconds + taken_off(pairs[index].arrive);
            if (last_moment < sample * SAMPLE_STEP_SECONDS) continue;
            int32_t last = last_moment / SAMPLE_STEP_SECONDS; if (last > SAMPLES_PER_DAY - 1) last = SAMPLES_PER_DAY - 1;
            for (int32_t travel = arrival_of(pairs[index].arrive) - sample * SAMPLE_STEP_SECONDS; sample <= last; sample++, travel -= SAMPLE_STEP_SECONDS)
                if (travel < travel_seconds[sample]) travel_seconds[sample] = travel;
        }
    } else {                                                      // pairs hold (-(arrival at the station) - change time, -(leaving the place))
        for (int32_t index = 0; index < count && sample < SAMPLES_PER_DAY; index++) {
            const int32_t last_moment = -arrival_of(pairs[index].arrive);    // the pair serves the moments up to its leaving of the place
            if (last_moment < sample * SAMPLE_STEP_SECONDS) continue;
            int32_t last = last_moment / SAMPLE_STEP_SECONDS; if (last > SAMPLES_PER_DAY - 1) last = SAMPLES_PER_DAY - 1;
            for (int32_t travel = true_arrival(pairs, index, count) + walk_seconds - sample * SAMPLE_STEP_SECONDS; sample <= last; sample++, travel -= SAMPLE_STEP_SECONDS)
                if (travel < travel_seconds[sample]) travel_seconds[sample] = travel;
        }
    }
}
// Hourly values (TECHNICAL-NOTES 3.6): the mean of the 12 samples of each hour, each capped at 24 hours, in whole minutes.
static void hourly_means(const int32_t *travel_seconds, uint16_t *minutes) {
    for (int32_t hour = 0; hour < 24; hour++) {
        int32_t sum = 0;
        for (int32_t sample = 0; sample < SAMPLES_PER_HOUR; sample++) {
            int32_t travel = travel_seconds[hour * SAMPLES_PER_HOUR + sample];
            sum += travel > CEILING_SECONDS ? CEILING_SECONDS : travel;
        }
        minutes[hour] = (uint16_t)((sum / SAMPLES_PER_HOUR + 30) / 60);
    }
}

// The hourly values of one tile (TECHNICAL-NOTES 3.6): the mean of the travel time over all
// 3,600 starting seconds of each hour, each capped at 24 hours and at the direct walk, in whole minutes, worked out
// without visiting the seconds:
// through one station the arrival is a step function of the starting second (the pair that serves it), so the tile's
// earliest arrival over its stations is one too, and between two steps the travel time falls by one second per second.
// The sum over such a stretch is an arithmetic series. The work grows with the pairs of the tile's stations.
// A grid of sampling moments lands up to half its step beside this mean, depending on where the departures lie
// relative to the grid; this mean has no grid.
// One cursor per station of the tile: its present pair, the last starting second that pair serves ("through") and the
// arrival it gives. The numbers the loops compare lie in arrays of their own, next to each other.
#define CURSOR_LIMIT 1024                                          // a tile has at most 40 stations in the data of December 2026; more than this are left out
static inline __attribute__((always_inline)) void every_second_means(const int32_t to_place, int32_t entry_count, const int32_t *entry_stations, const int32_t *entry_seconds, int32_t direct_walk_seconds, uint16_t *minutes) {
    const Pair *cursor_pair[CURSOR_LIMIT], *cursor_end[CURSOR_LIMIT]; int32_t cursor_through[CURSOR_LIMIT], cursor_arrival[CURSOR_LIMIT], cursor_walk[CURSOR_LIMIT];
    int32_t cursor_count = 0;
    const int32_t step = to_place ? -1 : 1;                        // "to": the pairs that leave later are nearer the start of the list
#define CURSOR_READ(index) do { if (to_place) { cursor_through[index] = cursor_pair[index]->leave - cursor_walk[index] + taken_off(cursor_pair[index]->arrive); cursor_arrival[index] = arrival_of(cursor_pair[index]->arrive); } \
                                else { cursor_through[index] = -arrival_of(cursor_pair[index]->arrive); cursor_arrival[index] = true_arrival(cursor_pair[index], 0, (int32_t)(cursor_end[index] - cursor_pair[index])) + cursor_walk[index]; } } while (0)
    for (int32_t entry = 0; entry < entry_count && cursor_count < CURSOR_LIMIT; entry++) {
        const StationState *profile = &station_states[entry_stations[entry]]; const Pair *pairs = pairs_of(profile); const int32_t count = (int32_t)profile->count;
        if (count == 0) continue;
        cursor_walk[cursor_count] = entry_seconds[entry];
        if (to_place) { cursor_pair[cursor_count] = pairs + count - 1; cursor_end[cursor_count] = pairs - 1; } else { cursor_pair[cursor_count] = pairs; cursor_end[cursor_count] = pairs + count; }
        for (;;) { CURSOR_READ(cursor_count); if (cursor_through[cursor_count] >= 0) { cursor_count++; break; } cursor_pair[cursor_count] += step; if (cursor_pair[cursor_count] == cursor_end[cursor_count]) break; }
    }
    const long long limit = direct_walk_seconds < CEILING_SECONDS ? direct_walk_seconds : CEILING_SECONDS;    // what a travel time counts as at most
    int32_t second = 0;
    for (int32_t hour = 0; hour < 24; hour++) {
        const int32_t hour_end = (hour + 1) * 3600; long long sum = 0;
        while (second < hour_end) {
            // One stretch: from "second" through "last" the same pair of the same station is the best. It is the pair that
            // arrives first among the stations' present pairs, for as long as it can be reached: every other station's
            // present and later pairs arrive no earlier, so where their turns end in between does not matter.
            int32_t arrival = NEVER, last = hour_end - 1, through = EXHAUSTED;
            for (int32_t index = 0; index < cursor_count; index++)
                if (cursor_arrival[index] < arrival || (cursor_arrival[index] == arrival && cursor_through[index] > through)) { arrival = cursor_arrival[index]; through = cursor_through[index]; }
            if (cursor_count && through < last) last = through;
            // starting seconds before "arrival - limit" count as the limit; from there on as arrival - second
            const long long seconds_here = (long long)last - second + 1, first_on_the_line = (long long)arrival - limit;
            if (first_on_the_line > last) sum += seconds_here * limit;
            else {
                const long long from = first_on_the_line > second ? first_on_the_line : second, on_the_line = last - from + 1;
                sum += (from - second) * limit + on_the_line * arrival - (from + last) * on_the_line / 2;
            }
            second = last + 1;
            for (int32_t index = 0; index < cursor_count; index++) {
                if (cursor_through[index] >= second) continue;
                for (;;) {                                         // its pair's turn is over: on to the first pair that can still be reached
                    cursor_pair[index] += step;
                    if (cursor_pair[index] == cursor_end[index]) {
                        cursor_count--;
                        cursor_pair[index] = cursor_pair[cursor_count]; cursor_end[index] = cursor_end[cursor_count]; cursor_walk[index] = cursor_walk[cursor_count];
                        cursor_through[index] = cursor_through[cursor_count]; cursor_arrival[index] = cursor_arrival[cursor_count];
                        index--; break;
                    }
                    CURSOR_READ(index);
                    if (cursor_through[index] >= second) break;
                }
            }
        }
        minutes[hour] = (uint16_t)((sum / 3600 + 30) / 60);
    }
#undef CURSOR_READ
}
static __attribute__((noinline)) void every_second_means_to_place(int32_t entry_count, const int32_t *entry_stations, const int32_t *entry_seconds, int32_t direct_walk_seconds, uint16_t *minutes) {
    every_second_means(1, entry_count, entry_stations, entry_seconds, direct_walk_seconds, minutes);
}
static __attribute__((noinline)) void every_second_means_from_place(int32_t entry_count, const int32_t *entry_stations, const int32_t *entry_seconds, int32_t direct_walk_seconds, uint16_t *minutes) {
    every_second_means(0, entry_count, entry_stations, entry_seconds, direct_walk_seconds, minutes);
}

// The same values for eight tiles at once ("lanes"). Neighbouring tiles share most of their stations (in December 2026 eight
// tiles in a row have 54 entries but only 15 different stations), so every station's pairs are read once for all eight, in one
// merged order, and what differs between the tiles is worked out side by side.
//   To the place:   the pairs in the order of their arrival, which is the same for all tiles. Every tile takes a pair for the
//                   starting seconds that no earlier arrival has served: from "served" on up to the pair's last second.
//   From the place: the pairs from the latest leaving of the place to the earliest. The stretches between two leavings are the
//                   same for all tiles; each tile keeps its earliest arrival so far.
// A sum over one hour stays below 2^32 (3,600 seconds of at most 86,400), so 32 bits are enough.
#define LANES 8
#define GROUP_STATION_LIMIT 256                                     // groups with more different stations are worked out tile by tile
#define FAR_AWAY 0x10000000                                         // the walk from a station that is not in a tile's list
typedef int32_t Lanes __attribute__((vector_size(4 * LANES), aligned(16)));
typedef uint32_t Sums __attribute__((vector_size(4 * LANES), aligned(16)));
#define all_lanes(value) ((Lanes){ 0 } + (value))
#ifdef __clang__
#define smaller(one, other) __builtin_elementwise_min((Lanes)(one), (Lanes)(other))
#define larger(one, other) __builtin_elementwise_max((Lanes)(one), (Lanes)(other))
#else
static inline __attribute__((always_inline)) Lanes smaller(Lanes one, Lanes other) { const Lanes is_less = one < other; return (one & is_less) | (other & ~is_less); }
static inline __attribute__((always_inline)) Lanes larger(Lanes one, Lanes other) { const Lanes is_more = one > other; return (one & is_more) | (other & ~is_more); }
#endif
typedef int32_t HalfLanes __attribute__((vector_size(2 * LANES), aligned(16)));
static inline __attribute__((always_inline)) int any_lane(Lanes mask) {
    const HalfLanes either = __builtin_shufflevector(mask, mask, 0, 1, 2, 3) | __builtin_shufflevector(mask, mask, 4, 5, 6, 7);
#ifdef __wasm_simd128__
    return __builtin_wasm_any_true_v128(either);
#else
    typedef long long Halves __attribute__((vector_size(2 * LANES), aligned(16))); const Halves halves = (Halves)either; return (halves[0] | halves[1]) != 0;
#endif
}
static inline __attribute__((always_inline)) int32_t smallest_lane(const Lanes *blocks, int32_t count) {
    Lanes least = all_lanes(0x7fffffff);
    for (int32_t block = 0; block < count; block++) least = smaller(least, blocks[block]);
    least = smaller(least, __builtin_shufflevector(least, least, 4, 5, 6, 7, 0, 1, 2, 3)); least = smaller(least, __builtin_shufflevector(least, least, 2, 3, 0, 1, 2, 3, 0, 1)); least = smaller(least, __builtin_shufflevector(least, least, 1, 0, 1, 0, 1, 0, 1, 0));
    return least[0];
}
// The sum of min(arrival - second, limit) over the seconds first .. last (at most an hour of them; none when last < first).
static inline __attribute__((always_inline)) Sums stretch_sums(Lanes first, Lanes last, Lanes arrival, Lanes limit) {
    const Lanes from = larger(first, smaller(arrival - limit, last + 1)), count = last - from + 1;
    return (Sums)((from - first) * limit + count * (arrival - from)) - (Sums)(count * (count - 1)) / 2;
}

static inline __attribute__((always_inline)) int group_means(const int32_t to_place, const int32_t *offsets, const int32_t *entry_stations, const int32_t *entry_seconds, const int32_t *direct_walk_seconds, uint16_t *minutes) {
    Lanes walks[GROUP_STATION_LIMIT]; const Pair *pair[GROUP_STATION_LIMIT], *end[GROUP_STATION_LIMIT]; Lanes keys[GROUP_STATION_LIMIT / LANES];
    int32_t stations[GROUP_STATION_LIMIT], count = 0;
    if (++group_mark >= NEVER / GROUP_STATION_LIMIT) { group_mark = 1; for (int32_t station = 0; station < station_count; station++) group_marks[station] = 0; }
    const int32_t mark = group_mark * GROUP_STATION_LIMIT;
    for (int32_t lane = 0; lane < LANES; lane++) for (int32_t entry = offsets[lane]; entry < offsets[lane + 1]; entry++) {
        const int32_t station = entry_stations[entry]; int32_t at = group_marks[station] - mark;
        if (at < 0) { if (count == GROUP_STATION_LIMIT) return 0; at = count++; group_marks[station] = mark + at; stations[at] = station; walks[at] = all_lanes(FAR_AWAY); }
        if (entry_seconds[entry] < walks[at][lane]) walks[at][lane] = entry_seconds[entry];
    }
    Lanes limit; for (int32_t lane = 0; lane < LANES; lane++) limit[lane] = direct_walk_seconds[lane] < CEILING_SECONDS ? direct_walk_seconds[lane] : CEILING_SECONDS;
    // keys: what the merged order goes by (the arrival at the place, or minus the leaving of it) with the position in the lower
    // eight bits, so that the smallest key also says where it stands. A station whose pairs are all read holds KEY_NONE.
#define KEY_NONE 0x7fffffff
#define GROUP_KEY(at) (arrival_of(pair[at]->arrive) * GROUP_STATION_LIMIT + (at))
#define GROUP_NEXT(at) do { keys[(at) / LANES][(at) % LANES] = --pair[at] == end[at] ? KEY_NONE : GROUP_KEY(at); } while (0)
    const int32_t key_blocks = (count + LANES - 1) / LANES;
    for (int32_t block = 0; block < key_blocks; block++) keys[block] = all_lanes(KEY_NONE);
    for (int32_t at = 0; at < count; at++) {
        const StationState *state = &station_states[stations[at]]; if (!state->count) continue;
        end[at] = pairs_of(state) - 1; pair[at] = end[at] + state->count; keys[at / LANES][at % LANES] = GROUP_KEY(at);
    }
    Sums sums[25];                                                  // one hour more than there are, so that a stretch may end at 24:00
    for (int32_t hour = 0; hour < 25; hour++) sums[hour] = (Sums)all_lanes(0);
    if (to_place) {
        // served: the first second not served yet; hour_end: where its hour ends; open: the sum of that hour so far
        Lanes served = all_lanes(0), hour_end = all_lanes(3600); Sums open = (Sums)all_lanes(0); int32_t hour_of[LANES] = { 0 };
        for (;;) {
            const int32_t least = smallest_lane(keys, key_blocks), at = least & (GROUP_STATION_LIMIT - 1); int32_t key = NEVER;
            Lanes last;
            if (least != KEY_NONE) {
                key = least >> 8;
                const Lanes through = smaller(all_lanes(pair[at]->leave + taken_off(pair[at]->arrive)) - walks[at], all_lanes(DAY_SECONDS - 1));
                GROUP_NEXT(at);
                last = larger(through, served - 1);                 // a tile that this pair does not serve gets an empty stretch
                if (!any_lane(last >= served)) continue;
            } else last = all_lanes(DAY_SECONDS - 1);               // no way left: the rest of the day counts as the limit
            // Up to the end of the hour; a tile whose hour is full puts its sum away and goes on in the next.
            for (;;) {
                const Lanes stop_at = smaller(last, hour_end - 1);
                open += stretch_sums(served, stop_at, all_lanes(key), limit);
                served = stop_at + 1;
                const Lanes is_full = served == hour_end;
                if (!any_lane(is_full)) break;
                for (int32_t lane = 0; lane < LANES; lane++) if (is_full[lane]) sums[hour_of[lane]++][lane] = open[lane];
                open &= ~(Sums)is_full; hour_end += is_full & 3600;
                if (!any_lane(last >= served)) break;
            }
            if (!any_lane(served < DAY_SECONDS)) break;
        }
    } else {
        Lanes arrival = all_lanes(NEVER); int32_t last = DAY_SECONDS - 1;     // the seconds after "last" are done
        for (;;) {
            const int32_t least = smallest_lane(keys, key_blocks), at = least & (GROUP_STATION_LIMIT - 1);
            int32_t through = least != KEY_NONE ? -(least >> 8) : -1; if (through < -1) through = -1;
            while (last > through) {                                // the stretch behind this leaving belongs to the arrivals so far
                const int32_t hour = last / 3600, first = through + 1 > hour * 3600 ? through + 1 : hour * 3600;
                sums[hour] += stretch_sums(all_lanes(first), all_lanes(last), arrival, limit);
                last = first - 1;
            }
            if (last < 0) break;
            arrival = smaller(arrival, walks[at] + all_lanes(-pair[at]->leave - taken_off(pair[at]->arrive)));
            GROUP_NEXT(at);
        }
    }
#undef GROUP_NEXT
#undef GROUP_KEY
    // (sum / 3600 + 30) / 60 in one division
    for (int32_t hour = 0; hour < 24; hour++) { const Sums rounded = (sums[hour] + 108000u) / 216000u; for (int32_t lane = 0; lane < LANES; lane++) minutes[24 * lane + hour] = (uint16_t)rounded[lane]; }
    return 1;
}
static __attribute__((noinline)) int group_means_to_place(const int32_t *offsets, const int32_t *entry_stations, const int32_t *entry_seconds, const int32_t *direct, uint16_t *minutes) { return group_means(1, offsets, entry_stations, entry_seconds, direct, minutes); }
static __attribute__((noinline)) int group_means_from_place(const int32_t *offsets, const int32_t *entry_stations, const int32_t *entry_seconds, const int32_t *direct, uint16_t *minutes) { return group_means(0, offsets, entry_stations, entry_seconds, direct, minutes); }

// Boardings at and next to stations where trains take extra time. "extra" is that of the vehicle boarded.
static __attribute__((noinline)) void spread_on_foot(StationState *state, int32_t board_time, int32_t part, int32_t extra, int32_t extra_getting_off, int32_t walk_seconds, int32_t arrival) {
    // Together the change takes both parts and the longer of the walk and the extras; the question adds the extra of getting off.
    // What is taken off for it can be less than nothing: next to a large station the question adds more than the boarding part holds.
    int32_t between = walk_seconds - extra_getting_off; if (between < extra) between = extra;
    if (part + between - walk_seconds < CHANGE_UNIT_LEAST * CHANGE_UNIT_SECONDS) between = CHANGE_UNIT_LEAST * CHANGE_UNIT_SECONDS + walk_seconds - part;
    const int32_t taken = part + between - walk_seconds - CHANGE_UNIT_LEAST * CHANGE_UNIT_SECONDS;      // at most part + extra, 0 or more after the shift
    profile_insert(state, board_time - part - between, pack_arrival(arrival, taken / CHANGE_UNIT_SECONDS + CHANGE_UNIT_LEAST));
}
static __attribute__((noinline)) void spread_to_large_station(int32_t station, int32_t board_time, int32_t part, int32_t extra, int32_t walk_seconds, int32_t arrival) {
    spread_on_foot(&station_states[station], board_time, part, extra, change_parts[station_states[station].change_class][3], walk_seconds, arrival);
    spread_on_foot(&station_states[station_twin[station]], board_time, part, extra, 0, walk_seconds, arrival);
}
static __attribute__((noinline)) void board_at_large_station(int32_t station, int32_t board_time, int32_t part, int32_t extra, int32_t arrival) {
    // The comparison with the last boarding ("boarding") holds among boardings with the same extra only: the station's own
    // state keeps that of the trains, the twin's that of the others.
    StationState *state = &station_states[station], *twin = &station_states[station_twin[station]];
    const int32_t ready = board_time - part - extra, arrive = pack_arrival(arrival, (part + extra) / CHANGE_UNIT_SECONDS);
    Pair *earlier = extra ? &state->boarding : &twin->boarding;
    if (earlier->leave >= ready && earlier->arrive <= arrive) return;
    earlier->leave = ready; earlier->arrive = arrive;
    profile_insert(state, ready, arrive); profile_insert(twin, ready, arrive);
    for (int32_t footpath = footpath_offsets[station]; footpath < footpath_offsets[station + 1]; footpath++) {
        const int32_t neighbour = footpath_targets[footpath];
        if (change_parts[station_states[neighbour].change_class][3]) spread_to_large_station(neighbour, board_time, part, extra, footpath_seconds[footpath], arrival);
        else spread_on_foot(&station_states[neighbour], board_time, part, extra, 0, footpath_seconds[footpath], arrival);
    }
}

static __attribute__((noinline)) void board(StationState *state, int32_t station, int32_t board_time, int32_t mode, int32_t arrival) {
    const int32_t *parts = change_parts[state->change_class], part = parts[mode];
    if (parts[3]) { board_at_large_station(station, board_time, part, mode == MODE_TRAIN ? parts[3] : 0, arrival); return; }
    const int32_t ready = board_time - part, arrive = pack_arrival(arrival, part / CHANGE_UNIT_SECONDS);
    if (state->boarding.leave >= ready && state->boarding.arrive <= arrive) return;
    state->boarding.leave = ready; state->boarding.arrive = arrive;
    profile_insert(state, ready, arrive);
    for (int32_t footpath = footpath_offsets[station]; footpath < footpath_offsets[station + 1]; footpath++) {
        StationState *neighbour = &station_states[footpath_targets[footpath]];
        if (change_parts[neighbour->change_class][3]) spread_to_large_station(footpath_targets[footpath], board_time, part, 0, footpath_seconds[footpath], arrival);
        else profile_insert(neighbour, ready - footpath_seconds[footpath], arrive);
    }
}

// The scan proper, once for each direction so that the compiler can leave out the other direction's branches.
// "To the place" reads every copy from its latest hop to its earliest and always takes the latest of the three.
// "From the place" is the same scan on the time-reversed timetable (TECHNICAL-NOTES 3.5): every copy is read from its
// earliest hop to its latest, the two ends of a hop swap roles, and all times are negated. The reversed hops then come
// in the order of their arrival, not of their departure; the scan stays correct, because a hop only ever needs hops
// that end at least the change time earlier, and those have been read.
static inline __attribute__((always_inline)) void scan_hops(const int32_t reversed) {
    const int32_t step = reversed ? -1 : 1, sign = reversed ? -1 : 1, least_part = least_change_part;
    int32_t cursor[3], stop[3], key[3];
    for (int32_t day = 0; day < 3; day++) {
        const DayCopy *copy = &day_copies[day];
        cursor[day] = reversed ? copy->end - 1 : copy->first; stop[day] = reversed ? copy->first - 1 : copy->end;
        key[day] = cursor[day] != stop[day] ? sign * (hop_departure_second(copy->hops, cursor[day]) + copy->shift) : EXHAUSTED;
    }
    for (;;) {
        // The copy whose next hop is the latest; among equals tomorrow goes before today and today before yesterday.
        // The copy is then read on for as long as it would be chosen again: while its hops are not below "threshold".
        int32_t day, threshold;
        if (key[TOMORROW] >= key[TODAY]) { day = TOMORROW; threshold = key[TODAY]; } else { day = TODAY; threshold = key[TOMORROW] + 1; }
        if (key[YESTERDAY] > key[day]) { threshold = key[day] + 1; day = YESTERDAY; } else if (key[YESTERDAY] > threshold) threshold = key[YESTERDAY];
        if (key[day] == EXHAUSTED) break;
        const DayCopy *copy = &day_copies[day];
        const uint32_t *hops = copy->hops; int32_t *seats = copy->seats; const uint8_t *trip_modes = copy->table->trip_modes; const int32_t shift = copy->shift, stop_at = stop[day];
        int32_t position = cursor[day];
        for (;;) {
            const uint32_t *hop = hops + 3 * (size_t)position;
            const uint32_t word0 = hop[0], word1 = hop[1], word2 = hop[2];
            const int32_t departure_seconds = (int32_t)(word2 & EIGHTEEN_BITS) + shift;
            if (sign * departure_seconds < threshold) break;                                             // another copy comes first
            int32_t ride = (int32_t)((word0 >> 20) | ((word2 >> 31) << 12));
            if (ride == LONG_RIDE_MARK) ride = long_ride_of(copy->table, position);
            const int32_t trip = (int32_t)((word1 >> 22) | (((word2 >> 18) & 0x1FFF) << 10));
            const int32_t arrival_seconds = departure_seconds + ride;
            int32_t board_station, alight_station, board_time, alight_time, may_board, may_alight;       // in the time of the scan
            if (!reversed) {
                board_station = (int32_t)(word0 & TWENTY_BITS); alight_station = (int32_t)(word1 & TWENTY_BITS);
                board_time = departure_seconds; alight_time = arrival_seconds;
                may_board = (int32_t)((word1 >> 20) & 1); may_alight = (int32_t)((word1 >> 21) & 1);
            } else {
                board_station = (int32_t)(word1 & TWENTY_BITS); alight_station = (int32_t)(word0 & TWENTY_BITS);
                board_time = -arrival_seconds; alight_time = -departure_seconds;
                may_board = (int32_t)((word1 >> 21) & 1); may_alight = (int32_t)((word1 >> 20) & 1);
            }
            int32_t best = seats[trip];                                                                  // stay seated
            if (may_alight) {
                if (walk_marks[alight_station >> 5] >> (alight_station & 31) & 1) {                      // get off and walk to the place
                    int32_t walked = alight_time + walk_to_place[alight_station];
                    // From the place: "walked" is minus the second of leaving the place. Every question to the result
                    // asks for the earliest arrival when leaving at some moment of today or later, so all ways of leaving
                    // after today's last second answer the same questions; they count as leaving at 24:00. Of these, a
                    // station then keeps only the one that arrives first, instead of one pair per departure of tomorrow.
                    if (reversed && walked < -DAY_SECONDS) walked = -DAY_SECONDS;
                    if (walked < best) best = walked;
                }
                // Get off and change. Asked first with the shortest getting off there is: mostly that is no better than staying,
                // and neither the kind of vehicle nor the station's change times have to be looked up.
                const StationState *state = &station_states[alight_station];
                if (arrival_of(state->newest.arrive) < best && profile_evaluate(state, alight_time + least_part) < best) {
                    const int32_t mode = trip_modes[trip], *parts = change_parts[state->change_class]; int32_t ready = alight_time + parts[mode];
                    if (parts[3]) { if (mode == MODE_TRAIN) ready += parts[3]; else state = &station_states[station_twin[alight_station]]; }
                    const int32_t change = profile_evaluate(state, ready);
                    if (change < best) best = change;
                }
            }
            if (best != NEVER) {
                seats[trip] = best;
                if (may_board) {
                    // The last boarding here beats this one when it left late enough even for the shortest boarding part and arrives
                    // no later: then it does so as a first boarding too, because at least that part was taken off it.
                    StationState *state = &station_states[board_station];
                    if (!(state->boarding.leave >= board_time - least_part && state->boarding.arrive <= best * (1 << CHANGE_UNIT_BITS) + (1 << CHANGE_UNIT_BITS) - 1))
                        board(state, board_station, board_time, trip_modes[trip], best);
                }
            }
            position += step;
            if (position == stop_at) break;
        }
        cursor[day] = position;
        key[day] = position != stop_at ? sign * (hop_departure_second(hops, position) + shift) : EXHAUSTED;
    }
}
static __attribute__((noinline)) void scan_hops_to_place(void) { scan_hops(0); }
static __attribute__((noinline)) void scan_hops_from_place(void) { scan_hops(1); }

// One calculation. direction: 0 = to the place, 1 = from the place.
// The place is its access list: stations with walking seconds. With extend_by_footpaths, each footpath neighbour of an access
// station joins the list with the walking seconds through that station; this makes the two directions mirror images of each other.
// Returns the number of stations in the place's list, -1 when memory ran out, -2 when the setup is incomplete.
// Afterwards and until the next scan: hourly(), earliest_arrival(), evaluate_tiles(), profile_length(), profile_data().
EXPORT(scan) int32_t scan(int32_t direction, int32_t access_count, const int32_t *access_stations, const int32_t *access_seconds, int32_t extend_by_footpaths) {
    if (!days_chosen || station_count == 0 || (direction != DIRECTION_TO_PLACE && direction != DIRECTION_FROM_PLACE)) return -2;
    out_of_memory = 0; scan_direction = direction; hourly_minutes_ready = 0;
    // every scan starts with empty profile memory, so that memory use does not creep up from place to place
    if (!profile_memory_start) profile_memory_start = heap_top;
    discard_profiles();
    for (int32_t station = 0; station < station_count; station++) walk_to_place[station] = NEVER;
    for (int32_t word = 0; word < (station_count + 31) / 32; word++) walk_marks[word] = 0;
    for (int32_t day = 0; day < 3; day++) for (int32_t trip = 0; trip < day_copies[day].trip_count; trip++) day_copies[day].seats[trip] = NEVER;
    for (int32_t index = 0; index < access_count; index++) {
        int32_t station = access_stations[index], seconds = access_seconds[index];
        if (station < 0 || station >= station_count || seconds < 0) return -2;
        if (seconds < walk_to_place[station]) walk_to_place[station] = seconds;
        if (extend_by_footpaths) for (int32_t footpath = footpath_offsets[station]; footpath < footpath_offsets[station + 1]; footpath++) {
            int32_t neighbour = footpath_targets[footpath];
            if (seconds + footpath_seconds[footpath] < walk_to_place[neighbour]) walk_to_place[neighbour] = seconds + footpath_seconds[footpath];
        }
    }
    int32_t access_total = 0;
    for (int32_t station = 0; station < station_count; station++) if (walk_to_place[station] != NEVER) { walk_marks[station >> 5] |= (uint32_t)1 << (station & 31); access_total++; }

    if (direction == DIRECTION_TO_PLACE) scan_hops_to_place(); else scan_hops_from_place();

    int32_t total_pairs = 0;
    for (int32_t station = 0; station < station_count; station++) total_pairs += station_states[station].count;
    last_access_stations = access_total; last_profile_pairs = total_pairs;
    return out_of_memory ? -1 : access_total;
}

// ---------------------------------------------------------------------------------------------------------------------
// Results of the last scan

// Per station 24 values: mean travel minutes by the hour of leaving (the station for "to the place", the place for "from the place").
// The values are worked out at the first call after a scan (the website never asks for them: it reads tiles).
static void prepare_hourly_minutes(void) {
    if (hourly_minutes_ready) return;
    int32_t travel_seconds[SAMPLES_PER_DAY];
    for (int32_t station = 0; station < station_count; station++) {
        for (int32_t sample = 0; sample < SAMPLES_PER_DAY; sample++) travel_seconds[sample] = walk_to_place[station];   // a station of the place's list: walk
        sample_through_station(station, 0, travel_seconds);
        hourly_means(travel_seconds, hourly_minutes + (size_t)station * 24);
    }
    hourly_minutes_ready = 1;
}
EXPORT(hourly) const uint16_t *hourly(void) { prepare_hourly_minutes(); return hourly_minutes; }
EXPORT(profile_pairs) int32_t profile_pairs(void) { return last_profile_pairs; }

// The profile of one station as the scan keeps it: profile_length pairs of two 32-bit numbers each.
//   To the place:   (at the station at the latest, arrival at the place), with the boarding part of the change taken off the first.
//   From the place: (-(arrival at the station) - part of the change, -(leaving the place at the latest)).
// The second number is packed: see Pair.
EXPORT(profile_length) int32_t profile_length(int32_t station) { return station >= 0 && station < station_count ? station_states[station].count : 0; }
EXPORT(profile_data) const int32_t *profile_data(int32_t station) { return station >= 0 && station < station_count && station_states[station].count ? (const int32_t *)pairs_of(&station_states[station]) : 0; }

// The exact arrival second for one station and one moment (seconds of today, 0 to 86399), or NEVER (0x3fffffff). Not capped.
//   To the place:   arrival at the place when standing at the station at that moment.
//   From the place: arrival at the station when leaving the place at that moment.
EXPORT(earliest_arrival) int32_t earliest_arrival(int32_t station, int32_t moment) {
    if (station < 0 || station >= station_count) return NEVER;
    const StationState *profile = &station_states[station]; const Pair *pairs = pairs_of(profile); int32_t best = NEVER;
    if (walk_to_place[station] != NEVER) best = moment + walk_to_place[station];
    if (scan_direction == DIRECTION_TO_PLACE) {
        for (int32_t index = (int32_t)profile->count - 1; index >= 0; index--)
            if (pairs[index].leave + taken_off(pairs[index].arrive) >= moment) { if (arrival_of(pairs[index].arrive) < best) best = arrival_of(pairs[index].arrive); break; }
    } else {
        int32_t index = 0;
        while (index < profile->count && -arrival_of(pairs[index].arrive) < moment) index++;
        if (index < profile->count) { const int32_t arrival = true_arrival(pairs, index, (int32_t)profile->count); if (arrival < best) best = arrival; }
    }
    return best;
}

// Door-to-door hourly values for many tiles after one scan (TECHNICAL-NOTES 3.7).
// Tile number t has the access list access_stations/access_seconds[access_offsets[t] .. access_offsets[t+1]) and
// direct_walk_seconds[t] for walking all the way between the tile and the place (NEVER = 0x3fffffff if not wanted).
// method 0, exact: at each starting second the smallest of the direct walk and, per access station, the trip through it;
//   per hour the mean over its 3,600 seconds (every_second_means).
// method 1, shortcut: per hour the smallest of the direct walk and (walking minutes + the station's hourly value, which
//   is the mean of 12 sampling moments, see hourly).
// Writes 24 minutes values per tile to minutes_out. 1440 means no usable connection.
EXPORT(evaluate_tiles) void evaluate_tiles(int32_t tile_count, const int32_t *access_offsets, const int32_t *access_stations, const int32_t *access_seconds,
                                            const int32_t *direct_walk_seconds, int32_t method, uint16_t *minutes_out) {
    for (int32_t tile = 0; tile < tile_count; tile++) {
        if (method == 0 && tile + LANES <= tile_count) {
            uint16_t *out = minutes_out + (size_t)tile * 24;
            if (scan_direction == DIRECTION_TO_PLACE ? group_means_to_place(access_offsets + tile, access_stations, access_seconds, direct_walk_seconds + tile, out)
                                                     : group_means_from_place(access_offsets + tile, access_stations, access_seconds, direct_walk_seconds + tile, out)) { tile += LANES - 1; continue; }
        }
        uint16_t *minutes = minutes_out + (size_t)tile * 24; int32_t direct = direct_walk_seconds[tile];
        if (method == 0) {
            const int32_t first = access_offsets[tile], count = access_offsets[tile + 1] - first;
            if (scan_direction == DIRECTION_TO_PLACE) every_second_means_to_place(count, access_stations + first, access_seconds + first, direct, minutes);
            else every_second_means_from_place(count, access_stations + first, access_seconds + first, direct, minutes);
        } else {
            prepare_hourly_minutes();
            int32_t direct_minutes = direct >= CEILING_SECONDS ? 1440 : (direct + 30) / 60;
            for (int32_t hour = 0; hour < 24; hour++) {
                int32_t best = direct_minutes;
                for (int32_t index = access_offsets[tile]; index < access_offsets[tile + 1]; index++) {
                    int32_t through = (access_seconds[index] + 30) / 60 + hourly_minutes[(size_t)access_stations[index] * 24 + hour];
                    if (through < best) best = through;
                }
                minutes[hour] = (uint16_t)(best > 1440 ? 1440 : best);
            }
        }
    }
}
