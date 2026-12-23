// Unpacks the walks of a block of a region file (prototype/README.md, "Files"): the same result as the loop it replaces.
#include <stdint.h>
#include <stddef.h>
#define EXPORT(name) __attribute__((export_name(#name)))
// block: the unpacked stream. need_count, need_end, need_shift: stations of the needed regions; a station's position in the row of
// them is its number minus the shift of the first region whose end lies above it. Returns the number of tiles, -1 when the block is damaged.
EXPORT(unpack_walks) int32_t unpack_walks(const uint8_t *block, uint32_t bytes, int32_t need_count, const int32_t *need_end, const int32_t *need_shift, int32_t *offsets, int32_t *stations, int32_t *seconds) {
    uint32_t head[3];
    if (bytes < 12) return -1;
    for (int32_t k = 0; k < 3; k++) head[k] = block[k] | (uint32_t)block[k + 3] << 8 | (uint32_t)block[k + 6] << 16 | (uint32_t)block[k + 9] << 24;
    const uint32_t tiles = head[0], entries = head[1], added = head[2];
    if ((uint64_t)12 + 4 * (uint64_t)tiles + 4 * (uint64_t)entries + 3 * (uint64_t)added != bytes) return -1;
    const uint8_t *count = block + 12 + 3 * (size_t)tiles, *code = count + tiles, *fresh = code + entries, *walk = fresh + 3 * (size_t)added;
    int32_t recent[256] = { 0 }, known = 0, last = 0; uint32_t entry = 0, next = 0;
    for (uint32_t tile = 0; tile < tiles; tile++) {
        offsets[tile] = (int32_t)entry;
        const uint32_t end = entry + count[tile]; int32_t second = 0;
        if (end > entries) return -1;
        for (; entry < end; entry++) {
            int32_t place = code[entry], station;
            if (place == 255) {
                if (next >= added) return -1;
                const uint32_t step = fresh[next] | (uint32_t)fresh[added + next] << 8 | (uint32_t)fresh[2 * (size_t)added + next] << 16; next++;
                last += (int32_t)(step >> 1) ^ -(int32_t)(step & 1);
                int32_t need = 0; while (need < need_count && last >= need_end[need]) need++;
                if (need == need_count) return -1;
                station = last - need_shift[need]; if (known < 250) known++; place = known - 1;
            } else if (place >= known) return -1; else station = recent[place];
            for (int32_t at = place; at > 0; at--) recent[at] = recent[at - 1];
            recent[0] = station; stations[entry] = station;
            const uint32_t step = walk[entry] | (uint32_t)walk[entries + entry] << 8 | (uint32_t)walk[2 * (size_t)entries + entry] << 16;
            second += (int32_t)(step >> 1) ^ -(int32_t)(step & 1); seconds[entry] = second;
        }
    }
    offsets[tiles] = (int32_t)entry;
    return entry == entries && next == added ? (int32_t)tiles : -1;
}
