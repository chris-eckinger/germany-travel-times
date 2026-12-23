// One place's result, small: per tile its mean (2 bytes) and the number of a day shape (1 byte) that neighbouring tiles share.
// Neighbours mostly use the same stop, so their 24 hours differ only by the walk: the same shape at another height.
// A shape may be shared only while every hour and every part of the day stays within a limit (near-lossless coding, as for medical pictures).
//   value of hour h = mean / 32 + height of the shape at h;  mean 65535: no connection in any hour.
// A shape is written whole (26 bytes: 255, step, 24 heights of 8 bits; -128: no connection in that hour) or as small steps from an
// earlier one of its block with the same gaps (14 bytes: number of that one, step, 24 differences of 4 bits). Steps in quarters of a minute.
// A block holds up to BLOCK tiles and 255 shapes; a block without any connection holds nothing. Changing the hours that count costs
// one sum per shape and one addition per tile; nothing is unpacked.
#include <stdint.h>
#ifndef NO_LIBRARY
#include <stdlib.h>
#include <string.h>
#endif
enum { BLOCK = 4096, SHAPES = 255, WHOLE = 255, GAP = -128, NOTHING = 65535, NO_WAY = 1440, FULL_BYTES = 26, STEP_BYTES = 14 };
typedef struct { float hour_least, hour_share, part_least, part_share; } Limits;
typedef struct { int32_t tiles, shapes, shape_bytes; uint16_t mean[BLOCK]; uint8_t number[BLOCK], shape[SHAPES * FULL_BYTES]; } Packed;
// The parts of the day and their weights in "Overall" (6-9 twice, 10-15 once, 16-19 twice); the night has none.
static const int PART_OF[24] = { 3,3,3,3,3,3, 0,0,0,0, 1,1,1,1,1,1, 2,2,2,2, 3,3,3,3 };
static const float PART_HOURS[4] = { 4, 6, 4, 10 }, PART_WEIGHT[4] = { .4f, .2f, .4f, 0 };
typedef float Four __attribute__((vector_size(16), aligned(4)));
static float size_of(float v) { return v < 0 ? -v : v; }
static int nearest(float v) { return (int)(v < 0 ? v - .5f : v + .5f); }

