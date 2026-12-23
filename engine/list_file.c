// The file for the hourly means of a list of places: what the site serves ready-made (see trials/list-format/README.md).
// Layer 1: for the stations that matter, the hourly mean from (or to) the station itself.
// Layer 2: for every tile, 24 small corrections to "walk to the station + value of the station, the best of its stations",
// which both sides work out from the walking tables. Encoder and decoder run the same arithmetic (32-bit floats, no
// contraction, no library functions), so what is read back is the same on every device.
// Nothing here depends on tile or station numbers: the order comes from the tile list and the access lists that are passed in.
//
// Use, for round 0 (the coarse tile set) and then, unless that is all that is wanted, round 1 (the other tiles):
//   begin once; then per round: name_tiles for all pieces of the tile list, stations_of_round, tiles_of_round for the same
//   pieces, for every place count_of_place and no_connection_of_place, end_round. Every function returns 0, or less than 0 when the file must
//   not be used: ERROR_MEMORY, ERROR_DAMAGED, ERROR_TABLES (the walking tables are not those the file was made with).
// The tile list comes in pieces so that the walking tables never lie here a second time as a whole. A piece holds tiles
// of both rounds, marked in "rounds"; the size of the pieces changes nothing.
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
#include "list_file_encoder.h"
#else
#define choose_quantities(...) ((void)0)
#endif

// ---- what both sides work with ----
#define RING 4                                                     // more finds slightly better examples (8: 1% smaller) and takes longer to read
#define CELLS 1024
#define STATION_NEIGHBOURS 4
#define BEFORE 4
#define LONGEST_WALK 16383                                         // seconds; 14 bits beside 18 bits for the station
#define LARGEST_KEPT 262143
enum { ERROR_MEMORY = -1, ERROR_DAMAGED = -2, ERROR_TABLES = -3 };
// File: "GTTLIST1", u32 sum (CRC-32) of everything behind it, u32 length of the description, the description (JSON, for the
// page), the head, the daily courses (stations, tiles: 24 x 24 numbers of 8 bits, in 1/127), the coded stream.
#define MAGIC "GTTLIST1"
#define DESCRIPTION_AT 16
typedef struct { uint32_t tile_count, stations_kept[2], entries[2], tables_sum[2], values_sum[2]; float station_step, tile_step; } Head;
typedef struct { int32_t count; const int32_t *offsets, *stations; const uint16_t *seconds; const int32_t *latitude, *longitude; const uint8_t *rounds; } Piece;
static Head head; static Layer stations_layer, tiles_layer;
static struct {
    int to_place; int32_t tile_count, station_limit, named, named_before, kept, west, south; uint32_t entries, tables_sum, values_sum;
    int32_t *order, *number, *place, *home_latitude, *home_longitude; uint16_t *nearest;                           // per station of the tables
    float *station_scale, *station_minutes, *east, *north, *walk_here, *share_here; uint8_t *station_activity, *ring_at; int32_t *next, *cell, (*ring)[RING];   // per station in the file
    uint32_t *starts, *list; uint8_t *lengths, *activities; int8_t *corrections;                                  // per tile: its access list with the stations of the file only
    int32_t before[BEFORE]; int before_count; Model keep_models[4], gap_digits[2][32], gap_same[1], gap_hour[HOURS], far_tile[2][16], far_hour[2][8], far_sign[3], far_more[1]; int far_before;
} work;
INLINE uint32_t mix(uint32_t sum, uint32_t value) { sum = (sum ^ value) * 0x9E3779B1u; return sum ^ sum >> 15; }

static uint32_t sum_of_bytes(const uint8_t *bytes, size_t size) {   // CRC-32
    static uint32_t table[256]; uint32_t sum = 0xFFFFFFFF;
    if (!table[1]) for (uint32_t i = 0; i < 256; i++) { uint32_t value = i; for (int j = 0; j < 8; j++) value = value >> 1 ^ (value & 1 ? 0xEDB88320u : 0); table[i] = value; }
    for (size_t i = 0; i < size; i++) sum = sum >> 8 ^ table[(sum ^ bytes[i]) & 255];
    return ~sum;
}

