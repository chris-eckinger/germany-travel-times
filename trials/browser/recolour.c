// Trial: from the 24 hourly sums per tile to the colour number, in one pass; two tiles side by side in 64-bit arithmetic, so that every value is
// that of accumulator.values (web/combine.js), rounding included. sums: float or 16-bit (kind 1); values may be 0 (not wanted).
#include <wasm_simd128.h>
typedef unsigned char uint8_t; typedef unsigned short uint16_t; typedef int int32_t; typedef __SIZE_TYPE__ size_t;
#define EXPORT(name) __attribute__((export_name(#name)))
extern unsigned char __heap_base;
EXPORT(heap_base) size_t heap_base(void) { return ((size_t)&__heap_base + 15) & ~(size_t)15; }
#define LOOP(READ) for (int32_t tile = 0; tile < tiles; tile += 4) { v128_t pair[2]; for (int32_t half = 0; half < 2; half++) { \
    v128_t sum = wasm_f64x2_splat(0); const size_t one = 24 * (size_t)(tile + 2 * half), other = one + 24; \
    for (int32_t index = 0; index < hour_count; index++) sum = wasm_f64x2_add(sum, wasm_f64x2_mul(wasm_f64x2_splat(factors[index]), wasm_f64x2_make(READ(one + hours[index]), READ(other + hours[index])))); \
    pair[half] = wasm_f32x4_demote_f64x2_zero(sum); } \
  const v128_t value = wasm_i64x2_shuffle(pair[0], pair[1], 0, 2); if (values) wasm_v128_store(values + tile, value); \
  v128_t number = wasm_i32x4_splat(0); for (int32_t border = 0; border < border_count; border++) number = wasm_i32x4_sub(number, wasm_f32x4_ge(value, wasm_f32x4_splat(borders[border]))); \
  number = wasm_i16x8_narrow_i32x4(number, number); wasm_v128_store32_lane(numbers + tile, wasm_u8x16_narrow_i16x8(number, number), 0); \
  low = wasm_f32x4_pmin(low, value); high = wasm_f32x4_pmax(high, value); }
#define F(at) (double)((const float *)sums)[at]
#define S(at) (double)((const uint16_t *)sums)[at]
// tiles: a multiple of four (room beyond the last tile is needed). extremes: smallest and largest value, gaps not yet taken out.
EXPORT(recolour) void recolour(int32_t kind, const void *sums, int32_t tiles, const double *factors, const int32_t *hours, int32_t hour_count, const float *borders, int32_t border_count, float *values, uint8_t *numbers, float *extremes) {
  v128_t low = wasm_f32x4_splat(1e30f), high = wasm_f32x4_splat(-1e30f);
  if (kind) { LOOP(S) } else { LOOP(F) }
  wasm_v128_store(extremes, low); wasm_v128_store(extremes + 4, high);
}
