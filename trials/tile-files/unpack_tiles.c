// Unpacks one part of the packed tiles (README.md). No library.
#include <stdint.h>
#include <stddef.h>
#define EXPORT(name) __attribute__((export_name(#name)))
#define NUMBERS 5
static inline uint32_t from_planes(const uint8_t *at, size_t count, size_t index, uint32_t planes) {
    uint32_t value = at[index]; for (uint32_t plane = 1; plane < planes; plane++) value |= (uint32_t)at[plane * count + index] << (8 * plane); return value;
}
// block: tiles, entries, newly named stations, regions, corrections as five 32-bit numbers, then the streams in the order below.
// Results, one per tile or entry: position within the region (18 bits), 1 for a small tile, residents, end of the list; station, seconds.
// Returns the number of tiles, -1 when the block is damaged.
EXPORT(unpack_tiles) int32_t unpack_tiles(const uint8_t *block, uint32_t bytes, uint32_t *positions, uint8_t *small, uint32_t *residents, uint32_t *ends, int32_t *stations, uint16_t *seconds) {
    if (bytes < 4 * NUMBERS) return -1;
    const uint32_t *head = (const uint32_t *)block; const size_t tiles = head[0], entries = head[1], added = head[2], regions = head[3], corrections = head[4];
    const uint8_t *region = block + 4 * NUMBERS, *step = region + 8 * regions + 12 * corrections, *people = step + 3 * tiles, *kind = people + 3 * tiles, *count = kind + tiles, *code = count + tiles, *fresh = code + entries, *walk = fresh + 3 * added;
    if ((uint64_t)4 * NUMBERS + 8 * (uint64_t)regions + 12 * (uint64_t)corrections + 8 * (uint64_t)tiles + 3 * (uint64_t)entries + 3 * (uint64_t)added != bytes) return -1;
    int32_t recent[256] = { 0 }, known = 0, last = 0; size_t entry = 0, next = 0, tile = 0;
    for (size_t number = 0; number < regions; number++) {
        const uint32_t here = ((const uint32_t *)region)[2 * number + 1]; uint32_t position = 0;
        if (here > tiles - tile) return -1;
        for (const size_t stop = tile + here; tile < stop; tile++) {
            position += from_planes(step, tiles, tile, 3); if (position >= 1u << 18) return -1;
            positions[tile] = position; small[tile] = kind[tile]; residents[tile] = from_planes(people, tiles, tile, 3);
            const size_t end = entry + count[tile]; uint32_t second = 0;
            if (end > entries) return -1;
            for (; entry < end; entry++) {
                int32_t place = code[entry], station;
                if (place == 255) {
                    if (next >= added) return -1;
                    const uint32_t jump = from_planes(fresh, added, next++, 3); last += (int32_t)(jump >> 1) ^ -(int32_t)(jump & 1);
                    station = last; if (known < 250) known++; place = known - 1;
                } else if (place >= known) return -1; else station = recent[place];
                for (int32_t at = place; at > 0; at--) recent[at] = recent[at - 1];
                recent[0] = station; stations[entry] = station;
                second += from_planes(walk, entries, entry, 2); seconds[entry] = (uint16_t)second;
            }
            ends[tile] = (uint32_t)entry;
        }
    }
    return tile == tiles && entry == entries && next == added ? (int32_t)tiles : -1;
}
