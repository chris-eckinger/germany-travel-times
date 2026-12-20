// Whole-day "everyone -> one place" travel-time profile on the Germany timetable.
// One backward pass over all connections (profile Connection Scan), then hourly means per station.
// Benchmark only: measures how long one place costs on real national data.
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <time.h>
#include <math.h>

#define NEVER 0x3fffffff
#define CHANGE_SLACK_SECONDS 120
#define ACCESS_STRAIGHT_LINE_METRES 640.0f   /* about 800 m on real streets */
#define DETOUR_FACTOR 1.25f
#define WALK_METRES_PER_SECOND (4.8f / 3.6f)
#define DAY_SECONDS 86400
#define CEILING_SECONDS (24 * 3600)

typedef struct { int32_t departure_station, arrival_station, departure_seconds, arrival_seconds, trip, flags; } Connection;
typedef struct { int32_t departure, arrival; } Pair;
typedef struct { Pair *pairs; int32_t count, capacity; } Profile;

static void *load_file(const char *directory, const char *name, size_t *bytes) {
    char path[1024]; snprintf(path, sizeof path, "%s/%s", directory, name);
    FILE *handle = fopen(path, "rb"); if (!handle) { perror(path); exit(1); }
    fseek(handle, 0, SEEK_END); *bytes = (size_t)ftell(handle); fseek(handle, 0, SEEK_SET);
    void *buffer = malloc(*bytes); if (fread(buffer, 1, *bytes, handle) != *bytes) { perror("read"); exit(1); }
    fclose(handle); return buffer;
}
static double now_seconds(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }

// Profile invariant: index ascending -> departure strictly descending, arrival strictly descending.
static inline int32_t profile_evaluate(const Profile *profile, int32_t time) {
    int32_t index = profile->count - 1; const Pair *pairs = profile->pairs;
    while (index >= 0 && pairs[index].departure < time) index--;
    return index >= 0 ? pairs[index].arrival : NEVER;
}
static inline void profile_insert(Profile *profile, int32_t departure, int32_t arrival) {
    Pair *pairs = profile->pairs; int32_t position = profile->count;
    while (position > 0 && pairs[position - 1].departure < departure) position--;
    if (position > 0 && pairs[position - 1].arrival <= arrival) return;             // dominated by a later-or-equal departure
    while (position > 0 && pairs[position - 1].departure == departure) position--;   // same departure, worse arrival
    int32_t end = position;
    while (end < profile->count && pairs[end].arrival >= arrival) end++;              // earlier departures that arrive no sooner
    int32_t tail = profile->count - end, new_count = position + 1 + tail;
    if (new_count > profile->capacity) {
        profile->capacity = profile->capacity ? profile->capacity * 2 : 8;
        while (profile->capacity < new_count) profile->capacity *= 2;
        profile->pairs = pairs = realloc(pairs, sizeof(Pair) * (size_t)profile->capacity);
    }
    if (tail > 0 && end != position + 1) memmove(pairs + position + 1, pairs + end, sizeof(Pair) * (size_t)tail);
    pairs[position].departure = departure; pairs[position].arrival = arrival;
    profile->count = new_count;
}


