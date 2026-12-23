// Unpacks the tile files of a country (engine/TILE-FILE.md) for web/packed_tiles.js. No library.
#include <stdint.h>
#include <stddef.h>
#define EXPORT(name) __attribute__((export_name(#name)))
#define NUMBERS 5
#define MOST_RECENT 250
#define NEW_STATION 255
typedef struct { const uint8_t *code, *fresh, *walk; size_t entries, added, entry, next; int32_t recent[256], known, last; } Lists;

static inline uint32_t from_planes(const uint8_t *at, size_t count, size_t index, uint32_t planes) {
    uint32_t value = at[index]; for (uint32_t plane = 1; plane < planes; plane++) value |= (uint32_t)at[plane * count + index] << (8 * plane); return value;
}
static inline void to_front(Lists *lists, int32_t place, int32_t station) {
    for (int32_t at = place; at > 0; at--) lists->recent[at] = lists->recent[at - 1];
    lists->recent[0] = station;
}
static inline int32_t add_place(Lists *lists) { if (lists->known < MOST_RECENT) lists->known++; return lists->known - 1; }
// A list that is known already: its stations move to the front as if they had been read.
static void repeat_list(Lists *lists, const int32_t *stations, size_t count) {
    for (size_t index = 0; index < count; index++) {
        int32_t place = 0; while (place < lists->known && lists->recent[place] != stations[index]) place++;
        if (place == lists->known) place = add_place(lists);
        to_front(lists, place, stations[index]);
    }
}
static int read_list(Lists *lists, size_t count, int32_t *stations, uint16_t *seconds) {
    if (count > lists->entries - lists->entry) return 0;
    uint32_t second = 0;
    for (size_t index = 0; index < count; index++, lists->entry++) {
        int32_t place = lists->code[lists->entry], station;
        if (place == NEW_STATION) {
            if (lists->next >= lists->added) return 0;
            const uint32_t jump = from_planes(lists->fresh, lists->added, lists->next++, 3); lists->last += (int32_t)(jump >> 1) ^ -(int32_t)(jump & 1);
            station = lists->last; place = add_place(lists);
        } else if (place >= lists->known) return 0; else station = lists->recent[place];
        to_front(lists, place, station); stations[index] = station;
        second += from_planes(lists->walk, lists->entries, lists->entry, 2); if (second > 65535) return 0;
        seconds[index] = (uint16_t)second;
    }
    return 1;
}
static inline int is_read(const Lists *lists) { return lists->entry == lists->entries && lists->next == lists->added; }

// The large tiles. Results per tile: position within its region, 1 if it is split, residents, end of its list; per entry station and seconds.
// Returns the number of tiles, -1 when the block is damaged.
EXPORT(unpack_large) int32_t unpack_large(const uint8_t *block, uint32_t bytes, uint32_t *positions, uint8_t *split, uint32_t *residents, uint32_t *ends, int32_t *stations, uint16_t *seconds) {
    if (bytes < 4 * NUMBERS) return -1;
    const uint32_t *head = (const uint32_t *)block; const uint64_t tiles = head[0], entries = head[1], added = head[2], regions = head[3], corrections = head[4];
    if (4 * NUMBERS + 8 * regions + 12 * corrections + 8 * tiles + 3 * entries + 3 * added != bytes) return -1;
    const uint32_t *region = head + NUMBERS; const uint8_t *step = block + 4 * NUMBERS + 8 * regions + 12 * corrections, *people = step + 2 * tiles, *mark = people + 3 * tiles, *count = mark + tiles, *code = count + 2 * tiles;
    Lists lists = { .code = code, .fresh = code + entries, .walk = code + entries + 3 * added, .entries = entries, .added = added };
    size_t tile = 0;
    for (size_t number = 0; number < regions; number++) {
        uint32_t position = 0; if (region[2 * number + 1] > tiles - tile) return -1;
        for (const size_t stop = tile + region[2 * number + 1]; tile < stop; tile++) {
            position += from_planes(step, tiles, tile, 2); if (position >= 1u << 15 || mark[tile] > 1) return -1;
            positions[tile] = position << 3; split[tile] = mark[tile]; residents[tile] = from_planes(people, tiles, tile, 3);
            const size_t first = lists.entry; if (!read_list(&lists, from_planes(count, tiles, tile, 2), stations + first, seconds + first)) return -1;
            ends[tile] = (uint32_t)lists.entry;
        }
    }
    return tile == tiles && is_read(&lists) ? (int32_t)tiles : -1;
}

// The mixed tiles of a part: every large tile that is not split, and in place of each split one its seven children in tree order. The
// middle child has the large tile's list, and the residents the others leave unless the file gives them.
// large_*: what unpack_large gave for the same part. Results as there, small: 1 for a small tile. Returns the number of tiles, -1 when the
// block is damaged or the tiles or entries are not as many as announced.
EXPORT(unpack_mixed) int32_t unpack_mixed(const uint8_t *block, uint32_t bytes, uint32_t large_count, const uint32_t *large_positions, const uint8_t *large_split, const uint32_t *large_residents, const uint32_t *large_ends,
                                          const int32_t *large_stations, const uint16_t *large_seconds, uint32_t *positions, uint8_t *small, uint32_t *residents, uint32_t *ends, int32_t *stations, uint16_t *seconds, uint32_t most_tiles, uint32_t most_entries) {
    if (bytes < 4 * NUMBERS) return -1;
    const uint32_t *head = (const uint32_t *)block; const uint64_t tiles = head[0], entries = head[1], added = head[2], given = head[3], corrections = head[4];
    if (4 * NUMBERS + 12 * corrections + 5 * tiles + 3 * given + 3 * entries + 3 * added != bytes || (given && 6 * given != tiles)) return -1;
    const uint8_t *people = block + 4 * NUMBERS + 12 * corrections, *middle_people = people + 3 * tiles, *count = middle_people + 3 * given, *code = count + 2 * tiles;
    Lists lists = { .code = code, .fresh = code + entries, .walk = code + entries + 3 * added, .entries = entries, .added = added };
    size_t to = 0, stored = 0, out = 0;
    for (size_t tile = 0; tile < large_count; tile++) {
        const size_t first = tile ? large_ends[tile - 1] : 0, length = large_ends[tile] - first, middle = to; const int is_split = large_split[tile];
        if (length > most_entries - out || (is_split ? 7u : 1u) > most_tiles - to || (is_split && stored + 6 > tiles)) return -1;
        for (size_t index = 0; index < length; index++) stations[out + index] = large_stations[first + index];
        for (size_t index = 0; index < length; index++) seconds[out + index] = large_seconds[first + index];
        out += length; positions[to] = large_positions[tile]; small[to] = (uint8_t)is_split; residents[to] = large_residents[tile]; ends[to++] = (uint32_t)out;
        if (!is_split) continue;
        repeat_list(&lists, large_stations + first, length);
        uint32_t others = 0;
        for (uint32_t digit = 1; digit < 7; digit++, stored++, to++) {
            const size_t here = from_planes(count, tiles, stored, 2); if (here > most_entries - out || !read_list(&lists, here, stations + out, seconds + out)) return -1;
            out += here; positions[to] = large_positions[tile] + digit; small[to] = 1; ends[to] = (uint32_t)out; others += residents[to] = from_planes(people, tiles, stored, 3);
        }
        if (given) residents[middle] = from_planes(middle_people, given, stored / 6 - 1, 3); else if (others <= large_residents[tile]) residents[middle] -= others; else return -1;
    }
    return stored == tiles && is_read(&lists) && to == most_tiles && out == most_entries ? (int32_t)to : -1;
}
