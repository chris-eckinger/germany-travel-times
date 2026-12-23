// Opens a region file in the pattern format (prep/package_regions.py) for the search of the prototype always-on: it gives the same
// sorted ride tables as packed_table, so the search and everything after it stay as they are. To be included after packed.h.
#include "pattern_file.h"
static Patterns part_file; static const int32_t *part_pairs; static int32_t part_pair_count = 0, part_ready = 0;
static __attribute__((noinline)) int32_t read_part(PatternStreams *streams, Patterns *all, uint32_t *memory) { return code_patterns(streams, all, memory, 1); }
// The crossings of the chosen kinds of day (one bit each) in the open file.
static int32_t count_crossings(uint32_t kinds, uint32_t first_pair) {
    int32_t count = 0;
    for (uint32_t pattern = 0; pattern < part_file.pattern_count; pattern++) {
        const uint32_t first = part_file.pattern_first_ride[pattern], last = part_file.pattern_first_ride[pattern + 1] - 1;
        int32_t here = station_of(&part_file, first) >= first_pair;
        for (uint32_t ride = first; ride <= last; ride++) here += part_file.ride_to[ride] >= first_pair;
        if (here) for (uint32_t trip = part_file.pattern_first_trip[pattern]; trip < part_file.pattern_first_trip[pattern + 1]; trip++) count += here * __builtin_popcount(part_file.trips[trip] >> START_BITS & kinds);
    }
    return count;
}
static uint32_t next_walk_number(const uint8_t **at, const uint8_t *end) {
    uint32_t value = 0;
    for (int32_t shift = 0; shift < 21 && *at < end; shift += 7) { const uint32_t byte = *(*at)++; value |= (byte & 127) << shift; if (byte < 128) break; }
    return value;
}
// streams, lengths: the 17 of the patterns, then walk_count, walk_step, walk_low, walk_high. kinds: the kinds of day that tables will be made for.
EXPORT(open_part) int32_t open_part(int32_t file_stations, int32_t file_pairs, int32_t file_rides, int32_t file_trips, uint8_t *const *streams, const uint32_t *lengths, const int32_t *pairs,
                                    const uint8_t *change_rows, int32_t row_count, const int32_t *rows, const int32_t *one_way, int32_t one_way_count, uint32_t kinds) {
    part_ready = 0;
    if (file_pairs < 0 || file_stations <= file_pairs || file_rides < 0 || file_trips < 0 || one_way_count < 0) return -2;
    const int32_t n = file_stations - file_pairs; const size_t patterns = lengths[PATTERN_MODE], ride_room = (size_t)file_rides, walks = lengths[PATTERN_STREAMS + 2], total = 2 * walks + (size_t)one_way_count;
    Patterns *all = &part_file; *all = (Patterns){ .station_count = (uint32_t)file_stations, .pattern_count = (uint32_t)patterns, .ride_count = (uint32_t)file_rides, .trip_count = (uint32_t)file_trips };
    uint32_t *memory = allocate(pattern_memory_bytes((uint32_t)file_stations, (uint32_t)file_rides));
    all->pattern_first_ride = allocate(4 * (patterns + 1)); all->pattern_first_trip = allocate(4 * (patterns + 1)); all->pattern_mode = allocate(patterns + 1);
    all->ride_from = allocate(4 * ride_room + 4); all->ride_to = allocate(4 * ride_room + 4); all->ride_seconds = allocate(4 * ride_room + 4); all->ride_rules = allocate(4 * ride_room + 4); all->trips = allocate(4 * (size_t)file_trips + 4);
    if (!memory || !all->pattern_first_ride || !all->pattern_first_trip || !all->pattern_mode || !all->ride_from || !all->ride_to || !all->ride_seconds || !all->ride_rules || !all->trips) return -1;
    PatternStreams reader; reader.failed = 0;
    for (int32_t stream = 0; stream < PATTERN_STREAMS; stream++) { reader.streams[stream].at = streams[stream]; reader.streams[stream].end = streams[stream] + lengths[stream]; }
    if (read_part(&reader, all, memory)) return -4;
    part_pairs = pairs; part_pair_count = file_pairs;
    const int32_t room = count_crossings(kinds, (uint32_t)n), every = n + room;
    int32_t *offsets = allocate_for_engine(4 * ((size_t)every + 2)), *targets = allocate_for_engine(4 * total + 4), *seconds = allocate_for_engine(4 * total + 4); uint8_t *change = allocate_for_engine((size_t)every);
    crossing_pair = allocate_for_engine(4 * (size_t)room + 4); crossing_time = allocate_for_engine(4 * (size_t)room + 4); crossing_end = allocate_for_engine(4 * (size_t)room + 4); crossing_table = allocate_for_engine(4 * (size_t)room + 4);
    if (!offsets || !targets || !seconds || !change || !crossing_pair || !crossing_time || !crossing_end || !crossing_table) return -1;
    for (int32_t station = 0; station < every + 2; station++) offsets[station] = 0;
    for (int32_t station = 0; station < every; station++) change[station] = station < n ? change_rows[station] : 0;
    for (int32_t pass = 0; pass < 2; pass++) {                      // first how many walks each station has, then the walks
        const uint8_t *count = streams[PATTERN_STREAMS], *step = streams[PATTERN_STREAMS + 1], *low = streams[PATTERN_STREAMS + 2], *high = streams[PATTERN_STREAMS + 3];
        const uint8_t *count_end = count + lengths[PATTERN_STREAMS], *step_end = step + lengths[PATTERN_STREAMS + 1], *high_end = high + lengths[PATTERN_STREAMS + 3]; size_t walk = 0;
        for (int32_t station = 0; station < n; station++) {
            uint32_t target = (uint32_t)station;
            for (uint32_t left = next_walk_number(&count, count_end); left; left--) {
                target += next_walk_number(&step, step_end) + 1;
                if (walk >= walks || target >= (uint32_t)n) return -4;
                if (pass == 0) { offsets[station + 2]++; offsets[target + 2]++; walk++; continue; }
                const int32_t time = (int32_t)(low[walk++] | next_walk_number(&high, high_end) << 8), there = offsets[station + 1]++, back = offsets[target + 1]++;
                targets[there] = (int32_t)target; targets[back] = station; seconds[there] = seconds[back] = time;
            }
        }
        if (walk != walks) return -4;
        for (const int32_t *entry = one_way, *end = one_way + 3 * (size_t)one_way_count; entry < end; entry += 3) {
            if (entry[0] < 0 || entry[0] >= n || entry[1] < 0 || entry[1] >= n || entry[2] < 0) return -4;
            if (pass == 0) offsets[entry[0] + 2]++; else { const int32_t there = offsets[entry[0] + 1]++; targets[there] = entry[1]; seconds[there] = entry[2]; }
        }
        if (pass == 0) for (int32_t station = 0; station < every; station++) offsets[station + 2] += offsets[station + 1];
    }
    crossing_room = room; crossing_count = 0; packed_station_count = n;
    int32_t result = set_stations(every, offsets, targets, seconds); if (result) return result;
    result = set_change_times(change, row_count, rows); if (!result) part_ready = 1;
    return result;
}
// Like packed_table, for the file opened last.
EXPORT(part_table) int32_t part_table(int32_t day, int32_t ticket, int32_t earliest, int32_t limit) {
    if (!part_ready || day < 0 || day >= PATTERN_KINDS) return -2;
    const Patterns *all = &part_file; const uint32_t day_bit = 1u << (START_BITS + day), n = (uint32_t)packed_station_count; const int32_t first_crossing = crossing_count, marks_shift = ticket ? MARKS_SHIFT + 2 : MARKS_SHIFT;
    if (limit > CLOCK_LIMIT) limit = CLOCK_LIMIT;
    int32_t *hops_at = allocate(4 * CLOCK_LIMIT), *starts = allocate(4 * (size_t)all->trip_count + 4); if (!hops_at || !starts) return -1;
    for (int32_t second = 0; second < CLOCK_LIMIT; second++) hops_at[second] = 0;
    int32_t trip_total = 0, kept = 0;
    // First pass: how many rides leave in each second.
    for (uint32_t pattern = 0; pattern < all->pattern_count; pattern++) {
        const uint32_t trip_end = all->pattern_first_trip[pattern + 1], ride_end = all->pattern_first_ride[pattern + 1]; int32_t here = 0, *start = starts + trip_total;
        for (uint32_t trip = all->pattern_first_trip[pattern]; trip < trip_end; trip++) { start[here] = (int32_t)(all->trips[trip] & (START_LIMIT - 1)); here += (all->trips[trip] & day_bit) != 0; }
        if (!here) continue;
        trip_total += here; int32_t offset = 0;
        for (uint32_t ride = all->pattern_first_ride[pattern]; ride < ride_end; ride++) {
            offset += (int32_t)(all->ride_rules[ride] & DWELL_SECONDS);
            for (int32_t trip = 0; trip < here; trip++) { const int32_t at = start[trip] + offset; if (at >= earliest && at < limit) hops_at[at]++; }
            offset += (int32_t)all->ride_seconds[ride];
        }
    }
    for (int32_t second = CLOCK_LIMIT - 1; second >= 0; second--) { kept += hops_at[second]; hops_at[second] = kept - 1; }
    const int32_t number = begin_table(trip_total, kept); if (number < 0) return number;
    Table *table = &tables[number]; uint32_t *words = table->hops; uint32_t trip_number = 0;
    for (uint32_t pattern = 0; pattern < all->pattern_count; pattern++) {
        const uint32_t trip_end = all->pattern_first_trip[pattern + 1], ride_first = all->pattern_first_ride[pattern], ride_end = all->pattern_first_ride[pattern + 1]; const uint8_t mode = all->pattern_mode[pattern];
        for (uint32_t trip = all->pattern_first_trip[pattern]; trip < trip_end; trip++) {
            if (!(all->trips[trip] & day_bit)) continue;
            const uint32_t low = (trip_number & 0x3FF) << 22, high = (trip_number >> 10) << 18; table->trip_modes[trip_number++] = mode;
            int32_t clock = (int32_t)(all->trips[trip] & (START_LIMIT - 1)); uint32_t station = station_of(all, ride_first);
            if (station >= n) { if (crossing_count >= crossing_room) return -3; crossing_pair[crossing_count] = part_pairs[station - n]; crossing_time[crossing_count] = clock; crossing_end[crossing_count] = 1; station = n + (uint32_t)crossing_count++; }
            for (uint32_t ride = ride_first; ride < ride_end; ride++) {
                const uint32_t rules = all->ride_rules[ride], seconds = all->ride_seconds[ride]; uint32_t to = all->ride_to[ride]; clock += (int32_t)(rules & DWELL_SECONDS);
                if (to >= n) { if (crossing_count >= crossing_room) return -3; crossing_pair[crossing_count] = part_pairs[to - n]; crossing_time[crossing_count] = clock + (int32_t)seconds; crossing_end[crossing_count] = 0; to = n + (uint32_t)crossing_count++; }
                if (clock >= earliest && clock < limit) {
                    const int32_t position = hops_at[clock]--; uint32_t *word = words + 3 * (size_t)position; const uint32_t r = seconds >= LONG_RIDE_MARK ? LONG_RIDE_MARK : seconds;
                    if (r == LONG_RIDE_MARK) { if (table->long_ride_count >= LONG_RIDE_LIMIT) return -3; table->long_ride_position[table->long_ride_count] = position; table->long_ride_seconds[table->long_ride_count++] = (int32_t)seconds; }
                    word[0] = station | (r & 0xFFF) << 20; word[1] = to | (rules >> marks_shift & 3) << 20 | low; word[2] = (uint32_t)clock | high | (r >> 12) << 31;
                }
                clock += (int32_t)seconds; station = to;
            }
        }
    }
    for (int32_t index = first_crossing; index < crossing_count; index++) crossing_table[index] = number;
    sort_long_rides(table); table->hop_count = kept;
    return number;
}
