// A two-layer file for the hourly means of a list of places (trial; see README.md in this folder).
// Layer 1: for the stations that matter, the hourly mean from (or to) the station itself.
// Layer 2: for every tile, 24 small corrections to "walk to the station + value of the station, the best of its stations",
// which both sides work out from the walking tables. Encoder and decoder run the same arithmetic (32-bit floats, no
// contraction, no library functions), so what is read back is the same on every device.
// Nothing here knows tile or station numbers: the order comes from the tile list and the access lists that are passed in.
#include <stddef.h>
#include <stdint.h>
#define HOURS 24
#define INLINE static inline __attribute__((always_inline))
#ifdef __wasm__
#define EXPORT(name) __attribute__((export_name(#name)))
extern uint8_t __heap_base; static size_t heap_at = 0;
static void *take(size_t bytes) { if (!heap_at) heap_at = ((size_t)&__heap_base + 15) & ~(size_t)15; size_t at = heap_at, end = at + ((bytes + 15) & ~(size_t)15), pages = __builtin_wasm_memory_size(0);
    if (end > pages << 16 && __builtin_wasm_memory_grow(0, ((end + 65535) >> 16) - pages) == (size_t)-1) return 0; heap_at = end; return (void *)at; }
EXPORT(allocate) void *allocate(size_t bytes) { return take(bytes); }
EXPORT(mark) size_t mark(void) { take(0); return heap_at; }
EXPORT(release) void release(size_t to) { heap_at = to; }
void *memset(void *to, int value, size_t bytes) { return __builtin_memset(to, value, bytes); }
void *memcpy(void *to, const void *from, size_t bytes) { return __builtin_memcpy(to, from, bytes); }
#else
#define EXPORT(name)
#include <stdlib.h>
static void *take(size_t bytes) { return malloc(bytes + 16); }
#endif

// ---- the scale: a step of 1 is 3 minutes up to 150 minutes and 2% beyond ----
// Tables with straight lines in between; the exponential is worked out by multiplying, the same everywhere.
#define SCALE_TOP 164
static float to_minutes[SCALE_TOP * 32 + 2], to_scale[1441 * 4 + 2];
static void make_scale(void) {
    double value = 150, factor = 1.0006251953938802;               // e^(1/1600): 50 units per e-fold, 32 entries per unit
    for (int index = 0; index < SCALE_TOP * 32 + 2; index++) { if (index <= 1600) to_minutes[index] = index * (3.0f / 32); else { value *= factor; to_minutes[index] = (float)value; } }
    for (int index = 0, at = 0; index < 1441 * 4 + 2; index++) {
        const float minutes = index * 0.25f;
        while (at < SCALE_TOP * 32 && to_minutes[at + 1] < minutes) at++;
        to_scale[index] = (at + (minutes - to_minutes[at]) / (to_minutes[at + 1] - to_minutes[at])) / 32;
    }
}
INLINE float scale_of(float minutes) { if (!(minutes > 0)) return 0; if (minutes > 1440) minutes = 1440; const float x = minutes * 4; const int i = (int)x; return to_scale[i] + (x - i) * (to_scale[i + 1] - to_scale[i]); }
INLINE float minutes_of(float scale) { if (!(scale > 0)) return 0; if (scale > 163.09f) scale = 163.09f; const float x = scale * 32; const int i = (int)x; return to_minutes[i] + (x - i) * (to_minutes[i + 1] - to_minutes[i]); }

