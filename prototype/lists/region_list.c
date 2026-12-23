// The file for the hourly means of a list of places over the tile regions of the joined page (README.md). Grown out of engine/list_file.c, whose
// coder, scale and prediction it keeps: values at the stations first, tiles as "walk + value of the station, the best of its stations" plus small
// corrections. New: every region and class is a section of its own, read only when it is wanted; tiles that one of the places never reaches are only
// marked; the hours without a connection come as the largest sets among the places.
// Reading: begin once. For a region: open_region, then add_class for a, for b after a, for c after a and b, with the walks of that class.
// Every function returns 0 or more, or less than 0 when the file must not be used: ERROR_MEMORY, ERROR_DAMAGED, ERROR_TABLES (other walks than those of the file).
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
static void *taken[64]; static int taken_count = 0;                // given back all at once, by free_taken
static void *take(size_t bytes) { void *room = taken_count < 64 ? malloc(bytes + 16) : 0; if (room) taken[taken_count++] = room; return room; }
static void free_taken(void) { while (taken_count) free(taken[--taken_count]); }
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
#include "region_list_encoder.h"
#else
#define choose_quantities(...) ((void)0)
#endif


// ---- what both sides work with ----
#define RING 4
#define CELLS 1024
#define STATION_NEIGHBOURS 4
#define BEFORE 4
#define LONGEST_WALK 16383                                         // seconds; 14 bits beside 18 bits for the station
#define LARGEST_KEPT 262143
#define ALL_DAY 0xFFFFFF
#define MOST_LAYERS 64
enum { ERROR_MEMORY = -1, ERROR_DAMAGED = -2, ERROR_TABLES = -3 };
// File: "GTTLIST2", u32 CRC-32 of everything behind it, u32 length of the description, the description (JSON for the page, padded to 4), the head,
// the daily courses, per region and class the length of its section and the sum of its values, the start of the models, the stations, the sections.
#define MAGIC "GTTLIST2"
#define DESCRIPTION_AT 16
typedef struct { uint32_t regions, stations, stations_kept, most_tiles, most_entries, models_bytes, stations_bytes; float station_step, tile_step; } Head;
typedef struct { uint32_t bytes, values_sum; } Section;
typedef struct { Layer layer; Model gap_digits[2][32], gap_same[1], gap_hour[HOURS], far_tile[2][16], far_hour[2][8], far_sign[3], far_more[1]; } TileModels;
static Head head; static Layer stations_layer; static TileModels tile_models, first_models; static const Section *sections; static const uint8_t *sections_from; static int to_place;
#define tiles_layer tile_models.layer
#define LAYER_MODELS (offsetof(Layer, course) / sizeof(Model))
#define OTHER_MODELS ((sizeof(TileModels) - sizeof(Layer)) / sizeof(Model))
#define OTHERS_OF(models) ((Model *)((char *)(models) + sizeof(Layer)))
static struct {
    int32_t *number, *next, *cell; float *scale, *minutes, *east, *north, *walk_here, *share_here; uint8_t *activity, *ring_at; int32_t (*ring)[RING];
    uint32_t *starts, *list; uint8_t *lengths, *activities; int8_t *corrections; int32_t before[BEFORE]; int before_count, far_before; uint32_t tiles, entries, values_sum;   // of the region that is open
} work;
INLINE uint32_t mix(uint32_t sum, uint32_t value) { sum = (sum ^ value) * 0x9E3779B1u; return sum ^ sum >> 15; }
static uint32_t sum_of_bytes(const uint8_t *bytes, size_t size) {   // CRC-32
    static uint32_t table[256]; uint32_t sum = 0xFFFFFFFF;
    if (!table[1]) for (uint32_t i = 0; i < 256; i++) { uint32_t value = i; for (int j = 0; j < 8; j++) value = value >> 1 ^ (value & 1 ? 0xEDB88320u : 0); table[i] = value; }
    for (size_t i = 0; i < size; i++) sum = sum >> 8 ^ table[(sum ^ bytes[i]) & 255];
    return ~sum;
}
static int make_room(void) {
    const size_t stations = head.stations, kept = head.stations_kept, tiles = head.most_tiles, entries = head.most_entries;
    if (kept > LARGEST_KEPT || kept > stations || stations > 1u << 24 || tiles > 1u << 20 || entries > 1u << 26) return ERROR_DAMAGED;
#define ROOM(name, count) if (!(work.name = take(sizeof(*work.name) * (count)))) return ERROR_MEMORY
    ROOM(number, stations); ROOM(next, kept); ROOM(cell, CELLS * CELLS); ROOM(scale, HOURS * kept); ROOM(minutes, HOURS * kept); ROOM(east, kept); ROOM(north, kept); ROOM(walk_here, kept); ROOM(share_here, kept); ROOM(activity, kept); ROOM(ring_at, kept); ROOM(ring, kept);
    ROOM(starts, tiles); ROOM(lengths, tiles); ROOM(activities, tiles); ROOM(list, entries); ROOM(corrections, HOURS * tiles);
#undef ROOM
    for (size_t s = 0; s < stations; s++) work.number[s] = -1;
    for (size_t s = 0; s < kept; s++) work.walk_here[s] = -1;
    for (int i = 0; i < CELLS * CELLS; i++) work.cell[i] = -1;
    return 0;
}
static void models_start(TileModels *models) { layer_start(&models->layer); Model *other = OTHERS_OF(models); for (size_t i = 0; i < OTHER_MODELS; i++) other[i].quick = other[i].slow = 32768; }

