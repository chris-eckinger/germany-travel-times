// Whole-day "everyone -> one place" travel-time profile on the Germany timetable.
// One backward pass over all connections (profile Connection Scan), then hourly means per station.
// Benchmark only: measures how long one place costs on real national data.
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <time.h>
#include <math.h>
#include <sys/resource.h>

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

int main(int argc, char **argv) {
    if (argc < 3) { fprintf(stderr, "usage: profile_scan WORKDIR TARGET_STATION [REFERENCE_STATION ...] -- more targets\n"); return 1; }
    const char *directory = argv[1];
    size_t bytes;
    const char *connections_name = getenv("CONNECTIONS_FILE") ? getenv("CONNECTIONS_FILE") : "connections.bin";
    Connection *connections = load_file(directory, connections_name, &bytes); size_t connection_count = bytes / sizeof(Connection);
    float *station_xy = load_file(directory, "station_xy.bin", &bytes); int32_t station_count = (int32_t)(bytes / (2 * sizeof(float)));
    int32_t *footpath_offsets = load_file(directory, "footpath_offsets.bin", &bytes);
    int32_t *footpath_targets = load_file(directory, "footpath_targets.bin", &bytes);
    int32_t *footpath_seconds = load_file(directory, "footpath_seconds.bin", &bytes);
    int32_t trip_count = 0; for (size_t i = 0; i < connection_count; i++) if (connections[i].trip >= trip_count) trip_count = connections[i].trip + 1;
    fprintf(stderr, "loaded %zu connections, %d stations, %d trips\n", connection_count, station_count, trip_count);

    Profile *profiles = calloc((size_t)station_count, sizeof(Profile));
    int32_t *trip_arrival = malloc(sizeof(int32_t) * (size_t)trip_count);
    int32_t *walk_to_target = malloc(sizeof(int32_t) * (size_t)station_count);
    uint16_t *hourly_minutes = malloc(sizeof(uint16_t) * (size_t)station_count * 24);

    // optional horizon: skip connections departing after HORIZON_SECONDS (array is sorted by departure, latest first)
    size_t first_connection = 0; const char *horizon_text = getenv("HORIZON_SECONDS");
    if (horizon_text) { int32_t horizon = atoi(horizon_text); while (first_connection < connection_count && connections[first_connection].departure_seconds > horizon) first_connection++; }
    fprintf(stderr, "scanning %zu connections per place\n", connection_count - first_connection);
    // argument layout: TARGET ref ref ref , TARGET ref ...   (a literal "," separates runs)
    int argument = 2;
    while (argument < argc) {
        int32_t target = atoi(argv[argument++]);
        int reference_start = argument; while (argument < argc && strcmp(argv[argument], ",") != 0) argument++;
        int reference_end = argument; if (argument < argc) argument++;

        double start = now_seconds();
        for (int32_t s = 0; s < station_count; s++) profiles[s].count = 0;
        for (int32_t t = 0; t < trip_count; t++) trip_arrival[t] = NEVER;
        int32_t access_stations = 0;
        for (int32_t s = 0; s < station_count; s++) {
            float dx = station_xy[2 * s] - station_xy[2 * target], dy = station_xy[2 * s + 1] - station_xy[2 * target + 1];
            float distance = sqrtf(dx * dx + dy * dy);
            if (distance <= ACCESS_STRAIGHT_LINE_METRES) { walk_to_target[s] = (int32_t)ceilf(distance * DETOUR_FACTOR / WALK_METRES_PER_SECOND); access_stations++; }
            else walk_to_target[s] = NEVER;
        }
        double after_setup = now_seconds();

        for (size_t i = first_connection; i < connection_count; i++) {
            const Connection *c = &connections[i];
            int can_board = c->flags & 1, can_alight = c->flags & 2;
            int32_t best = trip_arrival[c->trip];                                           // stay seated
            if (can_alight) {
                int32_t walk = walk_to_target[c->arrival_station];
                if (walk != NEVER && c->arrival_seconds + walk < best) best = c->arrival_seconds + walk;   // get off and walk to the place
                int32_t transfer = profile_evaluate(&profiles[c->arrival_station], c->arrival_seconds);    // get off and change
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

        // hourly mean travel time per station for Tuesday departures, sampled every 5 minutes
        long long total_pairs = 0; int32_t reached_stations = 0;
        for (int32_t s = 0; s < station_count; s++) {
            const Profile *profile = &profiles[s]; total_pairs += profile->count; if (profile->count) reached_stations++;
            int32_t index = profile->count - 1, direct_walk = walk_to_target[s];
            for (int hour = 0; hour < 24; hour++) {
                long long sum = 0;
                for (int sample = 0; sample < 12; sample++) {
                    int32_t time = hour * 3600 + sample * 300;
                    while (index >= 0 && profile->pairs[index].departure < time - CHANGE_SLACK_SECONDS) index--;   // no slack before the first boarding
                    int32_t travel = index >= 0 ? profile->pairs[index].arrival - time : NEVER;
                    if (direct_walk != NEVER && direct_walk < travel) travel = direct_walk;
                    if (travel > CEILING_SECONDS) travel = CEILING_SECONDS;
                    sum += travel;
                }
                hourly_minutes[(size_t)s * 24 + hour] = (uint16_t)((sum / 12 + 30) / 60);
            }
        }
        double after_hourly = now_seconds();
        if (getenv("OUTPUT_PREFIX")) { char path[1024]; snprintf(path, sizeof path, "%s_%d.bin", getenv("OUTPUT_PREFIX"), target);
            FILE *out = fopen(path, "wb"); fwrite(hourly_minutes, sizeof(uint16_t), (size_t)station_count * 24, out); fclose(out); }
        { long long cells_day = 0, over_day = 0, cells_night = 0, over_night = 0;
          for (int32_t s = 0; s < station_count; s++) { if (!profiles[s].count) continue;
            for (int hour = 0; hour < 24; hour++) { int over = hourly_minutes[(size_t)s * 24 + hour] > 720;
              if (hour >= 6 && hour < 22) { cells_day++; over_day += over; } else { cells_night++; over_night += over; } } }
          printf("   share of station-hours above 12 h: daytime departures %.2f %%, night departures %.2f %%\n", 100.0 * over_day / cells_day, 100.0 * over_night / cells_night); }

        printf("target %d: setup %.2fs, scan %.2fs, hourly %.2fs, total %.2fs | access stations %d, stations with a profile %d of %d, profile pairs %lld (%.0f MB)\n",
               target, after_setup - start, after_scan - after_setup, after_hourly - after_scan, after_hourly - start,
               access_stations, reached_stations, station_count, total_pairs, total_pairs * 8.0 / 1e6);
        for (int r = reference_start; r < reference_end; r++) {
            int32_t s = atoi(argv[r]);
            printf("   from station %d: 03h %d min | 08h %d min | 13h %d min | 18h %d min | 22h %d min | pairs %d\n", s,
                   hourly_minutes[(size_t)s * 24 + 3], hourly_minutes[(size_t)s * 24 + 8], hourly_minutes[(size_t)s * 24 + 13],
                   hourly_minutes[(size_t)s * 24 + 18], hourly_minutes[(size_t)s * 24 + 22], profiles[s].count);
        }
        fflush(stdout);
    }
    struct rusage usage; getrusage(RUSAGE_SELF, &usage);
    fprintf(stderr, "peak memory %.0f MB\n", usage.ru_maxrss / 1024.0);
    return 0;
}