// ---- range coder (binary, adaptive; the carry scheme of LZMA), a probability is the mean of a quick and a slow one ----
typedef struct { uint16_t quick, slow; } Model;
static uint8_t *coded; static size_t coded_at, coded_size; static uint64_t low; static uint32_t range, code; static uint8_t cache; static uint32_t cache_size;
static void encoder_start(uint8_t *to) { coded = to; coded_at = 0; low = 0; range = 0xFFFFFFFF; cache = 0; cache_size = 1; }
static void shift_low(void) { if ((uint32_t)low < 0xFF000000u || (low >> 32)) { uint8_t byte = cache; do { coded[coded_at++] = (uint8_t)(byte + (uint8_t)(low >> 32)); byte = 0xFF; } while (--cache_size); cache = (uint8_t)(low >> 24); } cache_size++; low = (uint32_t)low << 8; }
INLINE uint8_t next_byte(void) { return coded_at < coded_size ? coded[coded_at++] : (coded_at++, 0); }
static void decoder_start(uint8_t *from, size_t size) { coded = from; coded_size = size; coded_at = 1; range = 0xFFFFFFFF; code = 0; for (int i = 0; i < 4; i++) code = code << 8 | next_byte(); }
INLINE int bit(const int encode, Model *model, int value) {
    const uint32_t one = ((uint32_t)model->quick + model->slow) >> 5, bound = (range >> 12) * (one < 16 ? 16 : one > 4080 ? 4080 : one);  // probability of 1, 12 bits
    if (encode) { if (value) range = bound; else { low += bound; range -= bound; } } else if (code < bound) { range = bound; value = 1; } else { code -= bound; range -= bound; value = 0; }
    if (value) { model->quick += (65535 - model->quick) >> 4; model->slow += (65535 - model->slow) >> 7; } else { model->quick -= model->quick >> 4; model->slow -= model->slow >> 7; }
    while (range < 1u << 24) { range <<= 8; if (encode) shift_low(); else code = code << 8 | next_byte(); }
    return value;
}
INLINE int plain_bit(const int encode, int value) {
    range >>= 1;
    if (encode) { if (value) low += range; } else { value = code >= range; if (value) code -= range; }
    while (range < 1u << 24) { range <<= 8; if (encode) shift_low(); else code = code << 8 | next_byte(); }
    return value;
}

// ---- 24 corrections as a few numbers: their share in each of 24 typical daily courses, the most important first ----
#define UNARY 14
typedef struct { Model more[HOURS][8][5], is_zero[HOURS][8][5], larger[HOURS][8][5][UNARY]; float course[HOURS][HOURS], step; } Layer;
static void layer_start(Layer *layer) { Model *model = (Model *)layer; for (size_t i = 0; i < offsetof(Layer, course) / sizeof(Model); i++) model[i].quick = model[i].slow = 32768; }
// Returns the sum of the sizes. quantity: in (encode) or out (decode).
INLINE int code_quantities(const int encode, Layer *layer, int activity, int *quantity, int *last_used) {
    int last = -1, sum = 0, before = 1;
    if (encode) for (int i = 0; i < HOURS; i++) if (quantity[i]) last = i;
    for (int i = 0; i < HOURS; i++) {
        const int near = sum > 4 ? 4 : sum;
        if (before && !bit(encode, &layer->more[i][activity][near], last >= i)) { if (!encode) for (int j = i; j < HOURS; j++) quantity[j] = 0; break; }
        int size = 0, negative = 0;
        if (encode) { negative = quantity[i] < 0; size = negative ? -quantity[i] : quantity[i]; }
        if (bit(encode, &layer->is_zero[i][activity][near], size != 0)) {
            negative = plain_bit(encode, negative);
            Model *larger = layer->larger[i][activity][near]; int rest = encode ? size - 1 : 0, step = 0;
            if (encode) { while (step < UNARY && bit(1, &larger[step], rest > step)) step++; } else { while (step < UNARY && bit(0, &larger[step], 0)) step++; rest = step; }
            if (step == UNARY) {                                   // rare and large: digits in unary, then the digits
                int over = encode ? rest - UNARY + 1 : 0, digits = 0;
                if (encode) { while (over >> (digits + 1)) digits++; for (int j = 0; j < digits; j++) plain_bit(1, 1); plain_bit(1, 0); for (int j = digits - 1; j >= 0; j--) plain_bit(1, over >> j & 1); }
                else { while (digits < 20 && plain_bit(0, 0)) digits++; over = 1; for (int j = 0; j < digits; j++) over = over << 1 | plain_bit(0, 0); rest = over + UNARY - 1; }
            }
            if (!encode) size = rest + 1;
            last = encode ? last : i;
        }
        if (!encode) quantity[i] = negative ? -size : size;
        before = size; sum += size;
    }
    *last_used = last;
    return sum;
}
INLINE int class_of(float activity) { return activity < 0.0625f ? 0 : activity < 0.1875f ? 1 : activity < 0.375f ? 2 : activity < 0.75f ? 3 : activity < 1.25f ? 4 : activity < 2.25f ? 5 : activity < 4 ? 6 : 7; }

#ifndef __wasm__
#include "listcodec_encoder.h"
#else
#define choose_quantities(...) ((void)0)
#endif

