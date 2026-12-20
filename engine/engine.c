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
//   set_sample_stride      optional, at any time: a faster and coarser tile step (the default is exact)
//   set_hourly_mean_of_every_second   optional, at any time: the tile step without sampling moments (the default is 12 per hour)
//   set_footpath_changes_until   optional: a faster and coarser search "to the place" (the default is exact)
// All numbers handed over are 32-bit little-endian integers unless a function says otherwise. Pointers come from allocate.
// Negative results: -1 no memory left, -2 wrong call or wrong order of calls, -3 the streams of a day do not fit together,
// -4 a station number or a time in the streams is out of range.
// Limits of the hop table: 1,048,576 stations, 1,048,576 trips per service day, departures before 72:49:04.
// Rides of 65,535 s or longer are kept in a short list next to the table (at most 64 per service day).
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
#define CHANGE_SLACK_SECONDS 120
#define DAY_SECONDS 86400
#define CEILING_SECONDS (24 * 3600)
#ifndef SAMPLES_PER_HOUR                    // can be set when compiling, for reference runs with a denser grid (a divisor of 3600)
#define SAMPLES_PER_HOUR 12
#endif
#define SAMPLE_STEP_SECONDS (3600 / SAMPLES_PER_HOUR)
#define SAMPLES_PER_DAY (24 * SAMPLES_PER_HOUR)
// A setting that trades exactness for speed in the tile step; the default is exact (TECHNICAL-NOTES 3.6).
// With a stride of 2, 3, 4, 6 or 12 an hour has 6, 4, 3, 2 or 1 sampling moments instead of 12, and the hourly value is the
// mean over those. The moments are moved later by sample_offset seconds, so that they lie around the same middle of the
// hour (minute 27.5) as the twelve: minutes 2.5, 12.5, ... for a stride of 2. Without that, the fewer moments would lie
// earlier on average and every wait for a departure would come out longer. The travel time at each moment stays exact;
// the mean gets coarser, in no particular direction.
static int32_t sample_stride = 1, sample_offset = 0;
#define EIGHTEEN_BITS 0x3FFFFu
#define TWENTY_BITS 0xFFFFFu
#define CLOCK_LIMIT 262144               /* departure seconds are stored in 18 bits */
#define STATION_LIMIT 1048576            /* station numbers are stored in 20 bits */
#define TRIP_LIMIT 1048576               /* trip numbers are stored in 20 bits */
#define TABLE_LIMIT 8
#define LONG_RIDE_MARK 0xFFFF             /* in the ride field of a hop: the true ride is in the table's list of long rides */
#define LONG_RIDE_LIMIT 64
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

typedef struct { int32_t leave, arrive; } Pair;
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
typedef struct { Pair newest, second, boarding; uint32_t count : 26, room : 6; uint32_t block; } StationState;
#define PAIR_LIMIT ((1 << 26) - 1)       /* pairs in one profile; far more than a timetable can produce */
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
    if (state->newest.leave >= time) return state->newest.arrive;
    if (state->second.leave >= time) return state->second.arrive;
    if (state->count <= 2) return NEVER;
    int32_t index = (int32_t)state->count - 3; const Pair *pairs = pairs_of(state);
    while (index >= 0 && pairs[index].leave < time) index--;
    return index >= 0 ? pairs[index].arrive : NEVER;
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
static inline void profile_insert(int32_t station, int32_t leave, int32_t arrive) {
    StationState *state = &station_states[station];
    if (state->newest.leave >= leave && state->newest.arrive <= arrive) return;       // beaten by the newest pair: the usual case
    // The other usual case: the pair leaves earlier and arrives sooner than all others and the block has room for it.
    const uint32_t count = state->count;
    if (leave < state->newest.leave && count >> state->room == 0) {
        Pair *pairs = pairs_of(state); pairs[count].leave = leave; pairs[count].arrive = arrive;
        state->second = state->newest; state->newest.leave = leave; state->newest.arrive = arrive; state->count = count + 1;
        return;
    }
    // Third: the pair belongs between the newest pair and the second. This is what spreading along footpaths produces all
    // the time, because the walk shifts the leaving time by a little. The record says everything about the two pairs
    // involved, so the list is written to without being read (reading it would mean waiting for far-away memory).
    if (leave >= state->newest.leave && (count == 1 || (count > 1 && leave < state->second.leave))) {
        if (count > 1 && state->second.arrive <= arrive) return;                      // beaten by the second pair
        Pair *pairs = pairs_of(state);
        if (state->newest.arrive >= arrive) {                                         // takes the place of the newest pair, which it beats
            pairs[count - 1].leave = leave; pairs[count - 1].arrive = arrive;
            state->newest.leave = leave; state->newest.arrive = arrive;
            return;
        }
        if (count >> state->room == 0) {                                              // goes in front of the newest pair
            pairs[count] = state->newest; pairs[count - 1].leave = leave; pairs[count - 1].arrive = arrive;
            state->second.leave = leave; state->second.arrive = arrive; state->count = count + 1;
            return;
        }
    }
    profile_insert_anywhere(state, leave, arrive);
}