// The stations in the order of their numbers, each guessed from the nearest ones before it. east, north: in 100 metres.
INLINE void do_station(const int encode, const int32_t i, const int32_t s, const uint16_t *east_of, const uint16_t *north_of, const float *exact) {
    float *station_scale = work.scale, *east = work.east, *north = work.north; int32_t *cell = work.cell, *next = work.next;
    const float x = east[i] = east_of[s] * 0.1f, y = north[i] = north_of[s] * 0.1f; int column = (int)(x * 0.2f), row = (int)(y * 0.2f); column = column < CELLS ? column : CELLS - 1; row = row < CELLS ? row : CELLS - 1;
    int32_t near[STATION_NEIGHBOURS]; float distance[STATION_NEIGHBOURS]; int found = 0;
    for (int ring = 0; ring < 14 && !(found == STATION_NEIGHBOURS && ring > 1); ring++) for (int r = row - ring; r <= row + ring; r++) { if (r < 0 || r >= CELLS) continue;
        for (int c = column - ring; c <= column + ring; c += (r == row - ring || r == row + ring || !ring) ? 1 : 2 * ring) { if (c < 0 || c >= CELLS) continue;
            for (int32_t other = cell[r * CELLS + c]; other >= 0; other = next[other]) {
                const float dx = east[other] - x, dy = north[other] - y, d = dx * dx + dy * dy; int at = found < STATION_NEIGHBOURS ? found++ : STATION_NEIGHBOURS;
                if (at == STATION_NEIGHBOURS) { if (d >= distance[at - 1]) continue; at--; }
                while (at > 0 && distance[at - 1] > d) { distance[at] = distance[at - 1]; near[at] = near[at - 1]; at--; }
                distance[at] = d; near[at] = other;
            } } }
    next[i] = cell[row * CELLS + column]; cell[row * CELLS + column] = i;
    float guess[HOURS], weights = 0, activity = 0; for (int h = 0; h < HOURS; h++) guess[h] = 0;
    for (int j = 0; j < found; j++) { const float weight = 1 / (0.1f + distance[j]); const float *from = station_scale + HOURS * (size_t)near[j]; weights += weight; activity += weight * work.activity[near[j]]; for (int h = 0; h < HOURS; h++) guess[h] += weight * from[h]; }
    if (found) { const float share = 1 / weights; activity *= share; for (int h = 0; h < HOURS; h++) guess[h] *= share; } else for (int h = 0; h < HOURS; h++) guess[h] = 70;
    int quantity[HOURS], last; const int activity_class = class_of(activity * 0.125f); (void)exact;
    if (encode) { float want[HOURS]; for (int h = 0; h < HOURS; h++) want[h] = scale_of(exact[(size_t)s * HOURS + h]) - guess[h]; choose_quantities(&stations_layer, activity_class, want, quantity, 0, 1); }
    const int sum = code_quantities(encode, &stations_layer, activity_class, quantity, &last); work.activity[i] = sum > 255 ? 255 : sum;
    for (int q = 0; q <= last; q++) if (quantity[q]) { const float amount = quantity[q] * stations_layer.step; for (int h = 0; h < HOURS; h++) guess[h] += amount * stations_layer.course[q][h]; }
    float *own = station_scale + HOURS * (size_t)i, *minutes = work.minutes + HOURS * (size_t)i;
    for (int h = 0; h < HOURS; h++) { own[h] = guess[h] < 0 ? 0 : guess[h] > 163.0875f ? 163.0875f : guess[h]; minutes[h] = minutes_of(own[h]); }
}
INLINE int do_stations(const int encode, const uint16_t *east_of, const uint16_t *north_of, const float *exact, const uint8_t *keep) {
    Model models[4]; int32_t kept = 0; for (int i = 0; i < 4; i++) models[i].quick = models[i].slow = 32768; (void)keep;
    for (int32_t s = 0, before = 0; s < (int32_t)head.stations; s++) { const int is_kept = bit(encode, &models[before & 3], encode ? keep[s] : 0); before = before << 1 | is_kept; if (!is_kept) continue; if (kept >= (int32_t)head.stations_kept) return ERROR_DAMAGED; work.number[s] = kept++; }
    if (kept != (int32_t)head.stations_kept) return ERROR_DAMAGED;
    for (int32_t s = 0; s < (int32_t)head.stations; s++) if (work.number[s] >= 0) do_station(encode, work.number[s], s, east_of, north_of, exact);
    return 0;
}