// ---- the lists that both sides work with ----
#define RING 8
#define CELLS 2048
#define STATION_NEIGHBOURS 4
typedef struct { int32_t tile_count, station_limit; const int32_t *offsets, *stations; const uint16_t *seconds; const int32_t *latitude, *longitude; const uint8_t *round; } Tiles;
// round: per tile 0 or 1. The tiles of round 0 (the coarse tile set) come first in the file, with the stations they name, and can be
// read without knowing anything of the others.

// What layer 2 works with. The tiles are done by a function called once per tile, not by one long loop: a browser swaps a
// function for its fast version only between two calls.
static size_t round_0_bytes;                                       // encoder: where round 0 ends in the coded stream
static struct { int to_place; const int32_t *starts, *ends, *before_here, *of_entry; const float *walks, *station_minutes, *exact; float *walk_here, *share_here; int32_t (*ring)[RING]; uint8_t *ring_at, *activities; int8_t *corrections; uint16_t *result; Layer *layer; } work;
INLINE void do_tile(const int encode, const int32_t tile) {
    const int to_place = work.to_place; const int32_t *starts = work.starts, *ends = work.ends, *before_here = work.before_here, *of_entry = work.of_entry; const float *walks = work.walks, *station_minutes = work.station_minutes, *exact = work.exact; float *walk_here = work.walk_here, *share_here = work.share_here;
    int32_t (*ring)[RING] = work.ring; uint8_t *ring_at = work.ring_at, *activities = work.activities; int8_t *corrections = work.corrections; uint16_t *result = work.result; Layer *tiles_layer = work.layer; (void)exact;
    const int32_t first = starts[tile], end = ends[tile]; float best[HOURS], model[HOURS]; int32_t chosen[HOURS];
    for (int h = 0; h < HOURS; h++) { best[h] = 1440; chosen[h] = -1; }
    for (int32_t e = first; e < end; e++) {
        const float *value = station_minutes + HOURS * (size_t)of_entry[e], walk = walks[e]; float through[HOURS];
        walk_here[of_entry[e]] = walk; share_here[of_entry[e]] = 0.02f;
        if (!to_place) for (int h = 0; h < HOURS; h++) through[h] = value[h] + walk;
        else {                                                 // on the way to the station the clock moves on: part of the hour falls into the next one
            const int later = (int)(walk * (1.0f / 60)); const float next_part = walk * (1.0f / 60) - later, this_part = 1 - next_part; float turned[HOURS + 1];
            if (!later) { __builtin_memcpy(turned, value, sizeof(float) * HOURS); turned[HOURS] = value[0]; } else for (int h = 0; h <= HOURS; h++) turned[h] = value[(h + later) % HOURS];
            for (int h = 0; h < HOURS; h++) through[h] = walk + this_part * turned[h] + next_part * turned[h + 1];
        }
        for (int h = 0; h < HOURS; h++) { chosen[h] = through[h] < best[h] ? of_entry[e] : chosen[h]; best[h] = through[h] < best[h] ? through[h] : best[h]; }
    }
    for (int h = 0; h < HOURS; h++) { model[h] = scale_of(best[h]); if (chosen[h] >= 0) share_here[chosen[h]] += 1.0f / 24; }
    // what the prediction was off by at earlier tiles with the same stations, the most alike counting most
    int32_t others[4 + 2 * RING]; int other_count = 0;
    for (int32_t other = before_here[tile]; other_count < 4 && other >= 0; other = before_here[other]) others[other_count++] = other;
    for (int32_t e = first; e < end && e < first + 2; e++) for (int j = 0; j < RING; j++) { const int32_t other = ring[of_entry[e]][j]; if (other < 0) continue; int known = 0; for (int i = 0; i < other_count; i++) known |= others[i] == other; if (!known) others[other_count++] = other; }
    float guess[HOURS], weights = 0, activity = 0; for (int h = 0; h < HOURS; h++) guess[h] = 0;
    for (int i = 0; i < other_count; i++) {
        float share = 0, sum = 0, squares = 0;
        for (int32_t e = starts[others[i]]; e < ends[others[i]]; e++) { const float walk = walk_here[of_entry[e]]; if (walk < 0) continue; const float p = share_here[of_entry[e]], d = walk - walks[e]; share += p; sum += p * d; squares += p * d * d; }
        float unlike = 1000;
        if (share > 0) { const float mean = sum / share, spread = squares / share - mean * mean, missing = share < 1 ? 1 - share : 0; unlike = 0.1f + 0.1f * (spread > 0 ? spread : 0) + 0.02f * mean * mean + 40 * missing * missing; }
        const float weight = 1 / unlike; const int8_t *from = corrections + HOURS * (size_t)others[i]; weights += weight; activity += weight * activities[others[i]];
        for (int h = 0; h < HOURS; h++) guess[h] += weight * from[h];
    }
    if (other_count) { const float share = 0.0625f / (weights + 0.05f); activity /= weights; for (int h = 0; h < HOURS; h++) guess[h] *= share; }
    int quantity[HOURS], last; const int activity_class = class_of(activity * 0.25f);
    if (encode) { float want[HOURS]; for (int h = 0; h < HOURS; h++) want[h] = scale_of(exact[(size_t)tile * HOURS + h]) - (model[h] + guess[h] > 0 ? model[h] + guess[h] : 0); choose_quantities(tiles_layer, activity_class, want, quantity, exact + (size_t)tile * HOURS, 0); }
    const int sum = code_quantities(encode, tiles_layer, activity_class, quantity, &last); activities[tile] = sum > 255 ? 255 : sum;
    for (int q = 0; q <= last; q++) if (quantity[q]) { const float amount = quantity[q] * tiles_layer->step; for (int h = 0; h < HOURS; h++) guess[h] += amount * tiles_layer->course[q][h]; }
    int8_t *kept_here = corrections + HOURS * (size_t)tile; uint16_t *out = result + HOURS * (size_t)tile;
    for (int h = 0; h < HOURS; h++) { float g = guess[h] * 16; g = g < -127 ? -127 : g > 127 ? 127 : g; kept_here[h] = (int8_t)(int)(g < 0 ? g - 0.5f : g + 0.5f); }
    for (int h = 0; h < HOURS; h++) out[h] = (uint16_t)(minutes_of(model[h] + guess[h]) * 16 + 0.5f);
    for (int32_t e = first; e < end; e++) { const int32_t s = of_entry[e]; walk_here[s] = -1; ring[s][ring_at[s]] = tile; ring_at[s] = (ring_at[s] + 1) % RING; }
}
static __attribute__((noinline)) void read_tile(int32_t tile) { do_tile(0, tile); }
#ifndef __wasm__
static __attribute__((noinline)) void write_tile(int32_t tile) { do_tile(1, tile); }
#else
#define write_tile(tile) ((void)0)
#endif

