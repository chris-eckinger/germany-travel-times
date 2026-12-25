// Region files: see build.cpp. All numbers are LEB128 unless noted.
enum { P_CHANGE, P_FOOT_N, P_FOOT_TO, P_FOOT_SEC, P_PAIRS, P_EDGE_N, P_EDGE_TO, P_EDGE_RIDE, P_LEN, P_FIRST, P_MODE, P_NPROF, P_NTRIPS, P_RANK, P_FLAGS, P_RIDE, P_DWELL, P_START, P_PROF, P_MASK, P_GLOBAL, P_SECTIONS };
enum { H_MAGIC, H_STATIONS, H_PAIRS, H_PATTERNS, H_LONGEST, H_SCRATCH, H_FIRST_STATION, H_FOOTPATHS, H_EDGES, H_TRIPS, H_HOPS = H_TRIPS + 4, H_CROSSINGS = H_HOPS + 4, H_SECTIONS = H_CROSSINGS + 4 };
static inline __attribute__((always_inline)) uint32_t next_number(const uint8_t **at) {
    const uint8_t *p = *at; uint32_t v = *p++;
    if (v < 128) { *at = p; return v; }
    v &= 127; for (int32_t shift = 7;; shift += 7) { const uint32_t b = *p++; v |= (b & 127) << shift; if (b < 128) break; }
    *at = p; return v;
}
static inline __attribute__((always_inline)) int32_t next_signed(const uint8_t **at) { const uint32_t v = next_number(at); return (int32_t)(v >> 1) ^ -(int32_t)(v & 1); }
#define SECTION(file, which) ((const uint8_t *)(file) + (file)[H_SECTIONS + (which)])
static int32_t *crossing_pair, *crossing_time, *crossing_end, *crossing_table; static int32_t crossing_room = 0, crossing_count = 0, packed_station_count = 0;
// Several files can be in the engine side by side (a region and an additional set under a licence of its own): the stations of the second
// follow those of the first, and so on. base: where the numbers of a file begin.
#define PACKED_LIMIT 16
typedef struct { const int32_t *file, *edge_offsets, *edge_targets, *edge_rides; const uint8_t *change_map; int32_t base; } PackedFile;
static PackedFile packed_files[PACKED_LIMIT]; static int32_t packed_file_count = 0;
EXPORT(crossings) int32_t crossings(void) { return crossing_count; }
EXPORT(crossing_pairs) const int32_t *crossing_pairs_(void) { return crossing_pair; }
EXPORT(crossing_times) const int32_t *crossing_times_(void) { return crossing_time; }
EXPORT(crossing_tables) const int32_t *crossing_tables_(void) { return crossing_table; }
EXPORT(crossing_ends) const int32_t *crossing_ends_(void) { return crossing_end; }
// Names one more file for joined_stations. change_map: the row of the change times for each number in the file, or 0 when they are the same.
EXPORT(add_packed) int32_t add_packed(const int32_t *file, const uint8_t *change_map) {
    if (file[H_MAGIC] != 0x33545447 || packed_file_count == PACKED_LIMIT) return -3;
    PackedFile *part = &packed_files[packed_file_count]; const PackedFile *before = part - 1;
    part->file = file; part->change_map = change_map; part->base = packed_file_count ? before->base + before->file[H_STATIONS] : 0; packed_file_count++;
    return part->base;
}
// Sets up the stations, footpaths and change times of the files named, with room for their crossings of all tables to be loaded.
// walks: (station, station, seconds) between stations of different files, each for both ways.
EXPORT(joined_stations) int32_t joined_stations(int32_t room, int32_t row_count, const int32_t *rows, int32_t walk_count, const int32_t *walks) {
    if (!packed_file_count) return -3;
    int32_t n = 0, footpaths = 2 * walk_count; for (int32_t f = 0; f < packed_file_count; f++) { n += packed_files[f].file[H_STATIONS]; footpaths += packed_files[f].file[H_FOOTPATHS]; }
    const int32_t all = n + room;
    int32_t *offsets = allocate_for_engine(4 * (size_t)(all + 1)), *targets = allocate_for_engine(4 * (size_t)footpaths), *seconds = allocate_for_engine(4 * (size_t)footpaths);
    uint8_t *change = allocate_for_engine((size_t)all);
    crossing_pair = allocate_for_engine(4 * (size_t)room); crossing_time = allocate_for_engine(4 * (size_t)room); crossing_end = allocate_for_engine(4 * (size_t)room); crossing_table = allocate_for_engine(4 * (size_t)room);
    if (!offsets || !targets || !seconds || !change || !crossing_end || !crossing_table) return -1;
    // Every walk stands once in the file, at the station with the lower number. First the lengths of the lists, then the lists; they come out sorted by target.
    for (int32_t s = 0; s <= all; s++) offsets[s] = 0;
    for (int32_t f = 0; f < packed_file_count; f++) {
        const PackedFile *part = &packed_files[f]; const int32_t *file = part->file, end = part->base + file[H_STATIONS];
        const uint8_t *fn = SECTION(file, P_FOOT_N), *ft = SECTION(file, P_FOOT_TO), *fs = SECTION(file, P_FOOT_SEC), *ch = SECTION(file, P_CHANGE);
        for (int32_t s = part->base; s < end; s++) {
        const uint8_t row = *ch++; change[s] = part->change_map ? part->change_map[row] : row; int32_t last = s;
        for (uint32_t k = next_number(&fn); k; k--) {
            last += (int32_t)next_number(&ft) + 1; if (last >= end) return -3;
            const uint32_t both = next_number(&fs); uint32_t there = 1, back = 1;
            if (both & 1) { there = next_number(&fs); back = next_number(&fs); }
            offsets[s + 1] += there != 0; offsets[last + 1] += back != 0;
        }
        }
    }
    for (int32_t w = 0; w < walk_count; w++) { const int32_t one = walks[3 * w], other = walks[3 * w + 1]; if (one < 0 || other < 0 || one >= n || other >= n) return -3; offsets[one + 1]++; offsets[other + 1]++; }
    for (int32_t s = n; s < all; s++) change[s] = 0;
    for (int32_t s = 0; s < all; s++) offsets[s + 1] += offsets[s];
    if (offsets[all] != footpaths) return -3;
    for (int32_t f = 0; f < packed_file_count; f++) {
        const PackedFile *part = &packed_files[f]; const int32_t *file = part->file, end = part->base + file[H_STATIONS]; const uint8_t *fn = SECTION(file, P_FOOT_N), *ft = SECTION(file, P_FOOT_TO), *fs = SECTION(file, P_FOOT_SEC);
        for (int32_t s = part->base; s < end; s++) {                              // offsets[s] moves on while the list of s fills, and is put back afterwards
        int32_t last = s;
        for (uint32_t k = next_number(&fn); k; k--) {
            last += (int32_t)next_number(&ft) + 1;
            const uint32_t both = next_number(&fs); uint32_t there = (both >> 1) + 1, back = there;
            if (both & 1) { there = next_number(&fs); back = next_number(&fs); }
            if (there) { targets[offsets[s]] = last; seconds[offsets[s]++] = (int32_t)there - 1; }
            if (back) { targets[offsets[last]] = s; seconds[offsets[last]++] = (int32_t)back - 1; }
        }
        }
    }
    for (int32_t w = 0; w < walk_count; w++) {
        const int32_t one = walks[3 * w], other = walks[3 * w + 1], walk = walks[3 * w + 2];
        targets[offsets[one]] = other; seconds[offsets[one]++] = walk; targets[offsets[other]] = one; seconds[offsets[other]++] = walk;
    }
    for (int32_t s = all; s > 0; s--) offsets[s] = offsets[s - 1];
    offsets[0] = 0;
    for (int32_t f = 0; f < packed_file_count; f++) {
    PackedFile *part = &packed_files[f]; const int32_t *file = part->file, nodes = file[H_STATIONS] + file[H_PAIRS];
    int32_t *eo = allocate_for_engine(4 * (size_t)(nodes + 1)), *et = allocate_for_engine(4 * (size_t)file[H_EDGES]), *er = allocate_for_engine(4 * (size_t)file[H_EDGES]);
    if (!eo || !et || !er) return -1;
    const uint8_t *en = SECTION(file, P_EDGE_N), *eg = SECTION(file, P_EDGE_TO), *ed = SECTION(file, P_EDGE_RIDE); int32_t at = 0;
    for (int32_t s = 0; s < nodes; s++) { eo[s] = at; int32_t last = s; for (uint32_t k = next_number(&en); k; k--) { last += next_signed(&eg); et[at] = last; const uint32_t r = next_number(&ed); er[at++] = (int32_t)(r & 1 ? r >> 1 : (r >> 1) * 60); } } eo[nodes] = at;
    part->edge_offsets = eo; part->edge_targets = et; part->edge_rides = er;
    }
    crossing_room = room; crossing_count = 0; packed_station_count = n;
    const int32_t result = set_stations(all, offsets, targets, seconds); if (result) return result;
    return set_change_times(change, row_count, rows);
}
EXPORT(packed_stations) int32_t packed_stations(const int32_t *file, int32_t room, int32_t row_count, const int32_t *rows) {
    packed_file_count = 0; const int32_t base = add_packed(file, 0); return base < 0 ? base : joined_stations(room, row_count, rows, 0, 0);
}
// Loads one kind of day (0 to 3) of the files named straight into a sorted table. ticket: 1 = rides covered by the ticket only.
EXPORT(joined_table) int32_t joined_table(int32_t day, int32_t ticket, int32_t earliest, int32_t limit) {
    const int32_t all_stations = packed_station_count, first_crossing = crossing_count; const uint32_t day_bit = 1u << day;
    int32_t trip_total = 0, hop_total = 0, crossing_total = 0, scratch = 0; size_t longest = 0;
    for (int32_t f = 0; f < packed_file_count; f++) {
        const int32_t *file = packed_files[f].file; trip_total += file[H_TRIPS + day]; hop_total += file[H_HOPS + day]; crossing_total += file[H_CROSSINGS + day];
        if (file[H_SCRATCH] > scratch) scratch = file[H_SCRATCH]; if ((size_t)file[H_LONGEST] + 1 > longest) longest = (size_t)file[H_LONGEST] + 1;
    }
    const int32_t number = begin_table(trip_total, hop_total); if (number < 0) return number;
    if (crossing_count + crossing_total > crossing_room) return -3;
    Table *table = &tables[number];
    const size_t table_end = ((size_t)table->hops + 12 * (size_t)table->hop_capacity + 15) & ~(size_t)15;
    int32_t *hops_at = allocate(4 * CLOCK_LIMIT), *trips_at = allocate(4 * CLOCK_LIMIT), *nodes = allocate(4 * longest), *typical = allocate(4 * longest);
    int32_t *leaves = allocate(4 * ((size_t)scratch + longest)), *rides = allocate(4 * ((size_t)scratch + longest)), *dwells = allocate(4 * longest);
    uint32_t *middle = allocate(4 * longest);
    if (!hops_at || !trips_at || !nodes || !typical || !leaves || !rides || !dwells || !middle) return -1;
    if (limit > CLOCK_LIMIT) limit = CLOCK_LIMIT;
    for (int32_t s = 0; s < CLOCK_LIMIT; s++) hops_at[s] = trips_at[s] = 0;
    int32_t kept = 0; uint32_t *words = table->hops;
    for (int32_t pass = 0; pass < 2; pass++) {
        for (int32_t f = 0; f < packed_file_count; f++) {
        const PackedFile *part = &packed_files[f]; const int32_t *file = part->file, *pairs = (const int32_t *)SECTION(file, P_PAIRS), *edge_offsets = part->edge_offsets, *edge_targets = part->edge_targets, *edge_rides = part->edge_rides;
        const int32_t n = file[H_STATIONS], base = part->base, patterns = file[H_PATTERNS];
        const uint8_t *len = SECTION(file, P_LEN), *first = SECTION(file, P_FIRST), *mode = SECTION(file, P_MODE), *nprof = SECTION(file, P_NPROF), *ntrips = SECTION(file, P_NTRIPS), *rank = SECTION(file, P_RANK),
            *flags = SECTION(file, P_FLAGS), *ride = SECTION(file, P_RIDE), *dwell = SECTION(file, P_DWELL), *start = SECTION(file, P_START), *prof = SECTION(file, P_PROF), *mask = SECTION(file, P_MASK);
        int32_t from = 0;
        for (int32_t pattern = 0; pattern < patterns; pattern++) {
            const int32_t length = (int32_t)next_number(&len), unit = *mode & 4 ? 60 : 1, kind = *mode++ & 3; from += next_signed(&first);
            int32_t node = from; nodes[0] = node;
            for (int32_t i = 0; i < length; i++) {
                const int32_t edge = edge_offsets[node] + (int32_t)next_number(&rank); node = edge_targets[edge]; nodes[i + 1] = node; typical[i] = edge_rides[edge] / unit;
                middle[i] = (uint32_t)((ticket ? flags[i] >> 2 : flags[i]) & 3) << 20;
            }
            flags += length;
            const int32_t profiles = (int32_t)next_number(&nprof); int32_t *leave = leaves, *go = rides;
            for (int32_t i = 0; i < length; i++) dwells[i] = 0;
            for (int32_t p = 0; p < profiles; p++, leave += length, go += length) {
                int32_t clock = 0;
                for (int32_t i = 0; i < length; i++) { typical[i] += next_signed(&ride); if (i) dwells[i] += next_signed(&dwell); clock += dwells[i] * unit; leave[i] = clock; go[i] = typical[i] * unit; clock += go[i]; }
            }
            int32_t begin = 0, seen = 0;
            for (uint32_t t = next_number(&ntrips); t; t--) {
                begin += (int32_t)next_number(&start); const uint32_t back = next_number(&prof); const int32_t which = back ? seen - (int32_t)back : seen++;
                if (!(*mask++ & day_bit)) continue;
                const int32_t clock = begin * unit, *l = leaves + (size_t)which * (size_t)length, *g = rides + (size_t)which * (size_t)length;
                int32_t *place = &trips_at[clock < CLOCK_LIMIT ? clock : CLOCK_LIMIT - 1];
                if (!pass) { (*place)++; for (int32_t i = 0; i < length; i++) { const int32_t at = clock + l[i]; if (at >= earliest && at < limit) hops_at[at]++; } continue; }
                const uint32_t trip = (uint32_t)(*place)++, low = (trip & 0x3FF) << 22, high = (trip >> 10) << 18; table->trip_modes[trip] = (uint8_t)kind;
                int32_t station = nodes[0];
                if (station >= n) { crossing_pair[crossing_count] = pairs[station - n]; crossing_time[crossing_count] = clock; crossing_end[crossing_count] = 1; station = all_stations + crossing_count++; } else station += base;
                for (int32_t i = 0; i < length; i++) {
                    const int32_t at = clock + l[i], true_ride = g[i]; int32_t to = nodes[i + 1];
                    if (to >= n) { crossing_pair[crossing_count] = pairs[to - n]; crossing_time[crossing_count] = at + true_ride; crossing_end[crossing_count] = 0; to = all_stations + crossing_count++; } else to += base;
                    if (at >= earliest && at < limit) {
                        const int32_t position = hops_at[at]--; uint32_t *word = words + 3 * (size_t)position; const uint32_t r = true_ride >= LONG_RIDE_MARK ? LONG_RIDE_MARK : (uint32_t)true_ride;
                        if (r == LONG_RIDE_MARK) { if (table->long_ride_count >= LONG_RIDE_LIMIT) return -3; table->long_ride_position[table->long_ride_count] = position; table->long_ride_seconds[table->long_ride_count++] = true_ride; }
                        word[0] = (uint32_t)station | (r & 0xFFF) << 20; word[1] = (uint32_t)to | middle[i] | low; word[2] = (uint32_t)at | high | (r >> 12) << 31;
                    }
                    station = to;
                }
            }
        }
        }
        if (!pass) {
            for (int32_t s = 0, t = 0; s < CLOCK_LIMIT; s++) { const int32_t here = trips_at[s]; trips_at[s] = t; t += here; }
            for (int32_t s = CLOCK_LIMIT - 1; s >= 0; s--) { kept += hops_at[s]; hops_at[s] = kept - 1; }
            if (kept > table->hop_capacity) return -3;
        }
    }
    for (int32_t i = first_crossing; i < crossing_count; i++) crossing_table[i] = number;
    sort_long_rides(table); table->hop_count = kept;
    if (release_floor == table_end) { heap_top = release_floor = ((size_t)table->hops + 12 * (size_t)kept + 15) & ~(size_t)15; if (profile_memory_start) profile_memory_start = heap_top; }
    return number;
}
EXPORT(packed_table) int32_t packed_table(const int32_t *file, int32_t day, int32_t ticket, int32_t earliest, int32_t limit) {
    return packed_file_count == 1 && packed_files[0].file == file ? joined_table(day, ticket, earliest, limit) : -3;
}