// No hour is further off than FAR_MINUTES or, where that is more, FAR_SHARE of its value: where the corrections leave more, the value is moved by
// FAR_STEP minutes, once or more. Later tiles are predicted without this.
#ifndef FAR_MINUTES
#define FAR_MINUTES 15
#define FAR_SHARE 0.05f
#endif
#define FAR_STEP 20
INLINE void do_far_hours(const int encode, const float *exact, uint16_t *out) {
    int moves[HOURS], any = 0, largest = 0, before = 0, sign_before = 0; (void)exact;
    for (int h = 0; h < HOURS; h++) { largest = out[h] > largest ? out[h] : largest; moves[h] = 0;
        if (encode) { const float share = exact[h] * FAR_SHARE, limit = share > FAR_MINUTES ? share : FAR_MINUTES; float off = exact[h] - out[h] * 0.0625f; while (off > limit) { off -= FAR_STEP; moves[h]++; } while (off < -limit) { off += FAR_STEP; moves[h]--; } any |= moves[h] != 0; } }
    largest /= 90 * 16; any = bit(encode, &tile_models.far_tile[work.far_before][largest > 15 ? 15 : largest], any); work.far_before = any; if (!any) return;
    for (int h = 0; h < HOURS; h++) { int size = out[h] / (180 * 16), steps = moves[h] < 0 ? -moves[h] : moves[h]; size = size > 7 ? 7 : size;
        before = bit(encode, &tile_models.far_hour[before][size], steps != 0); if (!before) continue;
        const int down = bit(encode, &tile_models.far_sign[sign_before], moves[h] < 0); sign_before = 1 + down;
        int count = 1; while (count < 100 && bit(encode, tile_models.far_more, steps > count)) count++;
        const int moved = out[h] + (down ? -count : count) * FAR_STEP * 16; out[h] = (uint16_t)(moved < 0 ? 0 : moved > 65535 ? 65535 : moved); }
}