// exact, station_exact: encoder only, in minutes. keep: encoder only, per station whether it is in layer 1.
// result: 24 values per tile in 1/16 minutes. Returns 0, or -1 without memory.
INLINE int run(const int encode, const Tiles *tiles, int to_place, Layer *stations_layer, Layer *tiles_layer, const float *exact, const float *station_exact, const uint8_t *keep, uint16_t *result) {
    const int32_t tile_count = tiles->tile_count, station_limit = tiles->station_limit, *offsets = tiles->offsets;
    // stations in the order in which the tiles name them, each at the place of the tile that is nearest to it
    int32_t *order = take(4 * (size_t)station_limit), *number = take(4 * (size_t)station_limit), *home = take(4 * (size_t)station_limit); uint16_t *nearest = take(2 * (size_t)station_limit);
    if (!order || !number || !home || !nearest) return -1;
    for (int32_t s = 0; s < station_limit; s++) { number[s] = -1; nearest[s] = 65535; }
    int32_t seen = 0, kept = 0, most = 0, *place = take(4 * (size_t)station_limit), *before_here = take(4 * (size_t)tile_count);    // before_here: the tile before it in its round (round 1: in the whole list)
    if (!place || !before_here) return -1;
    for (int32_t s = 0; s < station_limit; s++) place[s] = -1;
    int32_t first_of_round[3] = { 0, 0, 0 };
    for (int round = 0, last = -1; round < 2; round++) for (int32_t tile = 0; tile < tile_count; tile++) {
        if (tiles->round[tile] != round) continue;
        if (!round) { before_here[tile] = last; last = tile; } else before_here[tile] = tile - 1;
        for (int32_t e = offsets[tile]; e < offsets[tile + 1]; e++) { const int32_t s = tiles->stations[e];
            if (place[s] < 0) { place[s] = seen; order[seen++] = s; home[s] = tile; nearest[s] = tiles->seconds[e]; } else if (place[s] >= first_of_round[round] && tiles->seconds[e] < nearest[s]) { nearest[s] = tiles->seconds[e]; home[s] = tile; } }
        first_of_round[round + 1] = seen;
    }
    if (first_of_round[2] < first_of_round[1]) first_of_round[2] = first_of_round[1];
    most = seen;
    Model keep_models[4]; for (int i = 0; i < 4; i++) keep_models[i].quick = keep_models[i].slow = 32768;
    // layer 1
    float *station_scale = take(4 * HOURS * (size_t)most), *station_minutes = take(4 * HOURS * (size_t)most); uint8_t *station_activity = take(most);
    int32_t *cell = take(4 * CELLS * CELLS), *next = take(4 * (size_t)most); float *east = take(4 * (size_t)most), *north = take(4 * (size_t)most);
    if (!station_scale || !station_minutes || !station_activity || !cell || !next || !east || !north) return -1;
    for (int32_t i = 0; i < CELLS * CELLS; i++) cell[i] = -1;
    int32_t west = 0x7fffffff, south = 0x7fffffff;
    for (int32_t t = 0; t < tile_count; t++) if (!tiles->round[t]) { if (tiles->longitude[t] < west) west = tiles->longitude[t]; if (tiles->latitude[t] < south) south = tiles->latitude[t]; }
    int32_t *starts = take(4 * (size_t)tile_count), *ends = take(4 * (size_t)tile_count), *of_entry = take(4 * (size_t)offsets[tile_count]), (*ring)[RING] = take(4 * RING * (size_t)most); uint8_t *ring_at = take(most), *activities = take(tile_count); float *walks = take(4 * (size_t)offsets[tile_count]), *walk_here = take(4 * (size_t)most), *share_here = take(4 * (size_t)most);
    int8_t *corrections = take(HOURS * (size_t)tile_count);        // in 1/16 of the scale, so at most 8 units
    if (!starts || !ends || !of_entry || !ring || !ring_at || !activities || !walks || !walk_here || !share_here || !corrections) return -1;
    int32_t entries = 0;
    for (int32_t s = 0; s < most; s++) { ring_at[s] = 0; walk_here[s] = -1; for (int j = 0; j < RING; j++) ring[s][j] = -1; }
    for (int round = 0; round < 2; round++) {
    // which of the stations that this round names first are in the file
    const int32_t kept_before = kept;
    for (int32_t i = first_of_round[round], before = 0; i < first_of_round[round + 1]; i++) { const int32_t s = order[i]; const int is_kept = bit(encode, &keep_models[before & 3], encode ? keep[s] : 0); before = before << 1 | is_kept; number[s] = is_kept ? kept : -1; if (is_kept) order[kept++] = s; }
    for (int32_t i = kept_before; i < kept; i++) {
        const int32_t tile = home[order[i]]; const float x = east[i] = (float)(tiles->longitude[tile] - west + 100000) * 70e-7f, y = north[i] = (float)(tiles->latitude[tile] - south + 100000) * 111.2e-7f;    // kilometres
        int column = (int)(x * 2), row = (int)(y * 2); column = column < 0 ? 0 : column < CELLS ? column : CELLS - 1; row = row < 0 ? 0 : row < CELLS ? row : CELLS - 1;
        int32_t near[STATION_NEIGHBOURS]; float distance[STATION_NEIGHBOURS]; int found = 0;
        for (int ring = 0; ring < 14 && !(found == STATION_NEIGHBOURS && ring > 2); ring++) for (int r = row - ring; r <= row + ring; r++) { if (r < 0 || r >= CELLS) continue;
            for (int c = column - ring; c <= column + ring; c += (r == row - ring || r == row + ring || !ring) ? 1 : 2 * ring) { if (c < 0 || c >= CELLS) continue;
                for (int32_t other = cell[r * CELLS + c]; other >= 0; other = next[other]) {
                    const float dx = east[other] - x, dy = north[other] - y, d = dx * dx + dy * dy; int at = found < STATION_NEIGHBOURS ? found++ : STATION_NEIGHBOURS;
                    if (at == STATION_NEIGHBOURS) { if (d >= distance[at - 1]) continue; at--; }
                    while (at > 0 && distance[at - 1] > d) { distance[at] = distance[at - 1]; near[at] = near[at - 1]; at--; }
                    distance[at] = d; near[at] = other;
                } } }
        next[i] = cell[row * CELLS + column]; cell[row * CELLS + column] = i;
        float guess[HOURS], weights = 0, activity = 0; for (int h = 0; h < HOURS; h++) guess[h] = 0;
        for (int j = 0; j < found; j++) { const float weight = 1 / (0.1f + distance[j]); const float *from = station_scale + HOURS * (size_t)near[j]; weights += weight; activity += weight * station_activity[near[j]]; for (int h = 0; h < HOURS; h++) guess[h] += weight * from[h]; }
        if (found) { const float share = 1 / weights; activity *= share; for (int h = 0; h < HOURS; h++) guess[h] *= share; } else for (int h = 0; h < HOURS; h++) guess[h] = 70;
        int quantity[HOURS], last; const int activity_class = class_of(activity * 0.125f);
        if (encode) { float want[HOURS]; for (int h = 0; h < HOURS; h++) want[h] = scale_of(station_exact[(size_t)order[i] * HOURS + h]) - guess[h]; choose_quantities(stations_layer, activity_class, want, quantity, 0, 1); }
        const int sum = code_quantities(encode, stations_layer, activity_class, quantity, &last); station_activity[i] = sum > 255 ? 255 : sum;
        for (int q = 0; q <= last; q++) if (quantity[q]) { const float amount = quantity[q] * stations_layer->step; for (int h = 0; h < HOURS; h++) guess[h] += amount * stations_layer->course[q][h]; }
        float *own = station_scale + HOURS * (size_t)i, *minutes = station_minutes + HOURS * (size_t)i;
        for (int h = 0; h < HOURS; h++) { own[h] = guess[h] < 0 ? 0 : guess[h] > 163.0875f ? 163.0875f : guess[h]; minutes[h] = minutes_of(own[h]); }
    }
    // the access lists of the round's tiles with the stations of layer 1 only
    for (int32_t tile = 0; tile < tile_count; tile++) { if (tiles->round[tile] != round) continue; starts[tile] = entries; for (int32_t e = offsets[tile]; e < offsets[tile + 1]; e++) if (number[tiles->stations[e]] >= 0) { of_entry[entries] = number[tiles->stations[e]]; walks[entries++] = tiles->seconds[e] * (1.0f / 60); } ends[tile] = entries; }
    // layer 2
    work.to_place = to_place; work.starts = starts; work.ends = ends; work.before_here = before_here; work.of_entry = of_entry; work.walks = walks; work.station_minutes = station_minutes; work.exact = exact; work.walk_here = walk_here; work.share_here = share_here;
    work.ring = ring; work.ring_at = ring_at; work.activities = activities; work.corrections = corrections; work.result = result; work.layer = tiles_layer;
    for (int32_t tile = 0; tile < tile_count; tile++) if (tiles->round[tile] == round) { if (encode) write_tile(tile); else read_tile(tile); }
    if (encode && !round) round_0_bytes = coded_at;
    }
    return 0;
}

