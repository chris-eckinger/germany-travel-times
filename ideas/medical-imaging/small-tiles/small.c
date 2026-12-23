// The packer for a worker, as WebAssembly without a library (shapes.h). Up to 4096 tiles a call.
//   minutes(): where to put 24 numbers of 16 bits a tile; sums(): the same for means of a list, 32-bit floats.
//   pack(count, is_sums, hour_least, hour_share, part_least, part_share) returns the bytes at packed():
//   tiles (16 bits), shapes (16), bytes of the shapes (32), then means (16 bits a tile), numbers (8 bits a tile), shapes. taken(): how many tiles it took.
#define NO_LIBRARY
#include "shapes.h"
static uint16_t minutes_in[24 * BLOCK]; static float hours[24 * BLOCK]; static Packed block; static uint8_t out[8 + 3 * BLOCK + SHAPES * FULL_BYTES];
__attribute__((export_name("minutes"))) uint16_t *minutes(void) { return minutes_in; }
__attribute__((export_name("sums"))) float *sums(void) { return hours; }
__attribute__((export_name("packed"))) uint8_t *packed(void) { return out; }
__attribute__((export_name("taken"))) int taken(void) { return block.tiles; }
__attribute__((export_name("pack"))) int pack(int count, int is_sums, float hour_least, float hour_share, float part_least, float part_share) {
    Limits l = { hour_least, hour_share, part_least, part_share };
    if (!is_sums) for (int i = 0; i < 24 * count; i++) hours[i] = minutes_in[i];
    pack_block(hours, count, &l, &block); int n = block.tiles, at = 8;
    *(uint16_t *)out = (uint16_t)n; ((uint16_t *)out)[1] = (uint16_t)block.shapes; ((int32_t *)out)[1] = block.shape_bytes; if (!block.shapes) return 8;
    __builtin_memcpy(out + at, block.mean, 2 * (unsigned)n); at += 2 * n; __builtin_memcpy(out + at, block.number, (unsigned)n); at += n; __builtin_memcpy(out + at, block.shape, (unsigned)block.shape_bytes); return at + block.shape_bytes;
}
