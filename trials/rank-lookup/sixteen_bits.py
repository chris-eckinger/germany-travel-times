# Tried and dropped: distances in 16 bits, eight at a time. Writes engine/walks16.c and page16.c into a copy of the project: python3 sixteen_bits.py COPY
import sys
R=sys.argv[1]
s=open(R+'/engine/walks.c').read()
a=s.index("static volatile int32_t fetched;")
new='''// ---- eight at a time: distances from a common base in 16 bits ("frame of reference")
#include <wasm_simd128.h>
static uint16_t near_rows[ROW_ROOM + 8], near_best[AXIS_ROOM + 256], near_seconds[AXIS_ROOM + 256];
static int32_t base[AXIS_ROOM + 256], padded_axis[AXIS_ROOM + 256];
static int32_t tiles_near, tiles_far, tiles_limited;                       // counted for the trial only
EXPORT(count_of) int32_t count_of(int32_t which) { return which == 0 ? tiles_near : which == 1 ? tiles_far : tiles_limited; }
#define LOAD(p) wasm_v128_load(p)
static inline __attribute__((always_inline)) void find_near(int32_t width, int32_t count, const uint8_t *numbers, const uint16_t *seconds, const int32_t *row_of) {
#define ROW(index) near_rows + row_of[numbers[index]]
#define PLUS(row, walk) wasm_u16x8_add_sat(LOAD(row + at), walk)
    int32_t index = 0;
    if (count & 1) { const uint16_t *a = ROW(0); const v128_t walk_a = wasm_u16x8_splat(seconds[0]); index = 1; for (int32_t at = 0; at < width; at += 8) wasm_v128_store(near_best + at, PLUS(a, walk_a)); }
    else { const uint16_t *a = ROW(0), *b = ROW(1); const v128_t walk_a = wasm_u16x8_splat(seconds[0]), walk_b = wasm_u16x8_splat(seconds[1]); index = 2; for (int32_t at = 0; at < width; at += 8) wasm_v128_store(near_best + at, wasm_u16x8_min(PLUS(a, walk_a), PLUS(b, walk_b))); }
    for (; index < count; index += 2) {
        const uint16_t *a = ROW(index), *b = ROW(index + 1); const v128_t walk_a = wasm_u16x8_splat(seconds[index]), walk_b = wasm_u16x8_splat(seconds[index + 1]);
        for (int32_t at = 0; at < width; at += 8) wasm_v128_store(near_best + at, wasm_u16x8_min(LOAD(near_best + at), wasm_u16x8_min(PLUS(a, walk_a), PLUS(b, walk_b))));
    }
#undef ROW
}
// As sums_to_place, from base and near_best. Returns 0 when a distance beyond 16 bits could matter. The latest leaving second never falls
// along the axis, so eight entries can be passed over when the last of them adds nothing.
static inline __attribute__((always_inline)) int32_t near_sums_to_place(int32_t axis_count, const int32_t limited, int32_t limit, int32_t *longest, uint16_t *minutes) {
    int32_t second = 0, hour = 0, hour_end = 3600, most = 0; uint32_t sum = 0;
    for (int32_t at = 0; at <= axis_count; at++) {
        while (at + 8 <= axis_count && base[at + 7] - near_best[at + 7] < second) at += 8;
        const int32_t leave = at < axis_count ? base[at] - near_best[at] : DAY_SECONDS, arrival = at < axis_count ? axis[at] : NO_ARRIVAL;
        if (leave < second) continue;
        if (at < axis_count && near_best[at] == 65535) return 0;
        if (arrival - second > most) most = arrival - second;
        while (leave >= hour_end - 1) {
            sum += limited ? part_with_limit(second, hour_end - second, arrival, limit) : (uint32_t)(hour_end - second) * (uint32_t)arrival;
            minutes[hour] = minutes_from_sum(sum, hour);
            second = hour_end; hour_end += 3600; sum = 0; if (++hour == 24) { *longest = most; return 1; }
        }
        sum += limited ? part_with_limit(second, leave + 1 - second, arrival, limit) : (uint32_t)(leave + 1 - second) * (uint32_t)arrival;
        second = leave + 1;
    }
    return 1;
}

'''
t=s[a:]
t=t.replace("const int32_t axis_count = read_axis(), width = (axis_count + 3) & ~3;","int32_t axis_count = read_axis(); const int32_t width_before = axis_count + 200;")
t=t.replace("(size_t)width * (size_t)rows_used > ROW_ROOM","(size_t)width_before * (size_t)rows_used > ROW_ROOM")
i=t.index("    // 2. the rows"); j=t.index("static __attribute__((noinline)) void block_values_to_place(const WalkBlock *block",i)
body='''    // 2. the rows. From the place every hour starts at a multiple of eight: empty stretches go in front of its first one.
    int32_t hour_from[25];
    if (!to_place) {
        int32_t out = 0, at = 0; hour_from[0] = 0;
        for (int32_t hour = 0; hour < 24; hour++) {
            int32_t end = at; while (axis[end] != (hour + 1) * 3600 - 1) end++;
            end++;
            for (int32_t empty = (at - end) & 7; empty > 0; empty--) padded_axis[out++] = -1;
            while (at < end) padded_axis[out++] = axis[at++];
            hour_from[hour + 1] = out;
        }
        axis_count = out;
    }
    const int32_t *line = to_place ? axis : padded_axis, width = (axis_count + 7) & ~7;
    int32_t row = 0;
    for (int32_t number = 0; number < stations_here; number++) {
        if (row_of[number] < 0) continue;
        const int32_t *key = stair_key + row_of[number], *value = stair_value + row_of[number]; const int32_t added = added_seconds(block->stations[number]); int32_t *out = rows + row, step = 0;
        if (to_place) for (int32_t at = 0; at < axis_count; at++) { step += value[step] == line[at]; out[at] = key[step] - added; }
        else for (int32_t at = 0; at < axis_count; at++) { out[at] = value[step] + added; step += key[step] == line[at]; }
        for (int32_t at = axis_count; at < width; at++) out[at] = 0;
        if (row == 0) for (int32_t at = 0; at < width; at += 4) wasm_v128_store(base + at, LOAD(out + at));
        else if (to_place) for (int32_t at = 0; at < width; at += 4) wasm_v128_store(base + at, wasm_i32x4_max(LOAD(base + at), LOAD(out + at)));
        else for (int32_t at = 0; at < width; at += 4) wasm_v128_store(base + at, wasm_i32x4_min(LOAD(base + at), LOAD(out + at)));
        row_of[number] = row; row += width;
    }
    for (int32_t first = 0; first < row; first += width) for (int32_t at = 0; at < width; at += 8) {
        const v128_t a = LOAD(rows + first + at), b = LOAD(rows + first + at + 4), c = LOAD(base + at), d = LOAD(base + at + 4);
        wasm_v128_store(near_rows + first + at, to_place ? wasm_u16x8_narrow_i32x4(wasm_i32x4_sub(c, a), wasm_i32x4_sub(d, b)) : wasm_u16x8_narrow_i32x4(wasm_i32x4_sub(a, c), wasm_i32x4_sub(b, d)));
    }
    uint32_t base_sum[24]; int32_t most_base = 0;
    if (!to_place) {
        int32_t before = 0;
        for (int32_t at = 0; at < axis_count; at++) { stretch_start[at] = before; stretch_seconds[at] = line[at] < 0 ? 0 : line[at] + 1 - before; near_seconds[at] = (uint16_t)stretch_seconds[at]; before += stretch_seconds[at]; if (base[at] - stretch_start[at] > most_base) most_base = base[at] - stretch_start[at]; }
        for (int32_t hour = 0; hour < 24; hour++) { uint32_t sum = 0; for (int32_t at = hour_from[hour]; at < hour_from[hour + 1]; at++) sum += (uint32_t)stretch_seconds[at] * (uint32_t)base[at]; base_sum[hour] = sum; }
    }
    // 3. the tiles
    for (int32_t index = 0; index < chosen_count; index++) {
        const int32_t first = walk_from[chosen[index]], count = walk_from[chosen[index] + 1] - first, limit = direct_walk_seconds[index] < CEILING_SECONDS ? direct_walk_seconds[index] : CEILING_SECONDS;
        uint16_t *minutes = minutes_out + 24 * (size_t)index;
        if (count == 0) { for (int32_t hour = 0; hour < 24; hour++) minutes[hour] = (uint16_t)((limit + 30) / 60); continue; }
        find_near(width, count, numbers + first, seconds + first, row_of);
        if (to_place) {
            int32_t longest = 0;
            if (near_sums_to_place(axis_count, 0, limit, &longest, minutes) && (longest <= limit || (tiles_limited++, near_sums_to_place(axis_count, 1, limit, &longest, minutes)))) { tiles_near++; continue; }
            tiles_far++; find_best(1, width, count, numbers + first, seconds + first, row_of);
            sums_to_place(axis_count, 0, limit, &longest, minutes);
            if (longest > limit) sums_to_place(axis_count, 1, limit, &longest, minutes);
        } else {
            v128_t farthest = wasm_u16x8_splat(0);
            for (int32_t at = 0; at < width; at += 8) farthest = wasm_u16x8_max(farthest, LOAD(near_best + at));
            uint16_t eight[8]; wasm_v128_store(eight, farthest); int32_t most = 0; for (int32_t lane = 0; lane < 8; lane++) if (eight[lane] > most) most = eight[lane];
            int32_t within = most < 65535 && most + most_base <= limit;
            if (within) tiles_near++;
            else {
                if (most == 65535) { tiles_far++; find_best(0, width, count, numbers + first, seconds + first, row_of); }
                else { tiles_near++; for (int32_t at = 0; at < width; at += 8) { const v128_t here = LOAD(near_best + at); wasm_v128_store(best + at, wasm_i32x4_add(LOAD(base + at), wasm_u32x4_extend_low_u16x8(here))); wasm_v128_store(best + at + 4, wasm_i32x4_add(LOAD(base + at + 4), wasm_u32x4_extend_high_u16x8(here))); } }
                v128_t over = wasm_i32x4_splat(0);
                for (int32_t at = 0; at < width; at += 4) over = wasm_i32x4_max(over, wasm_i32x4_sub(LOAD(best + at), LOAD(stretch_start + at)));
                int32_t four[4]; wasm_v128_store(four, over);
                const int32_t limited = four[0] > limit || four[1] > limit || four[2] > limit || four[3] > limit;
                if (limited || most == 65535) {
                    tiles_limited += limited;
                    for (int32_t hour = 0; hour < 24; hour++) { uint32_t sum = 0; for (int32_t at = hour_from[hour]; at < hour_from[hour + 1]; at++) sum += part_with_limit(stretch_start[at], stretch_seconds[at], best[at], limit); minutes[hour] = minutes_from_sum(sum, hour); }
                    continue;
                }
            }
            for (int32_t hour = 0; hour < 24; hour++) {
                v128_t sum = wasm_i32x4_splat(0);
                for (int32_t at = hour_from[hour]; at < hour_from[hour + 1]; at += 8) { const v128_t a = LOAD(near_best + at), b = LOAD(near_seconds + at); sum = wasm_i32x4_add(sum, wasm_i32x4_add(wasm_u32x4_extmul_low_u16x8(a, b), wasm_u32x4_extmul_high_u16x8(a, b))); }
                uint32_t part[4]; wasm_v128_store(part, sum);
                minutes[hour] = minutes_from_sum(base_sum[hour] + part[0] + part[1] + part[2] + part[3], hour);
            }
        }
    }
}
'''
t=t[:i]+body+t[j:]
s=s[:a]+new+t
s=s.replace("[AXIS_ROOM + 4]","[AXIS_ROOM + 256]")
open(R+'/engine/walks16.c','w').write(s)
open(R+'/engine/page16.c','w').write('#include "engine.c"\n#include "walks16.c"\n')