static int make_room(int to_place, int32_t tile_count, int32_t station_limit) {
    const size_t stations = station_limit, kept = (size_t)head.stations_kept[0] + head.stations_kept[1], entries = (size_t)head.entries[0] + head.entries[1], tiles = tile_count;
    if (kept > LARGEST_KEPT || entries > 0x20000000) return ERROR_DAMAGED;
    work.to_place = to_place; work.tile_count = tile_count; work.station_limit = station_limit; work.named = work.named_before = work.kept = 0; work.entries = 0; work.west = work.south = 0x7fffffff; work.before_count = 0;
#define ROOM(name, count) if (!(work.name = take(sizeof(*work.name) * (count)))) return ERROR_MEMORY
    ROOM(order, stations); ROOM(number, stations); ROOM(place, stations); ROOM(home_latitude, stations); ROOM(home_longitude, stations); ROOM(nearest, stations);
    ROOM(station_scale, HOURS * kept); ROOM(station_minutes, HOURS * kept); ROOM(east, kept); ROOM(north, kept); ROOM(walk_here, kept); ROOM(share_here, kept); ROOM(station_activity, kept); ROOM(ring_at, kept); ROOM(next, kept); ROOM(ring, kept); ROOM(cell, CELLS * CELLS);
    ROOM(starts, tiles); ROOM(lengths, tiles); ROOM(activities, tiles); ROOM(list, entries); ROOM(corrections, HOURS * tiles);
#undef ROOM
    for (size_t s = 0; s < stations; s++) { work.number[s] = work.place[s] = -1; work.nearest[s] = 65535; }
    for (size_t s = 0; s < kept; s++) { work.ring_at[s] = 0; work.walk_here[s] = -1; for (int j = 0; j < RING; j++) work.ring[s][j] = -1; }
    for (int i = 0; i < CELLS * CELLS; i++) work.cell[i] = -1;
    for (int i = 0; i < 4; i++) work.keep_models[i].quick = work.keep_models[i].slow = 32768;
    for (int i = 0; i < 64; i++) work.gap_digits[i >> 5][i & 31].quick = work.gap_digits[i >> 5][i & 31].slow = 32768;
    work.gap_same[0].quick = work.gap_same[0].slow = 32768; for (int h = 0; h < HOURS; h++) work.gap_hour[h].quick = work.gap_hour[h].slow = 32768;
    { Model *far = (Model *)((char *)&work + offsetof(__typeof__(work), far_tile)); const size_t count = (offsetof(__typeof__(work), far_before) - offsetof(__typeof__(work), far_tile)) / sizeof(Model); for (size_t i = 0; i < count; i++) far[i].quick = far[i].slow = 32768; }
    work.far_before = 0; layer_start(&stations_layer); layer_start(&tiles_layer);
    return 0;
}

// The stations in the order in which the tiles name them, each at the place of the tile of its first round that is nearest.
static void name_piece(int round, const Piece *piece) {
    uint32_t sum = work.tables_sum;
    for (int32_t tile = 0; tile < piece->count; tile++) { if (piece->rounds[tile] != round) continue;
        const int32_t latitude = piece->latitude[tile], longitude = piece->longitude[tile];
        if (!round) { if (longitude < work.west) work.west = longitude; if (latitude < work.south) work.south = latitude; }
        sum = mix(mix(mix(sum, latitude), longitude), piece->offsets[tile + 1] - piece->offsets[tile]);
        for (int32_t e = piece->offsets[tile]; e < piece->offsets[tile + 1]; e++) { const int32_t s = piece->stations[e]; const uint16_t seconds = piece->seconds[e];
            if ((uint32_t)s >= (uint32_t)work.station_limit) { sum = mix(sum, 0xFFFFFFFF); continue; }
            if (work.place[s] < 0) { work.place[s] = work.named; work.order[work.named++] = s; }
            if (work.place[s] >= work.named_before && seconds < work.nearest[s]) { work.nearest[s] = seconds; work.home_latitude[s] = latitude; work.home_longitude[s] = longitude; }
            sum = mix(sum, (uint32_t)work.place[s] << 12 ^ seconds); } }
    work.tables_sum = sum;
}