// Tile mode: "every tile -> one target tile", hourly means, for comparison with the existing Frankfurt map.
int main(int argc, char **argv) {
    if (argc < 6) { fprintf(stderr, "usage: tile_scan WORKDIR TILES_XY TARGETS_TXT OUTPUT CAP_MINUTES\n"); return 1; }
    const char *directory = argv[1]; int32_t cap_seconds = atoi(argv[5]) * 60;
    size_t bytes;
    Connection *connections = load_file(directory, "connections.bin", &bytes); size_t connection_count = bytes / sizeof(Connection);
    float *station_xy = load_file(directory, "station_xy.bin", &bytes); int32_t station_count = (int32_t)(bytes / (2 * sizeof(float)));
    int32_t *footpath_offsets = load_file(directory, "footpath_offsets.bin", &bytes);
    int32_t *footpath_targets = load_file(directory, "footpath_targets.bin", &bytes);
    int32_t *footpath_seconds = load_file(directory, "footpath_seconds.bin", &bytes);
    FILE *tiles_file = fopen(argv[2], "rb"); fseek(tiles_file, 0, SEEK_END); long tile_bytes = ftell(tiles_file); fseek(tiles_file, 0, SEEK_SET);
    float *tile_xy = malloc((size_t)tile_bytes); if (fread(tile_xy, 1, (size_t)tile_bytes, tiles_file) != (size_t)tile_bytes) return 1; fclose(tiles_file);
    int32_t tile_count = (int32_t)(tile_bytes / 8);
    int32_t trip_count = 0; for (size_t i = 0; i < connection_count; i++) if (connections[i].trip >= trip_count) trip_count = connections[i].trip + 1;
    size_t first_connection = 0; const char *horizon_text = getenv("HORIZON_SECONDS");
    if (horizon_text) { int32_t horizon = atoi(horizon_text); while (first_connection < connection_count && connections[first_connection].departure_seconds > horizon) first_connection++; }

    // access stations of every tile (stations within walking range of the tile centre)
    int32_t *access_offsets = calloc((size_t)tile_count + 1, sizeof(int32_t)); int32_t access_capacity = 1 << 16, access_total = 0;
    int32_t *access_station = malloc(sizeof(int32_t) * (size_t)access_capacity), *access_walk = malloc(sizeof(int32_t) * (size_t)access_capacity);
    for (int32_t tile = 0; tile < tile_count; tile++) {
        for (int32_t s = 0; s < station_count; s++) {
            float dx = station_xy[2 * s] - tile_xy[2 * tile], dy = station_xy[2 * s + 1] - tile_xy[2 * tile + 1];
            if (fabsf(dx) > ACCESS_STRAIGHT_LINE_METRES || fabsf(dy) > ACCESS_STRAIGHT_LINE_METRES) continue;
            float distance = sqrtf(dx * dx + dy * dy); if (distance > ACCESS_STRAIGHT_LINE_METRES) continue;
            if (access_total == access_capacity) { access_capacity *= 2; access_station = realloc(access_station, sizeof(int32_t) * (size_t)access_capacity); access_walk = realloc(access_walk, sizeof(int32_t) * (size_t)access_capacity); }
            access_station[access_total] = s; access_walk[access_total] = (int32_t)ceilf(distance * DETOUR_FACTOR / WALK_METRES_PER_SECOND); access_total++;
        }
        access_offsets[tile + 1] = access_total;
    }
    fprintf(stderr, "%d tiles, %d tile-station access links, scanning %zu connections per target\n", tile_count, access_total, connection_count - first_connection);

    Profile *profiles = calloc((size_t)station_count, sizeof(Profile));
    int32_t *trip_arrival = malloc(sizeof(int32_t) * (size_t)trip_count);
    int32_t *walk_to_target = malloc(sizeof(int32_t) * (size_t)station_count);
    uint16_t *row = malloc(sizeof(uint16_t) * (size_t)tile_count * 24);
    FILE *targets = fopen(argv[3], "r"), *output = fopen(argv[4], "wb"); int32_t target_tile; int done = 0; double total_scan = 0, total_tiles = 0;
    while (fscanf(targets, "%d", &target_tile) == 1) {
        double start = now_seconds();
        for (int32_t s = 0; s < station_count; s++) { profiles[s].count = 0; walk_to_target[s] = NEVER; }
        for (int32_t t = 0; t < trip_count; t++) trip_arrival[t] = NEVER;
        for (int32_t a = access_offsets[target_tile]; a < access_offsets[target_tile + 1]; a++) walk_to_target[access_station[a]] = access_walk[a];
        for (size_t i = first_connection; i < connection_count; i++) {
            const Connection *c = &connections[i];
            int can_board = c->flags & 1, can_alight = c->flags & 2;
            int32_t best = trip_arrival[c->trip];
            if (can_alight) {
                int32_t walk = walk_to_target[c->arrival_station];
                if (walk != NEVER && c->arrival_seconds + walk < best) best = c->arrival_seconds + walk;
                int32_t transfer = profile_evaluate(&profiles[c->arrival_station], c->arrival_seconds);
                if (transfer < best) best = transfer;
            }
            if (best == NEVER) continue;
            trip_arrival[c->trip] = best;
            if (!can_board) continue;
            int32_t station = c->departure_station, ready = c->departure_seconds - CHANGE_SLACK_SECONDS;
            profile_insert(&profiles[station], ready, best);
            for (int32_t f = footpath_offsets[station]; f < footpath_offsets[station + 1]; f++)
                profile_insert(&profiles[footpath_targets[f]], ready - footpath_seconds[f], best);
        }
        double after_scan = now_seconds();
        for (int32_t tile = 0; tile < tile_count; tile++) {
            float dx = tile_xy[2 * tile] - tile_xy[2 * target_tile], dy = tile_xy[2 * tile + 1] - tile_xy[2 * target_tile + 1];
            int32_t direct_walk = (int32_t)ceilf(sqrtf(dx * dx + dy * dy) * DETOUR_FACTOR / WALK_METRES_PER_SECOND);
            for (int hour = 0; hour < 24; hour++) {
                long long sum = 0;
                for (int sample = 0; sample < 12; sample++) {
                    int32_t time = hour * 3600 + sample * 300, travel = direct_walk;
                    for (int32_t a = access_offsets[tile]; a < access_offsets[tile + 1]; a++) {
                        int32_t arrival = profile_evaluate(&profiles[access_station[a]], time + access_walk[a] - CHANGE_SLACK_SECONDS);
                        if (arrival != NEVER && arrival - time < travel) travel = arrival - time;
                    }
                    if (travel > cap_seconds) travel = cap_seconds;
                    sum += travel;
                }
                row[(size_t)tile * 24 + hour] = (uint16_t)((sum / 12 + 30) / 60);
            }
        }
        double after_tiles = now_seconds();
        fwrite(row, sizeof(uint16_t), (size_t)tile_count * 24, output);
        total_scan += after_scan - start; total_tiles += after_tiles - after_scan; done++;
    }
    fclose(output);
    printf("targets %d: mean scan %.2fs, mean tile step %.3fs\n", done, total_scan / done, total_tiles / done);
    return 0;
}