// File: the two tables of daily courses (24 x 24 numbers of 8 bits, in 1/127), the two steps (32-bit floats), the coded stream.
static Layer stations_layer, tiles_layer;
#define HEAD (2 * HOURS * HOURS + 8)
EXPORT(decode) int decode(uint8_t *file, size_t size, int to_place, int32_t tile_count, int32_t station_limit, const int32_t *offsets, const int32_t *stations, const uint16_t *seconds, const int32_t *latitude, const int32_t *longitude, const uint8_t *round, uint16_t *result) {
    if (size < HEAD + 5) return -2;
    make_scale(); layer_start(&stations_layer); layer_start(&tiles_layer);
    for (int i = 0; i < HOURS * HOURS; i++) { stations_layer.course[i / HOURS][i % HOURS] = (int8_t)file[i] * (1.0f / 127); tiles_layer.course[i / HOURS][i % HOURS] = (int8_t)file[HOURS * HOURS + i] * (1.0f / 127); }
    __builtin_memcpy(&stations_layer.step, file + 2 * HOURS * HOURS, 4); __builtin_memcpy(&tiles_layer.step, file + 2 * HOURS * HOURS + 4, 4);
    decoder_start(file + HEAD, size - HEAD);
    const Tiles tiles = { tile_count, station_limit, offsets, stations, seconds, latitude, longitude, round };
    const int failed = run(0, &tiles, to_place, &stations_layer, &tiles_layer, 0, 0, 0, result);
    return failed ? failed : coded_at > coded_size + 4 ? -2 : 0;
}