INLINE void do_station(const int encode, const int32_t i, const float *exact) {
    const int32_t s = work.order[i]; float *station_scale = work.station_scale, *east = work.east, *north = work.north; int32_t *cell = work.cell, *next = work.next;
    const float x = east[i] = (float)(work.home_longitude[s] - work.west + 100000) * 70e-7f, y = north[i] = (float)(work.home_latitude[s] - work.south + 100000) * 111.2e-7f;    // kilometres
    int column = (int)x, row = (int)y; column = column < 0 ? 0 : column < CELLS ? column : CELLS - 1; row = row < 0 ? 0 : row < CELLS ? row : CELLS - 1;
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
    for (int j = 0; j < found; j++) { const float weight = 1 / (0.1f + distance[j]); const float *from = station_scale + HOURS * (size_t)near[j]; weights += weight; activity += weight * work.station_activity[near[j]]; for (int h = 0; h < HOURS; h++) guess[h] += weight * from[h]; }
    if (found) { const float share = 1 / weights; activity *= share; for (int h = 0; h < HOURS; h++) guess[h] *= share; } else for (int h = 0; h < HOURS; h++) guess[h] = 70;
    int quantity[HOURS], last; const int activity_class = class_of(activity * 0.125f);
    if (encode) { float want[HOURS]; for (int h = 0; h < HOURS; h++) want[h] = scale_of(exact[(size_t)s * HOURS + h]) - guess[h]; choose_quantities(&stations_layer, activity_class, want, quantity, 0, 1); }
    const int sum = code_quantities(encode, &stations_layer, activity_class, quantity, &last); work.station_activity[i] = sum > 255 ? 255 : sum;
    for (int q = 0; q <= last; q++) if (quantity[q]) { const float amount = quantity[q] * stations_layer.step; for (int h = 0; h < HOURS; h++) guess[h] += amount * stations_layer.course[q][h]; }
    float *own = station_scale + HOURS * (size_t)i, *minutes = work.station_minutes + HOURS * (size_t)i;
    for (int h = 0; h < HOURS; h++) { own[h] = guess[h] < 0 ? 0 : guess[h] > 163.0875f ? 163.0875f : guess[h]; minutes[h] = minutes_of(own[h]); }
}

INLINE int do_stations(const int encode, int round, const float *exact, const uint8_t *keep) {
    const int32_t first = work.kept, limit = head.stations_kept[0] + (round ? head.stations_kept[1] : 0);
    for (int32_t i = work.named_before, before = 0; i < work.named; i++) { const int32_t s = work.order[i]; const int is_kept = bit(encode, &work.keep_models[before & 3], encode ? keep[s] : 0);
        before = before << 1 | is_kept; if (!is_kept) continue;
        if (work.kept >= limit) return ERROR_DAMAGED;
        work.number[s] = work.kept; work.order[work.kept++] = s; }
    if (work.kept != limit) return ERROR_DAMAGED;
    for (int32_t i = first; i < work.kept; i++) do_station(encode, i, exact);
    return 0;
}