// Values handed from one part of the network to another. For each crossing of the list and each of the three days on which it
// runs: (position in the list, moment in the time of the scan, arrival of the scan) for those with a connection. Returns their number.
EXPORT(crossing_values) int32_t crossing_values(int32_t direction, int32_t count, const int32_t *list, int32_t *out) {
    int32_t found = 0;
    for (int32_t index = 0; index < count; index++) {
        const int32_t crossing = list[index], time = crossing_time[crossing]; const StationState *state = &station_states[packed_station_count + crossing]; const Pair *pairs = pairs_of(state);
        for (int32_t day = 0; day < 3; day++) {
            if (day_copies[day].table != &tables[crossing_table[crossing]] || (day == 0 && time < DAY_SECONDS) || (day == 1 && time >= 2 * DAY_SECONDS) || (day == 2 && time >= DAY_SECONDS)) continue;
            const int32_t at = (direction == DIRECTION_TO_PLACE ? 1 : -1) * (time + (day - 1) * DAY_SECONDS);
            for (int32_t pair = (int32_t)state->count - 1; pair >= 0; pair--) if (pairs[pair].leave + taken_off(pairs[pair].arrive) >= at) { out[3 * found] = index; out[3 * found + 1] = at; out[3 * found++ + 2] = arrival_of(pairs[pair].arrive); break; }
        }
    }
    return found;
}
// The profiles of some stations one after another (out = 0: only their lengths), and the way back into another engine.
EXPORT(gather_profiles) int32_t gather_profiles(int32_t count, const int32_t *stations, int32_t *lengths, int32_t *out) {
    int32_t total = 0;
    for (int32_t index = 0; index < count; index++) {
        const StationState *state = &station_states[stations[index]]; const Pair *pairs = pairs_of(state); const int32_t length = (int32_t)state->count; lengths[index] = length;
        if (out) for (int32_t pair = 0; pair < length; pair++) { out[2 * (total + pair)] = pairs[pair].leave; out[2 * (total + pair) + 1] = pairs[pair].arrive; }
        total += length;
    }
    return total;
}
EXPORT(clear_profiles) void clear_profiles(int32_t direction) { if (!profile_memory_start) profile_memory_start = heap_top; discard_profiles(); scan_direction = direction; hourly_minutes_ready = 0; out_of_memory = 0; }
EXPORT(put_profiles) int32_t put_profiles(int32_t first_station, int32_t count, const int32_t *lengths, const Pair *pairs) {
    for (int32_t index = 0; index < count; index++) {
        StationState *state = &station_states[first_station + index]; const int32_t length = lengths[index]; if (!length) continue;
        int32_t room = 1; while (1 << room < length) room++;
        Pair *block = take_block(1 << room); if (!block) return -1;
        for (int32_t pair = 0; pair < length; pair++) block[pair] = pairs[pair];
        pairs += length; state->room = (uint32_t)room; state->block = (uint32_t)(((size_t)block - block_base) >> 4); state->count = (uint32_t)length;
        state->newest = block[length - 1]; state->second = length > 1 ? block[length - 2] : NO_PAIR;
    }
    return 0;
}

// Forgets everything, so that the same engine (and its memory) can take the next region.
EXPORT(reset_engine) void reset_engine(void) {
    forget_places();
#ifdef __wasm__
    heap_top = 0;
#else
    heap_top = arena_start;
#endif
    release_floor = profile_memory_start = 0; table_count = 0; station_count = twin_count = 0; days_chosen = 0; crossing_count = crossing_room = packed_file_count = 0; seed_count = 0; hourly_minutes_ready = 0; out_of_memory = 0;
    for (int32_t day = 0; day < 3; day++) day_copies[day].seat_capacity = 0;
    for (int32_t size_class = 0; size_class < 32; size_class++) free_blocks[size_class] = 0;
}