// ---------------------------------------------------------------------------------------------------------------------
// Stations and footpaths

static int32_t station_count = 0;
static const int32_t *footpath_offsets, *footpath_targets, *footpath_seconds;
static int32_t *walk_to_place; static uint16_t *hourly_minutes;
static uint32_t *walk_marks;              // one bit per station: set when the station is in the place's list (walk_to_place is not NEVER)
static int32_t hourly_minutes_ready = 0;  // the hourly values per station are worked out when they are first asked for

static void empty_station_states(void) {
    for (int32_t station = 0; station < station_count; station++) {
        StationState *state = &station_states[station];
        state->newest = NO_PAIR; state->second = NO_PAIR; state->boarding = NO_PAIR; state->count = 0; state->room = 0; state->block = 0;
    }
}

// Footpaths: for station s, the neighbours are targets[offsets[s] .. offsets[s+1]) with their walking seconds.
// They must be the same in both directions. The three arrays stay in use; do not release them.
EXPORT(set_stations) int32_t set_stations(int32_t stations, const int32_t *offsets, const int32_t *targets, const int32_t *seconds) {
    if (stations <= 0 || stations > STATION_LIMIT) return -2;
    station_count = stations; footpath_offsets = offsets; footpath_targets = targets; footpath_seconds = seconds;
    station_states = (StationState *)allocate_for_engine(sizeof(StationState) * (size_t)stations);
    walk_to_place = (int32_t *)allocate_for_engine(sizeof(int32_t) * (size_t)stations);
    walk_marks = (uint32_t *)allocate_for_engine(sizeof(uint32_t) * (((size_t)stations + 31) / 32));
    hourly_minutes = (uint16_t *)allocate_for_engine(sizeof(uint16_t) * 24 * (size_t)stations);
    if (!station_states || !walk_to_place || !walk_marks || !hourly_minutes) return -1;
#ifndef __wasm__
    block_base = arena_start;
#endif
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
//   word 2: departure second of the service day (18 bits) | trip number, high 10 bits | ride seconds, high 4 bits

typedef struct {
    uint32_t *hops; int32_t hop_count, trip_count, hop_capacity;
    int32_t long_ride_count, long_ride_position[LONG_RIDE_LIMIT], long_ride_seconds[LONG_RIDE_LIMIT];   // hops whose ride does not fit into 16 bits
} Table;
static Table tables[TABLE_LIMIT]; static int32_t table_count = 0;

static inline int32_t hop_departure_second(const uint32_t *hops, int32_t index) { return (int32_t)(hops[3 * (size_t)index + 2] & EIGHTEEN_BITS); }

// Step 1 of loading a service day: reserves room for its hops. Returns the table number, or a negative number.
// After this call, put the day's streams into blocks from allocate() and call finish_table.
// Loading a table after a scan discards the results of that scan.
EXPORT(begin_table) int32_t begin_table(int32_t trips, int32_t hops) {
    if (table_count >= TABLE_LIMIT || trips < 0 || trips > TRIP_LIMIT || hops < 0) return -2;
    discard_profiles();
    Table *table = &tables[table_count];
    table->hops = (uint32_t *)allocate_for_engine(12 * (size_t)hops);
    if (!table->hops) return -1;
    table->hop_capacity = hops; table->hop_count = 0; table->trip_count = trips; table->long_ride_count = 0;
    return table_count++;
}

// Step 2: builds the sorted hop table from the streams of prep (the layout of starter/prep/build_service_day.py):
//   per trip: first station, start second, number of hops;
//   per hop, trip after trip: arrival station, ride seconds, dwell seconds before the hop (unused for a trip's first hop),
//   flags (1 = may board at the departure station, 2 = may alight at the arrival station);
//   mismatches: hops whose departure station is not the previous arrival station, ascending, with that station;
//   long rides and long dwells: hops (ascending) whose ride or dwell stream holds 65535, with the true seconds.
// Only hops leaving at earliest_departure or later and before departure_limit (seconds of the service day) are kept.
// Then gives back the streams, if they are the only blocks taken since begin_table. Returns the number of hops kept, or a negative number.
EXPORT(finish_table) int32_t finish_table(int32_t table_number, const int32_t *trip_first_station, const int32_t *trip_start_time, const uint16_t *trip_hops,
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

    for (int32_t second = 0; second < CLOCK_LIMIT; second++) position_of_second[second] = 0;

    int32_t hop = 0, long_ride = 0, long_dwell = 0;               // pass 1: how many kept hops leave in each second
    for (int32_t trip = 0; trip < table->trip_count; trip++) {
        int32_t clock = trip_start_time[trip];
        for (int32_t step = 0, steps = trip_hops[trip]; step < steps; step++, hop++) {
            if (hop >= table->hop_capacity) return -3;
            int32_t ride = hop_ride[hop], dwell = hop_dwell[hop];
            if (ride == LONG_RIDE_MARK) {
                while (long_ride < long_ride_count && long_ride_hop[long_ride] < hop) long_ride++;
                if (long_ride >= long_ride_count || long_ride_hop[long_ride] != hop || long_ride_seconds[long_ride] < LONG_RIDE_MARK) return -3;
            }
            if (dwell == LONG_RIDE_MARK) {
                while (long_dwell < long_dwell_count && long_dwell_hop[long_dwell] < hop) long_dwell++;
                if (long_dwell >= long_dwell_count || long_dwell_hop[long_dwell] != hop || long_dwell_seconds[long_dwell] < 0) return -3;
                dwell = long_dwell_seconds[long_dwell];
            }
            if (ride == LONG_RIDE_MARK) ride = long_ride_seconds[long_ride];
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
            if (dwell == LONG_RIDE_MARK) { while (long_dwell_hop[long_dwell] < hop) long_dwell++; dwell = long_dwell_seconds[long_dwell]; }   // pass 1 has checked the lists
            if (true_ride == LONG_RIDE_MARK) { while (long_ride_hop[long_ride] < hop) long_ride++; true_ride = long_ride_seconds[long_ride]; }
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
                words[base + 2] = (uint32_t)clock | trip_high | ((ride >> 12) << 28);
            }
            clock += true_ride;
            departure_station = arrival_station;
        }
    }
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

// The true ride of a hop whose ride field holds the mark. Such hops are rare (one in the four service days of December 2026).
static int32_t long_ride_of(const Table *table, int32_t position) {
    for (int32_t index = 0; index < table->long_ride_count; index++) if (table->long_ride_position[index] == position) return table->long_ride_seconds[index];
    return LONG_RIDE_MARK;
}

// ---------------------------------------------------------------------------------------------------------------------
// The scan

static int32_t scan_direction = DIRECTION_TO_PLACE;
// An approximation that is off by default (set_footpath_changes_until), for "to the place" only: from this second on,
// counted from today's midnight, a boarding is no longer spread to the footpath neighbours of its station, so a change
// after that second works only within one station. Meant for a second well inside tomorrow: whoever is still under way
// then left the day before and has been travelling or waiting for many hours. Such journeys come out longer or lose
// their connection, never shorter. "From the place" keeps all footpaths: there the spreading also carries the last walk
// to the tiles, and that direction is the faster one anyway.
static int32_t footpath_changes_until = NEVER;
static int32_t last_access_stations = 0, last_profile_pairs = 0;

// The travel seconds from a starting point to its end for each of the day's 288 sampling moments, through one station:
// keeps the smaller of what is already in travel_seconds and the trip through this station.
//   To the place:   the starting point is walk_seconds away from the station; the first boarding needs no change slack.
//   From the place: the end is walk_seconds behind the station; the moment is the time of leaving the place.
static inline __attribute__((always_inline)) void sample_through_station_with(const int32_t stride, const int32_t offset, int32_t station, int32_t walk_seconds, int32_t *travel_seconds) {
    const StationState *profile = &station_states[station]; const Pair *pairs = pairs_of(profile); const int32_t count = (int32_t)profile->count;
    // Pair after pair, each for the run of moments it serves, so that the work per moment is one comparison.
    // Only the moments at multiples of the stride are worked out; the others are never read.
    int32_t sample = 0;
    if (scan_direction == DIRECTION_TO_PLACE) {                   // a pair serves the moments up to "leave" minus the walk, without the slack
        for (int32_t index = count - 1; index >= 0 && sample < SAMPLES_PER_DAY; index--) {
            const int32_t last_moment = pairs[index].leave - walk_seconds + CHANGE_SLACK_SECONDS;      // sample numbers stand for moments "offset" later
            if (last_moment < sample * SAMPLE_STEP_SECONDS + offset) continue;
            int32_t last = (last_moment - offset) / SAMPLE_STEP_SECONDS; if (last > SAMPLES_PER_DAY - 1) last = SAMPLES_PER_DAY - 1;
            for (int32_t travel = pairs[index].arrive - sample * SAMPLE_STEP_SECONDS - offset; sample <= last; sample += stride, travel -= stride * SAMPLE_STEP_SECONDS)
                if (travel < travel_seconds[sample]) travel_seconds[sample] = travel;
        }
    } else {                                                      // pairs hold (-(arrival at the station) - slack, -(leaving the place))
        for (int32_t index = 0; index < count && sample < SAMPLES_PER_DAY; index++) {
            const int32_t last_moment = -pairs[index].arrive;     // the pair serves the moments up to its leaving of the place
            if (last_moment < sample * SAMPLE_STEP_SECONDS + offset) continue;
            int32_t last = (last_moment - offset) / SAMPLE_STEP_SECONDS; if (last > SAMPLES_PER_DAY - 1) last = SAMPLES_PER_DAY - 1;
            for (int32_t travel = -pairs[index].leave - CHANGE_SLACK_SECONDS + walk_seconds - sample * SAMPLE_STEP_SECONDS - offset; sample <= last; sample += stride, travel -= stride * SAMPLE_STEP_SECONDS)
                if (travel < travel_seconds[sample]) travel_seconds[sample] = travel;
        }
    }
}
// The usual case, all sampling moments, has its own copy with the stride and the offset as fixed numbers: with them as
// variables the tile step took a fifth longer.
static void sample_through_station(int32_t station, int32_t walk_seconds, int32_t *travel_seconds) {
    if (sample_stride == 1) sample_through_station_with(1, 0, station, walk_seconds, travel_seconds);
    else sample_through_station_with(sample_stride, sample_offset, station, walk_seconds, travel_seconds);
}
// Hourly values (TECHNICAL-NOTES 3.6): the mean of the 12 samples of each hour, each capped at 24 hours, in whole minutes.
static inline __attribute__((always_inline)) void hourly_means_with(const int32_t stride, const int32_t *travel_seconds, uint16_t *minutes) {
    for (int32_t hour = 0; hour < 24; hour++) {
        int32_t sum = 0;
        for (int32_t sample = 0; sample < SAMPLES_PER_HOUR; sample += stride) {
            int32_t travel = travel_seconds[hour * SAMPLES_PER_HOUR + sample];
            sum += travel > CEILING_SECONDS ? CEILING_SECONDS : travel;
        }
        minutes[hour] = (uint16_t)((sum / (SAMPLES_PER_HOUR / stride) + 30) / 60);
    }
}
static void hourly_means(const int32_t *travel_seconds, uint16_t *minutes) {
    if (sample_stride == 1) hourly_means_with(1, travel_seconds, minutes); else hourly_means_with(sample_stride, travel_seconds, minutes);
}
// Fills the sampling moments in use with one value.
static void fill_samples(int32_t *travel_seconds, int32_t value) {
    if (sample_stride == 1) for (int32_t sample = 0; sample < SAMPLES_PER_DAY; sample++) travel_seconds[sample] = value;
    else for (int32_t sample = 0; sample < SAMPLES_PER_DAY; sample += sample_stride) travel_seconds[sample] = value;
}

// The hourly values of one tile without sampling (set_hourly_mean_of_every_second): the mean of the travel time over all
// 3,600 starting seconds of each hour, each capped at 24 hours and at the direct walk, in whole minutes. This is what
// hourly_means would give with 3,600 sampling moments per hour, worked out without visiting the seconds:
// through one station the arrival is a step function of the starting second (the pair that serves it), so the tile's
// earliest arrival over its stations is one too, and between two steps the travel time falls by one second per second.
// The sum over such a stretch is an arithmetic series. The work grows with the pairs of the tile's stations.
// A grid of sampling moments lands up to half its step beside this mean, depending on where the departures lie
// relative to the grid; this mean has no grid.
typedef struct { const Pair *pair, *end; int32_t through, arrival, walk_seconds; } StationCursor;   // through: the last starting second the pair serves
#define CURSOR_LIMIT 1024                                          // a tile has at most 40 stations in the data of December 2026; more than this are left out
static inline __attribute__((always_inline)) void every_second_means(const int32_t to_place, int32_t entry_count, const int32_t *entry_stations, const int32_t *entry_seconds, int32_t direct_walk_seconds, uint16_t *minutes) {
    StationCursor cursors[CURSOR_LIMIT]; int32_t cursor_count = 0;
    const int32_t step = to_place ? -1 : 1;                        // "to": the pairs that leave later are nearer the start of the list
#define CURSOR_READ(cursor) do { if (to_place) { (cursor)->through = (cursor)->pair->leave - (cursor)->walk_seconds + CHANGE_SLACK_SECONDS; (cursor)->arrival = (cursor)->pair->arrive; } \
                                 else { (cursor)->through = -(cursor)->pair->arrive; (cursor)->arrival = -(cursor)->pair->leave - CHANGE_SLACK_SECONDS + (cursor)->walk_seconds; } } while (0)
    for (int32_t entry = 0; entry < entry_count && cursor_count < CURSOR_LIMIT; entry++) {
        const StationState *profile = &station_states[entry_stations[entry]]; const Pair *pairs = pairs_of(profile); const int32_t count = (int32_t)profile->count;
        if (count == 0) continue;
        StationCursor *cursor = &cursors[cursor_count];
        cursor->walk_seconds = entry_seconds[entry];
        if (to_place) { cursor->pair = pairs + count - 1; cursor->end = pairs - 1; } else { cursor->pair = pairs; cursor->end = pairs + count; }
        for (;;) { CURSOR_READ(cursor); if (cursor->through >= 0) { cursor_count++; break; } cursor->pair += step; if (cursor->pair == cursor->end) break; }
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
            for (int32_t index = 0; index < cursor_count; index++) {
                StationCursor *cursor = &cursors[index];
                if (cursor->through < second) {                    // its pair's turn is over: on to the first pair that can still be reached
                    for (;;) {
                        cursor->pair += step;
                        if (cursor->pair == cursor->end) break;
                        CURSOR_READ(cursor);
                        if (cursor->through >= second) break;
                    }
                    if (cursor->pair == cursor->end) { cursors[index--] = cursors[--cursor_count]; continue; }
                }
                if (cursor->arrival < arrival || (cursor->arrival == arrival && cursor->through > through)) { arrival = cursor->arrival; through = cursor->through; }
            }
            if (cursor_count && through < last) last = through;
            // starting seconds before "arrival - limit" count as the limit; from there on as arrival - second
            const long long seconds_here = (long long)last - second + 1, first_on_the_line = (long long)arrival - limit;
            if (first_on_the_line > last) sum += seconds_here * limit;
            else {
                const long long from = first_on_the_line > second ? first_on_the_line : second, on_the_line = last - from + 1;
                sum += (from - second) * limit + on_the_line * arrival - (from + last) * on_the_line / 2;
            }
            second = last + 1;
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

// The scan proper, once for each direction so that the compiler can leave out the other direction's branches.
// "To the place" reads every copy from its latest hop to its earliest and always takes the latest of the three.
// "From the place" is the same scan on the time-reversed timetable (TECHNICAL-NOTES 3.5): every copy is read from its
// earliest hop to its latest, the two ends of a hop swap roles, and all times are negated. The reversed hops then come
// in the order of their arrival, not of their departure; the scan stays correct, because a hop only ever needs hops
// that end at least the change slack earlier, and those have been read.
static inline __attribute__((always_inline)) void scan_hops(const int32_t reversed) {
    const int32_t step = reversed ? -1 : 1, sign = reversed ? -1 : 1;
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
        const uint32_t *hops = copy->hops; int32_t *seats = copy->seats; const int32_t shift = copy->shift, stop_at = stop[day];
        int32_t position = cursor[day];
        for (;;) {
            const uint32_t *hop = hops + 3 * (size_t)position;
            const uint32_t word0 = hop[0], word1 = hop[1], word2 = hop[2];
            const int32_t departure_seconds = (int32_t)(word2 & EIGHTEEN_BITS) + shift;
            if (sign * departure_seconds < threshold) break;                                             // another copy comes first
            int32_t ride = (int32_t)((word0 >> 20) | ((word2 >> 28) << 12));
            if (ride == LONG_RIDE_MARK) ride = long_ride_of(copy->table, position);
            const int32_t trip = (int32_t)((word1 >> 22) | (((word2 >> 18) & 0x3FF) << 10));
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
                const int32_t change = profile_evaluate(&station_states[alight_station], alight_time);   // get off and change
                if (change < best) best = change;
            }
            if (best != NEVER) {
                seats[trip] = best;
                if (may_board) {
                    const int32_t ready = board_time - CHANGE_SLACK_SECONDS;
                    Pair *earlier = &station_states[board_station].boarding;
                    if (!(earlier->leave >= ready && earlier->arrive <= best)) {
                        earlier->leave = ready; earlier->arrive = best;
                        profile_insert(board_station, ready, best);
                        if (reversed || board_time < footpath_changes_until) for (int32_t footpath = footpath_offsets[board_station]; footpath < footpath_offsets[board_station + 1]; footpath++)
                            profile_insert(footpath_targets[footpath], ready - footpath_seconds[footpath], best);
                    }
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

// Sets how many sampling moments an hour has for the hourly values: stride 1 = 12 (exact, the default); 2, 3, 4, 6, 12 =
// 6, 4, 3, 2, 1 moments, moved to lie around the same middle of the hour. Applies to evaluate_tiles and hourly from the next call on. Returns 0, or -2 for
// another number.
// Approximation for "to the place", see footpath_changes_until. second: for example 129600 = tomorrow 12:00; 0 = off (the
// default). Applies from the next scan on. Returns 0.
EXPORT(set_footpath_changes_until) int32_t set_footpath_changes_until(int32_t second) {
    footpath_changes_until = second <= 0 ? NEVER : second;
    return 0;
}
// Chooses how evaluate_tiles (the exact rule, method 0) forms the hourly values: 0 = from the sampling moments (the
// default), 1 = the mean over every second of the hour, without sampling (every_second_means). hourly() and method 1 keep
// the sampling moments. Returns 0.
#ifndef MEAN_OF_EVERY_SECOND_AT_START       // can be set to 1 when compiling, to time that method on the unchanged website
#define MEAN_OF_EVERY_SECOND_AT_START 0
#endif
static int32_t mean_of_every_second = MEAN_OF_EVERY_SECOND_AT_START;
EXPORT(set_hourly_mean_of_every_second) int32_t set_hourly_mean_of_every_second(int32_t on) { mean_of_every_second = on != 0; return 0; }
EXPORT(set_sample_stride) int32_t set_sample_stride(int32_t stride) {
    if (stride < 1 || stride > SAMPLES_PER_HOUR || SAMPLES_PER_HOUR % stride != 0) return -2;
    sample_stride = stride; sample_offset = (stride - 1) * SAMPLE_STEP_SECONDS / 2; hourly_minutes_ready = 0;
    return 0;
}

// Per station 24 values: mean travel minutes by the hour of leaving (the station for "to the place", the place for "from the place").
// The values are worked out at the first call after a scan (the website never asks for them: it reads tiles).
static void prepare_hourly_minutes(void) {
    if (hourly_minutes_ready) return;
    int32_t travel_seconds[SAMPLES_PER_DAY];
    for (int32_t station = 0; station < station_count; station++) {
        fill_samples(travel_seconds, walk_to_place[station]);   // a station of the place's list: walk
        sample_through_station(station, 0, travel_seconds);
        hourly_means(travel_seconds, hourly_minutes + (size_t)station * 24);
    }
    hourly_minutes_ready = 1;
}
EXPORT(hourly) const uint16_t *hourly(void) { prepare_hourly_minutes(); return hourly_minutes; }
EXPORT(profile_pairs) int32_t profile_pairs(void) { return last_profile_pairs; }

// The profile of one station as the scan keeps it: profile_length pairs of two 32-bit numbers each.
//   To the place:   (ready at the station at the latest, arrival at the place); "ready" already has the change slack taken off.
//   From the place: (-(arrival at the station) - change slack, -(leaving the place at the latest)); leaving the place
//                   after today counts as leaving at 24:00, so the second number is never below -86400.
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
        int32_t arrival = profile_evaluate(profile, moment - CHANGE_SLACK_SECONDS);
        if (arrival < best) best = arrival;
    } else {
        int32_t index = 0;
        while (index < profile->count && -pairs[index].arrive < moment) index++;
        if (index < profile->count && -pairs[index].leave - CHANGE_SLACK_SECONDS < best) best = -pairs[index].leave - CHANGE_SLACK_SECONDS;
    }
    return best;
}

// Door-to-door hourly values for many tiles after one scan (TECHNICAL-NOTES 3.7).
// Tile number t has the access list access_stations/access_seconds[access_offsets[t] .. access_offsets[t+1]) and
// direct_walk_seconds[t] for walking all the way between the tile and the place (NEVER = 0x3fffffff if not wanted).
// method 0, exact: at each sampling moment the smallest of the direct walk and, per access station, the trip through it.
// method 1, shortcut: per hour the smallest of the direct walk and (walking minutes + the station's hourly value).
// Writes 24 minutes values per tile to minutes_out. 1440 means no usable connection.
EXPORT(evaluate_tiles) void evaluate_tiles(int32_t tile_count, const int32_t *access_offsets, const int32_t *access_stations, const int32_t *access_seconds,
                                            const int32_t *direct_walk_seconds, int32_t method, uint16_t *minutes_out) {
    int32_t travel_seconds[SAMPLES_PER_DAY];
    for (int32_t tile = 0; tile < tile_count; tile++) {
        uint16_t *minutes = minutes_out + (size_t)tile * 24; int32_t direct = direct_walk_seconds[tile];
        if (method == 0 && mean_of_every_second) {
            const int32_t first = access_offsets[tile], count = access_offsets[tile + 1] - first;
            if (scan_direction == DIRECTION_TO_PLACE) every_second_means_to_place(count, access_stations + first, access_seconds + first, direct, minutes);
            else every_second_means_from_place(count, access_stations + first, access_seconds + first, direct, minutes);
        } else if (method == 0 && sample_stride == 1) {           // the usual case, written out so that the compiler builds it with fixed numbers
            for (int32_t sample = 0; sample < SAMPLES_PER_DAY; sample++) travel_seconds[sample] = direct;
            for (int32_t index = access_offsets[tile]; index < access_offsets[tile + 1]; index++)
                sample_through_station_with(1, 0, access_stations[index], access_seconds[index], travel_seconds);
            hourly_means_with(1, travel_seconds, minutes);
        } else if (method == 0) {
            fill_samples(travel_seconds, direct);
            for (int32_t index = access_offsets[tile]; index < access_offsets[tile + 1]; index++)
                sample_through_station(access_stations[index], access_seconds[index], travel_seconds);
            hourly_means(travel_seconds, minutes);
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