// No hour is more than FAR_LIMIT minutes off: where the 24 corrections leave more (only at times of many hours, where a step
// is large), the value itself is moved by FAR_STEP minutes, once or more. Later tiles are predicted without this.
#define FAR_LIMIT 15
#define FAR_STEP 20
INLINE void do_far_hours(const int encode, const float *exact, uint16_t *out) {
    int moves[HOURS], any = 0, largest = 0, before = 0, sign_before = 0; (void)exact;
    for (int h = 0; h < HOURS; h++) { largest = out[h] > largest ? out[h] : largest; moves[h] = 0;
        if (encode) { float off = exact[h] - out[h] * 0.0625f; while (off > FAR_LIMIT) { off -= FAR_STEP; moves[h]++; } while (off < -FAR_LIMIT) { off += FAR_STEP; moves[h]--; } any |= moves[h] != 0; } }
    largest /= 90 * 16; any = bit(encode, &work.far_tile[work.far_before][largest > 15 ? 15 : largest], any); work.far_before = any; if (!any) return;
    for (int h = 0; h < HOURS; h++) { int size = out[h] / (180 * 16), steps = moves[h] < 0 ? -moves[h] : moves[h]; size = size > 7 ? 7 : size;
        before = bit(encode, &work.far_hour[before][size], steps != 0); if (!before) continue;
        const int down = bit(encode, &work.far_sign[sign_before], moves[h] < 0); sign_before = 1 + down;
        int count = 1; while (count < 100 && bit(encode, work.far_more, steps > count)) count++;
        const int moved = out[h] + (down ? -count : count) * FAR_STEP * 16; out[h] = (uint16_t)(moved < 0 ? 0 : moved > 65535 ? 65535 : moved); }
}