// out: 24 values in 1/16 minutes.
INLINE void do_tile(const int encode, const int32_t tile, const float *exact, uint16_t *out) {
    const uint32_t *starts = work.starts, *list = work.list, first = starts[tile], end = first + work.lengths[tile]; const float *station_minutes = work.minutes; float *walk_here = work.walk_here, *share_here = work.share_here; (void)exact;
    float best[HOURS], model[HOURS]; int32_t chosen[HOURS];
    for (int h = 0; h < HOURS; h++) { best[h] = 1440; chosen[h] = -1; }
    for (uint32_t e = first; e < end; e++) {
        const int32_t station = list[e] >> 14; const float *value = station_minutes + HOURS * (size_t)station, walk = (list[e] & 16383) * (1.0f / 60); float through[HOURS];
        walk_here[station] = walk; share_here[station] = 0.02f;
        if (!to_place) for (int h = 0; h < HOURS; h++) through[h] = value[h] + walk;
        else {                                                 // on the way to the station the clock moves on: part of the hour falls into the next one
            const int later = (int)(walk * (1.0f / 60)); const float next_part = walk * (1.0f / 60) - later, this_part = 1 - next_part; float turned[HOURS + 1];
            if (!later) { __builtin_memcpy(turned, value, sizeof(float) * HOURS); turned[HOURS] = value[0]; } else for (int h = 0; h <= HOURS; h++) turned[h] = value[(h + later) % HOURS];
            for (int h = 0; h < HOURS; h++) through[h] = walk + this_part * turned[h] + next_part * turned[h + 1];
        }
        for (int h = 0; h < HOURS; h++) { chosen[h] = through[h] < best[h] ? station : chosen[h]; best[h] = through[h] < best[h] ? through[h] : best[h]; }
    }
    for (int h = 0; h < HOURS; h++) { model[h] = scale_of(best[h]); if (chosen[h] >= 0) share_here[chosen[h]] += 1.0f / 24; }
    // what the prediction was off by at earlier tiles with the same stations, the most alike counting most
    int32_t others[4 + 2 * RING]; int other_count = 0;
    for (int i = 0; i < work.before_count; i++) others[other_count++] = work.before[i];
    for (uint32_t e = first; e < end && e < first + 2; e++) for (int j = 0; j < RING; j++) { const int32_t other = work.ring[list[e] >> 14][j]; if (other < 0) continue; int known = 0; for (int i = 0; i < other_count; i++) known |= others[i] == other; if (!known) others[other_count++] = other; }
    float guess[HOURS], weights = 0, activity = 0; for (int h = 0; h < HOURS; h++) guess[h] = 0;
    for (int i = 0; i < other_count; i++) {
        float share = 0, sum = 0, squares = 0;
        for (uint32_t e = starts[others[i]], last_entry = e + work.lengths[others[i]]; e < last_entry; e++) { const float walk = walk_here[list[e] >> 14]; if (walk < 0) continue; const float p = share_here[list[e] >> 14], d = walk - (list[e] & 16383) * (1.0f / 60); share += p; sum += p * d; squares += p * d * d; }
        float unlike = 1000;
        if (share > 0) { const float mean = sum / share, spread = squares / share - mean * mean, missing = share < 1 ? 1 - share : 0; unlike = 0.1f + 0.1f * (spread > 0 ? spread : 0) + 0.02f * mean * mean + 40 * missing * missing; }
        const float weight = 1 / unlike; const int8_t *from = work.corrections + HOURS * (size_t)others[i]; weights += weight; activity += weight * work.activities[others[i]];
        for (int h = 0; h < HOURS; h++) guess[h] += weight * from[h];
    }
    if (other_count) { const float share = 0.0625f / (weights + 0.05f); activity /= weights; for (int h = 0; h < HOURS; h++) guess[h] *= share; }
    int quantity[HOURS], last; const int activity_class = class_of(activity * 0.25f);
    if (encode) { float want[HOURS]; for (int h = 0; h < HOURS; h++) want[h] = scale_of(exact[h]) - (model[h] + guess[h] > 0 ? model[h] + guess[h] : 0); choose_quantities(&tiles_layer, activity_class, want, quantity, exact, 0); }
    const int sum = code_quantities(encode, &tiles_layer, activity_class, quantity, &last); work.activities[tile] = sum > 255 ? 255 : sum;
    for (int q = 0; q <= last; q++) if (quantity[q]) { const float amount = quantity[q] * tiles_layer.step; for (int h = 0; h < HOURS; h++) guess[h] += amount * tiles_layer.course[q][h]; }
    int8_t *kept_here = work.corrections + HOURS * (size_t)tile;
    for (int h = 0; h < HOURS; h++) { float g = guess[h] * 16; g = g < -127 ? -127 : g > 127 ? 127 : g; kept_here[h] = (int8_t)(int)(g < 0 ? g - 0.5f : g + 0.5f); }
    for (int h = 0; h < HOURS; h++) out[h] = (uint16_t)(minutes_of(model[h] + guess[h]) * 16 + 0.5f);
    do_far_hours(encode, exact, out);
    for (uint32_t e = first; e < end; e++) { const int32_t s = list[e] >> 14; walk_here[s] = -1; work.ring[s][work.ring_at[s]] = tile; work.ring_at[s] = (work.ring_at[s] + 1) % RING; }
}
// Called once per tile, not one long loop: a browser swaps a function for its fast version only between two calls.
static __attribute__((noinline)) void read_tile(int32_t tile, uint16_t *out) { do_tile(0, tile, 0, out); }
#ifndef __wasm__
static __attribute__((noinline)) void write_tile(int32_t tile, const float *exact, uint16_t *out) { do_tile(1, tile, exact, out); }
#else
#define write_tile(...) ((void)0)
#endif


INLINE void tile_before(int32_t tile) { if (work.before_count < BEFORE) work.before_count++; for (int i = work.before_count - 1; i > 0; i--) work.before[i] = work.before[i - 1]; work.before[0] = tile; }