static float middle(const float *v) {                                                            // the mean as "Overall" counts it, over the hours with a connection
    float sum = 0, all = 0;
    for (int h = 0; h < 24; h++) if (v[h] < NO_WAY) { float w = PART_WEIGHT[PART_OF[h]] / PART_HOURS[PART_OF[h]] + 1e-6f; sum += w * v[h]; all += w; }
    return all > 0 ? sum / all : -1;
}
// v: the hours; most: how far each hour may be off, and each part's sum; mask: the hours without a connection. sum: the shape's heights added up
// by part, need: the same for the tile. The four parts are compared first: that rules out most shapes at once.
static int fits(const float *v, float mean, const float *height, const float *sum, const float *need, const float *most, const float *most_part, uint32_t mask) {
    Four d = *(const Four *)sum - *(const Four *)need, l = *(const Four *)most_part; __typeof__(d > l) far = (d > l) | (-d > l);
    if (far[0] | far[1] | far[2] | far[3]) return 0;
    for (int h = 0; h < 24; h++) { if (mask >> h & 1) continue; float e = mean + height[h] - v[h]; if (e > most[h] || e < -most[h]) return 0; }
    return 1;
}
static void add_up(const float *height, float *sum) { for (int p = 0; p < 4; p++) sum[p] = 0; for (int h = 0; h < 24; h++) sum[PART_OF[h]] += height[h]; }
// Packs up to BLOCK tiles of 24 hours; returns how many it took (fewer when the shapes ran out).
static int pack_block(const float *hours, int count, const Limits *l, Packed *b) {
    static float height[SHAPES][24], sum[SHAPES][4]; static uint32_t gaps[SHAPES]; int n = 0, shapes = 0, last = 0, at = 0, any = 0;
    if (count > BLOCK) count = BLOCK;
    for (; n < count; n++) {
        const float *v = hours + 24 * (long)n; float m = middle(v), most[24], own[4] = { 0 }, need[4] = { 0 }, most_part[4]; uint32_t mask = 0; b->number[n] = 0;
        if (m < 0) { b->mean[n] = NOTHING; continue; }
        any = 1; b->mean[n] = (uint16_t)nearest(m * 32); m = b->mean[n] / 32.f;
        for (int h = 0; h < 24; h++) { if (v[h] >= NO_WAY) { mask |= 1u << h; continue; } most[h] = l->hour_share * v[h]; if (most[h] < l->hour_least) most[h] = l->hour_least; own[PART_OF[h]] += v[h]; need[PART_OF[h]] += v[h] - m; }
        for (int p = 0; p < 4; p++) { most_part[p] = l->part_share * own[p]; if (most_part[p] < l->part_least * PART_HOURS[p]) most_part[p] = l->part_least * PART_HOURS[p]; }
        int s = -1; if (shapes && gaps[last] == mask && fits(v, m, height[last], sum[last], need, most, most_part, mask)) s = last;
        for (int k = shapes - 1; s < 0 && k >= 0; k--) if (gaps[k] == mask && fits(v, m, height[k], sum[k], need, most, most_part, mask)) s = k;
        if (s < 0) {
            if (shapes == SHAPES) break;
            s = shapes++; gaps[s] = mask; uint8_t *put = b->shape + at; float *new = height[s], least = 1e9f; int from = -1, step;
            for (int k = 0; k < s; k++) if (gaps[k] == mask) { float far = 0; for (int h = 0; h < 24 && far < least; h++) if (!(mask >> h & 1)) { float d = size_of(v[h] - m - height[k][h]); if (d > far) far = d; } if (far < least) { least = far; from = k; } }
            if (from >= 0) {
                step = (int)(least * 4 / 7) + 1; int ok = step < 256;
                if (ok) { for (int h = 0; h < 24; h++) new[h] = mask >> h & 1 ? 0 : height[from][h] + nearest((v[h] - m - height[from][h]) * 4 / step) * step * .25f; add_up(new, sum[s]); ok = fits(v, m, new, sum[s], need, most, most_part, mask); }
                if (ok) { put[0] = (uint8_t)from; put[1] = (uint8_t)step; for (int h = 0; h < 24; h += 2) { int x = mask >> h & 1 ? 0 : nearest((v[h] - m - height[from][h]) * 4 / step), y = mask >> (h + 1) & 1 ? 0 : nearest((v[h + 1] - m - height[from][h + 1]) * 4 / step); put[2 + h / 2] = (uint8_t)((x & 15) | (y & 15) << 4); } at += STEP_BYTES; }
                else from = -1;
            }
            if (from < 0) {
                float far = 0; for (int h = 0; h < 24; h++) if (!(mask >> h & 1) && size_of(v[h] - m) > far) far = size_of(v[h] - m);
                step = (int)(far * 4 / 127) + 1; put[0] = WHOLE; put[1] = (uint8_t)step;
                for (int h = 0; h < 24; h++) { int x = mask >> h & 1 ? GAP : nearest((v[h] - m) * 4 / step); put[2 + h] = (uint8_t)(int8_t)x; new[h] = mask >> h & 1 ? 0 : x * step * .25f; } at += FULL_BYTES; add_up(new, sum[s]);
            }
        }
        b->number[n] = (uint8_t)(last = s);
    }
    b->tiles = n; b->shapes = any ? shapes : 0; b->shape_bytes = any ? at : 0; return n;
}
static long bytes_of(const Packed *b) { return 8 + (b->shapes ? 3 * (long)b->tiles + b->shape_bytes : 0); }
// The value of every tile for these shares of the hours (sum 1); NO_WAY where an hour that counts has no connection.
static void values_of(const Packed *b, const float *share, float *out) {
    if (!b->shapes) { for (int t = 0; t < b->tiles; t++) out[t] = NO_WAY; return; }
    float height[256]; const uint8_t *at = b->shape;
    for (int s = 0; s < b->shapes; s++) {
        float sum = 0, step = at[1] * .25f;
        if (at[0] == WHOLE) { for (int h = 0; h < 24; h++) if (share[h] > 0) sum += (int8_t)at[2 + h] == GAP ? 1e9f : share[h] * (int8_t)at[2 + h]; height[s] = sum * step; at += FULL_BYTES; }
        else { for (int h = 0; h < 24; h++) { int d = at[2 + h / 2] >> (h & 1) * 4 & 15; sum += share[h] * (float)(d > 7 ? d - 16 : d); } height[s] = height[at[0]] + sum * step; at += STEP_BYTES; }
    }
    for (int t = 0; t < b->tiles; t++) { float v = b->mean[t] * (1 / 32.f) + height[b->number[t]]; out[t] = b->mean[t] == NOTHING || v > NO_WAY ? NO_WAY : v; }
}