// out: 24 values in 1/16 minutes.
INLINE void do_tile(const int encode, const int32_t tile, const float *exact, uint16_t *out) {
    const uint32_t *starts = work.starts, *list = work.list, first = starts[tile], end = first + work.lengths[tile]; const int to_place = work.to_place; const float *station_minutes = work.station_minutes; float *walk_here = work.walk_here, *share_here = work.share_here; (void)exact;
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
INLINE int do_piece(const int encode, int round, int32_t first, const Piece *piece, const float *exact, uint16_t *out) {
    (void)exact; const uint32_t limit = head.entries[0] + (round ? head.entries[1] : 0);
    if (first < 0 || first + piece->count > work.tile_count) return ERROR_TABLES;
    for (int32_t index = 0; index < piece->count; index++) { const int32_t tile = first + index;
        if (piece->rounds[index] != round) { if (round) tile_before(tile); continue; }       // round 1 knows all tiles before this one
        const uint32_t start = work.entries;
        for (int32_t e = piece->offsets[index]; e < piece->offsets[index + 1]; e++) { const int32_t s = piece->stations[e]; if (work.number[s] < 0) continue;
            if (work.entries >= limit) return ERROR_DAMAGED;
            const uint32_t seconds = piece->seconds[e]; work.list[work.entries++] = (uint32_t)work.number[s] << 14 | (seconds > LONGEST_WALK ? LONGEST_WALK : seconds); }
        work.starts[tile] = start; const uint32_t length = work.entries - start; work.lengths[tile] = length > 255 ? 255 : length;
        if (encode) write_tile(tile, exact + (size_t)index * HOURS, out + (size_t)index * HOURS); else read_tile(tile, out + (size_t)index * HOURS);
        uint32_t sum = work.values_sum; for (int h = 0; h < HOURS; h += 2) sum = mix(sum, out[(size_t)index * HOURS + h] | (uint32_t)out[(size_t)index * HOURS + h + 1] << 16); work.values_sum = sum;
        tile_before(tile); }
    return 0;
}

// The hours without a connection, of one place, exact: the tiles (numbered within the round) and a mark per hour.
INLINE uint32_t code_number(const int encode, Model *models, uint32_t number) {
    int digits = 0; if (encode) while ((number + 1) >> (digits + 1)) digits++;
    int at = 0; while (at < 31 && bit(encode, &models[at], digits > at)) at++;
    uint32_t value = 1; for (int i = at - 1; i >= 0; i--) value = value << 1 | plain_bit(encode, encode ? (number + 1) >> i & 1 : 0);
    return value - 1;
}
INLINE int do_gaps(const int encode, int32_t count, int32_t tiles_in_round, uint32_t *tiles, uint32_t *hours) {
    uint32_t next = 0, before = 0;
    for (int32_t i = 0; i < count; i++) {
        const uint32_t tile = next + code_number(encode, work.gap_digits[0], encode ? tiles[i] - next : 0); uint32_t marks = encode ? hours[i] : before;
        if (tile >= (uint32_t)tiles_in_round) return ERROR_DAMAGED;
        if (bit(encode, work.gap_same, encode ? marks != before : 0)) { uint32_t read = 0; for (int h = 0; h < HOURS; h++) read |= (uint32_t)bit(encode, &work.gap_hour[h], encode ? marks >> h & 1 : 0) << h; marks = read; }
        tiles[i] = tile; hours[i] = marks; before = marks; next = tile + 1; }
    return 0;
}

// ---- reading ----
#define COURSES_BYTES (2 * HOURS * HOURS)
static void take_courses(const int8_t *from) { for (int i = 0; i < HOURS * HOURS; i++) { stations_layer.course[i / HOURS][i % HOURS] = from[i] * (1.0f / 127); tiles_layer.course[i / HOURS][i % HOURS] = from[HOURS * HOURS + i] * (1.0f / 127); } stations_layer.step = head.station_step; tiles_layer.step = head.tile_step; }
// whole_tile_count: of both rounds, as in the file; tile_count: of the tile list in use (the coarse set has fewer).
EXPORT(begin) int begin(uint8_t *file, size_t size, int to_place, int32_t whole_tile_count, int32_t tile_count, int32_t station_limit) {
    if (size < DESCRIPTION_AT) return ERROR_DAMAGED;
    uint32_t sum, length; for (int i = 0; i < 8; i++) if (file[i] != (uint8_t)MAGIC[i]) return ERROR_DAMAGED;
    __builtin_memcpy(&sum, file + 8, 4); __builtin_memcpy(&length, file + 12, 4);
    if (sum != sum_of_bytes(file + 12, size - 12) || length > size - DESCRIPTION_AT || size - DESCRIPTION_AT - length < sizeof(Head) + COURSES_BYTES + 5) return ERROR_DAMAGED;
    const size_t head_at = DESCRIPTION_AT + (size_t)length, courses_at = head_at + sizeof(Head), coded_from = courses_at + COURSES_BYTES;
    __builtin_memcpy(&head, file + head_at, sizeof head);
    if (head.tile_count != (uint32_t)whole_tile_count || tile_count > whole_tile_count) return ERROR_TABLES;
    make_scale(); take_courses((const int8_t *)file + courses_at);
    if (tile_count < whole_tile_count) head.stations_kept[1] = head.entries[1] = 0;                                 // round 1 is not going to be read
    const int failed = make_room(to_place, tile_count, station_limit); if (failed) return failed;
    decoder_start(file + coded_from, size - coded_from);
    return 0;
}
EXPORT(begin_round) void begin_round(int round) { work.tables_sum = work.values_sum = round; work.named_before = work.named; work.before_count = 0; }
#define PIECE const Piece piece = { count, offsets, stations, seconds, latitude, longitude, rounds }
EXPORT(name_tiles) void name_tiles(int round, int32_t count, const int32_t *offsets, const int32_t *stations, const uint16_t *seconds, const int32_t *latitude, const int32_t *longitude, const uint8_t *rounds) { PIECE; name_piece(round, &piece); }
EXPORT(stations_of_round) int stations_of_round(int round) { if (work.tables_sum != head.tables_sum[round]) return ERROR_TABLES; return do_stations(0, round, 0, 0); }
EXPORT(tiles_of_round) int tiles_of_round(int round, int32_t first, int32_t count, const int32_t *offsets, const int32_t *stations, const uint16_t *seconds, const int32_t *latitude, const int32_t *longitude, const uint8_t *rounds, uint16_t *out) { PIECE; return do_piece(0, round, first, &piece, 0, out); }
EXPORT(count_of_place) uint32_t count_of_place(void) { return code_number(0, work.gap_digits[1], 0); }
EXPORT(no_connection_of_place) int no_connection_of_place(int32_t count, int32_t tiles_in_round, uint32_t *tiles, uint32_t *hours) { return do_gaps(0, count, tiles_in_round, tiles, hours); }
// Also compares the values with those the encoder had: a device that calculated anything else must not show them.
EXPORT(end_round) int end_round(int round) { return coded_at > coded_size + 4 || work.values_sum != head.values_sum[round] ? ERROR_DAMAGED : 0; }