INLINE uint32_t code_number(const int encode, Model *models, uint32_t number) {
    int digits = 0; if (encode) while ((number + 1) >> (digits + 1)) digits++;
    int at = 0; while (at < 31 && bit(encode, &models[at], digits > at)) at++;
    uint32_t value = 1; for (int i = at - 1; i >= 0; i--) value = value << 1 | plain_bit(encode, encode ? (number + 1) >> i & 1 : 0);
    return value - 1;
}
// The hours without a connection: layer after layer, each a number of tiles with one set of hours; the last layer is empty.
// marks: { layer, tile, hours }, ... Returns how many.
INLINE int32_t do_marks(const int encode, uint32_t tiles, uint32_t *marks, uint32_t room, uint32_t given) {
    uint32_t at = 0;
    for (uint32_t layer = 0; ; layer++) {
        uint32_t count = 0; if (encode) while (at + count < given && marks[3 * (at + count)] == layer) count++;
        count = code_number(encode, tile_models.gap_digits[1], count); if (!count) return (int32_t)at;
        if (count > tiles || layer >= MOST_LAYERS || at + count > room) return ERROR_DAMAGED;
        for (uint32_t i = 0, next = 0, before = ALL_DAY; i < count; i++, at++) {
            const uint32_t tile = next + code_number(encode, tile_models.gap_digits[0], encode ? marks[3 * at + 1] - next : 0); uint32_t hours = encode ? marks[3 * at + 2] : before; if (tile >= tiles) return ERROR_DAMAGED;
            if (bit(encode, tile_models.gap_same, encode ? hours != before : 0)) { uint32_t read = 0; for (int h = 0; h < HOURS; h++) read |= (uint32_t)bit(encode, &tile_models.gap_hour[h], encode ? hours >> h & 1 : 0) << h; hours = read; }
            marks[3 * at] = layer; marks[3 * at + 1] = tile; marks[3 * at + 2] = hours; before = hours; next = tile + 1; } }
}
// One class of the open region. stations: numbers of the regions' stations. out: 24 values per tile in 1/16 minutes. blank tiles get 24 hours.
INLINE int32_t do_class(const int encode, int32_t count, const int32_t *offsets, const int32_t *stations, const int32_t *seconds, const float *exact, uint16_t *out, uint32_t *marks, uint32_t mark_room, uint32_t mark_count) {
    if (count < 0 || work.tiles + (uint32_t)count > head.most_tiles) return ERROR_TABLES; (void)exact;
    const int32_t marked = do_marks(encode, (uint32_t)count, marks, mark_room, mark_count); if (marked < 0) return marked; int32_t mark = 0;
    for (int32_t index = 0; index < count; index++, out += HOURS) {
        while (mark < marked && !marks[3 * mark] && marks[3 * mark + 1] < (uint32_t)index) mark++;
        if (mark < marked && !marks[3 * mark] && marks[3 * mark + 1] == (uint32_t)index && marks[3 * mark + 2] == ALL_DAY) { for (int h = 0; h < HOURS; h++) out[h] = 1440 * 16; continue; }
        const uint32_t start = work.entries, tile = work.tiles++;
        for (int32_t e = offsets[index]; e < offsets[index + 1]; e++) { if ((uint32_t)stations[e] >= head.stations) return ERROR_TABLES; const int32_t s = work.number[stations[e]]; if (s < 0) continue;
            if (work.entries >= head.most_entries) return ERROR_TABLES; if (work.entries - start == 255) break;
            const uint32_t walk = (uint32_t)seconds[e]; work.list[work.entries++] = (uint32_t)s << 14 | (walk > LONGEST_WALK ? LONGEST_WALK : walk); }
        work.starts[tile] = start; work.lengths[tile] = (uint8_t)(work.entries - start);
        if (encode) write_tile((int32_t)tile, exact + (size_t)index * HOURS, out); else read_tile((int32_t)tile, out);
        uint32_t sum = work.values_sum; for (int h = 0; h < HOURS; h += 2) sum = mix(sum, out[h] | (uint32_t)out[h + 1] << 16); work.values_sum = sum;
        tile_before((int32_t)tile); }
    return marked;
}
// The state in which the models of every section begin.
INLINE void do_first_models(const int encode, TileModels *models) {
    Model touched[2]; for (int i = 0; i < 2; i++) touched[i].quick = touched[i].slow = 32768; int before = 0; if (!encode) models_start(models);
    for (int part = 0; part < 2; part++) { Model *model = part ? OTHERS_OF(models) : (Model *)models; const size_t count = part ? OTHER_MODELS : LAYER_MODELS;
        for (size_t i = 0; i < count; i++) { uint32_t mean = ((uint32_t)model[i].slow * 3 + model[i].quick) >> 10; before = bit(encode, &touched[before], mean != 128); if (!before) { model[i].quick = model[i].slow = 32768; continue; }
            uint32_t value = 0; for (int j = 7; j >= 0; j--) value = value << 1 | plain_bit(encode, mean >> j & 1); model[i].quick = model[i].slow = (uint16_t)(value << 8 | 128); } }
}

// ---- reading ----
#define COURSES_BYTES (2 * HOURS * HOURS)
static void take_courses(const int8_t *from, TileModels *models) { for (int i = 0; i < HOURS * HOURS; i++) { stations_layer.course[i / HOURS][i % HOURS] = from[i] * (1.0f / 127); models->layer.course[i / HOURS][i % HOURS] = from[HOURS * HOURS + i] * (1.0f / 127); } stations_layer.step = head.station_step; models->layer.step = head.tile_step; }
EXPORT(open_region) void open_region(void) { __builtin_memset(work.ring, 0xFF, sizeof(*work.ring) * head.stations_kept); __builtin_memset(work.ring_at, 0, head.stations_kept); work.tiles = work.entries = 0; work.before_count = 0; }
static void start_section(void) { __builtin_memcpy(&tile_models, &first_models, sizeof tile_models); work.far_before = 0; work.values_sum = 1; }
// The file has to stay where it is. east_of, north_of: of all stations, in the order of the regions, in 100 metres.
EXPORT(begin) int begin(uint8_t *file, size_t size, int is_to_place, uint32_t regions, uint32_t stations, const uint16_t *east_of, const uint16_t *north_of) {
    if (size < DESCRIPTION_AT) return ERROR_DAMAGED;
    uint32_t sum, length; for (int i = 0; i < 8; i++) if (file[i] != (uint8_t)MAGIC[i]) return ERROR_DAMAGED;
    __builtin_memcpy(&sum, file + 8, 4); __builtin_memcpy(&length, file + 12, 4);
    if (sum != sum_of_bytes(file + 12, size - 12) || length % 4 || length > size - DESCRIPTION_AT || size - DESCRIPTION_AT - length < sizeof(Head) + COURSES_BYTES) return ERROR_DAMAGED;
    const uint8_t *at = file + DESCRIPTION_AT + length; __builtin_memcpy(&head, at, sizeof head); at += sizeof head; if (head.regions != regions || head.stations != stations) return ERROR_TABLES;
    size_t left = size - (size_t)(at - file) - COURSES_BYTES; if (regions > 1u << 20 || left < sizeof(Section) * 3 * regions) return ERROR_DAMAGED;
    const int8_t *courses = (const int8_t *)at; at += COURSES_BYTES; sections = (const Section *)at; at += sizeof(Section) * 3 * regions; left -= sizeof(Section) * 3 * regions;
    if (left < head.models_bytes || left - head.models_bytes < head.stations_bytes) return ERROR_DAMAGED; left -= head.models_bytes + head.stations_bytes;
    for (uint32_t i = 0; i < 3 * regions; i++) { if (sections[i].bytes > left) return ERROR_DAMAGED; left -= sections[i].bytes; }
    make_scale(); to_place = is_to_place; int failed = make_room(); if (failed) return failed;
    decoder_start((uint8_t *)at, head.models_bytes); do_first_models(0, &first_models); at += head.models_bytes; layer_start(&stations_layer); take_courses(courses, &first_models);
    decoder_start((uint8_t *)at, head.stations_bytes); failed = do_stations(0, east_of, north_of, 0, 0); sections_from = at + head.stations_bytes; return failed;
}
// Returns the number of marks, or less than 0.
EXPORT(add_class) int32_t add_class(uint32_t region, uint32_t name, int32_t count, const int32_t *offsets, const int32_t *stations, const int32_t *seconds, uint16_t *out, uint32_t *marks, uint32_t mark_room) {
    if (region >= head.regions || name > 2) return ERROR_TABLES; const uint8_t *from = sections_from; const uint32_t number = 3 * region + name; for (uint32_t i = 0; i < number; i++) from += sections[i].bytes;
    start_section(); decoder_start((uint8_t *)from, sections[number].bytes);
    const int32_t marked = do_class(0, count, offsets, stations, seconds, 0, out, marks, mark_room, 0);
    return marked < 0 ? marked : work.values_sum != sections[number].values_sum ? ERROR_TABLES : marked;
}
