// Reviewer's test, step 3: the door-to-door answer worked out the plain way, forwards in time, one starting moment at a time,
// from the hops that export_hops.py took from the raw feed. Shares no code with engine/ or checks/plain_search.mjs.
//
// One question: leaving the origin tile at moment m (second of "today"), when is one at the destination tile at the earliest?
//   - walk from the origin to a station of its access list (optionally on over one footpath), board anything leaving from then on;
//   - ride; staying seated is free; boarding and alighting only where the feed allows it;
//   - after alighting, 120 s before boarding again at the same station, footpath seconds + 120 s at a footpath neighbour;
//   - after the last ride walk from the station (optionally over one footpath first) to the destination;
//   - or walk all the way (the direct walk). Travel time is capped at 24 hours.
// Hourly value = mean over all 3,600 starting seconds of the hour in whole seconds, then rounded to minutes (TECHNICAL-NOTES 3.6).
// All hops of yesterday's service day (24 hours earlier), today's and tomorrow's (24 hours later) are used, without the cuts
// of TECHNICAL-NOTES 3.4, which must not matter within the 24-hour cap.
//
// Usage: reference_search HOPS_YESTERDAY HOPS_TODAY HOPS_TOMORROW FOLDER_WITH_FOOTPATHS JOURNEYS_FILE
// Prints per journey the 24 values next to the engine's two rows from the journeys file, and the legs of the 08:00 and 23:30 trips.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#define NEVER 0x3fffffff
#define DAY 86400
#define SLACK 120
typedef struct { int32_t trip, from, to, leaves, arrives, flags; } Hop;

static void *read_all(const char *path, size_t *bytes) {
    FILE *f = fopen(path, "rb"); if (!f) { perror(path); exit(1); }
    fseek(f, 0, SEEK_END); *bytes = (size_t)ftell(f); fseek(f, 0, SEEK_SET);
    void *block = malloc(*bytes ? *bytes : 1); if (fread(block, 1, *bytes, f) != *bytes) { perror(path); exit(1); }
    fclose(f); return block;
}
static int by_departure(const void *a, const void *b) {       // stable through the original position kept in the pointer order
    const Hop *x = a, *y = b;
    if (x->leaves != y->leaves) return x->leaves < y->leaves ? -1 : 1;
    return x < y ? -1 : x > y;                                 // never reached by qsort safely; mergesort below is used instead
}
static void merge_sort(Hop *hops, Hop *spare, size_t count) {  // stable: hops of one trip inside one second keep their order
    if (count < 2) return;
    size_t half = count / 2; merge_sort(hops, spare, half); merge_sort(hops + half, spare, count - half);
    size_t a = 0, b = half, out = 0;
    while (a < half && b < count) spare[out++] = hops[b].leaves < hops[a].leaves ? hops[b++] : hops[a++];
    while (a < half) spare[out++] = hops[a++];
    while (b < count) spare[out++] = hops[b++];
    memcpy(hops, spare, count * sizeof(Hop));
}

static Hop *hops; static size_t hop_count; static int32_t trip_total, station_count;
static int32_t *footpath_offsets, *footpath_targets, *footpath_seconds;
static int32_t *ready_at, *walk_to_end, *came_by; static uint8_t *on_trip; static int32_t *boarded_at;

// without_limit: no cap at 24 hours, for the recount of the hourly mean, which needs an arrival that never gets earlier
// when one leaves later.
static int without_limit = 0;
// came_by[station]: the hop by which the station's ready time was set (-1: walked from the origin).
static int32_t search(int32_t moment, int32_t n_origin, const int32_t *origin, int32_t direct, int32_t *last_hop) {
    for (int32_t s = 0; s < station_count; s++) { ready_at[s] = NEVER; came_by[s] = -1; }
    memset(on_trip, 0, (size_t)trip_total);
    for (int32_t i = 0; i < n_origin; i++) {
        int32_t s = origin[2 * i], t = moment + origin[2 * i + 1];
        if (t < ready_at[s]) ready_at[s] = t;
        for (int32_t f = footpath_offsets[s]; f < footpath_offsets[s + 1]; f++) if (t + footpath_seconds[f] < ready_at[footpath_targets[f]]) ready_at[footpath_targets[f]] = t + footpath_seconds[f];
    }
    int32_t best = direct == NEVER ? NEVER : moment + direct; *last_hop = -1;
    size_t low = 0, high = hop_count;
    while (low < high) { size_t mid = (low + high) / 2; if (hops[mid].leaves < moment) low = mid + 1; else high = mid; }
    for (size_t h = low; h < hop_count; h++) {
        const Hop *hop = &hops[h];
        if (hop->leaves >= best || (!without_limit && hop->leaves > moment + DAY)) break;
        if (!on_trip[hop->trip]) {
            if (!(hop->flags & 1) || ready_at[hop->from] > hop->leaves) continue;
            on_trip[hop->trip] = 1; boarded_at[hop->trip] = (int32_t)h;
        }
        if (!(hop->flags & 2)) continue;
        int32_t s = hop->to, t = hop->arrives;
        if (walk_to_end[s] != NEVER && t + walk_to_end[s] < best) { best = t + walk_to_end[s]; *last_hop = (int32_t)h; }
        if (t + SLACK < ready_at[s]) { ready_at[s] = t + SLACK; came_by[s] = (int32_t)h; }
        for (int32_t f = footpath_offsets[s]; f < footpath_offsets[s + 1]; f++) {
            int32_t n = footpath_targets[f], ready = t + footpath_seconds[f] + SLACK;
            if (ready < ready_at[n]) { ready_at[n] = ready; came_by[n] = (int32_t)h; }
        }
    }
    return !without_limit && best - moment > DAY ? moment + DAY : best;
}

// The hourly value since 20 Dec 2026: the mean of the travel time over all 3,600 starting seconds of the hour, each limited
// by the direct walk and by 24 hours. The arrival by public transport never gets earlier when one leaves later, so where
// it is the same at both ends of a stretch of seconds it is the same in between, and those seconds need no search.
static int32_t n_origin_now; static const int32_t *origin_now;
static int32_t arrival_by_transport(int32_t moment) { int32_t last_hop; without_limit = 1; int32_t arrival = search(moment, n_origin_now, origin_now, NEVER, &last_hop); without_limit = 0; return arrival; }
static int64_t sum_of_travel_seconds(int32_t direct, int32_t first, int32_t last, int32_t arrival_first, int32_t arrival_last) {
    if (arrival_first == arrival_last || last == first + 1) {
        int64_t sum = 0;
        for (int32_t second = first; second <= last; second++) {
            int64_t travel = (int64_t)(second == last ? arrival_last : arrival_first) - second;
            if (direct != NEVER && direct < travel) travel = direct;
            sum += travel > DAY ? DAY : travel;
        }
        return sum;
    }
    int32_t middle = first + (last - first) / 2, arrival_middle = arrival_by_transport(middle), arrival_next = arrival_by_transport(middle + 1);
    return sum_of_travel_seconds(direct, first, middle, arrival_first, arrival_middle) + sum_of_travel_seconds(direct, middle + 1, last, arrival_next, arrival_last);
}
static void print_time(int32_t t) { printf("%s%02d:%02d:%02d", t >= DAY ? "+1d " : "", t % DAY / 3600, t % 3600 / 60, t % 60); }
static void print_legs(int32_t last_hop) {                    // backwards from the last ride; printed last ride first
    for (int32_t h = last_hop, guard = 0; h >= 0 && guard < 20; guard++) {
        int32_t first = boarded_at[hops[h].trip];
        printf("      ride trip#%d  station %d ", hops[h].trip, hops[first].from); print_time(hops[first].leaves);
        printf("  ->  station %d ", hops[h].to); print_time(hops[h].arrives); printf("\n");
        h = came_by[hops[first].from];
    }
}

int main(int argc, char **argv) {
    if (argc != 6) { fprintf(stderr, "usage: reference_search HOPS_YESTERDAY HOPS_TODAY HOPS_TOMORROW FOOTPATH_FOLDER JOURNEYS\n"); return 1; }
    (void)by_departure;
    size_t bytes[3]; Hop *day[3]; int32_t trip_base = 0;
    for (int d = 0; d < 3; d++) { day[d] = read_all(argv[1 + d], &bytes[d]); hop_count += bytes[d] / sizeof(Hop); }
    hops = malloc(hop_count * sizeof(Hop)); Hop *spare = malloc(hop_count * sizeof(Hop)); size_t at = 0;
    for (int d = 0; d < 3; d++) {
        size_t n = bytes[d] / sizeof(Hop); int32_t trips = 0;
        for (size_t i = 0; i < n; i++) {
            Hop hop = day[d][i]; if (hop.trip + 1 > trips) trips = hop.trip + 1;
            hop.trip += trip_base; hop.leaves += (d - 1) * DAY; hop.arrives += (d - 1) * DAY; hops[at++] = hop;
        }
        trip_base += trips; free(day[d]);
    }
    trip_total = trip_base; merge_sort(hops, spare, hop_count); free(spare);
    char path[4096]; size_t size;
    snprintf(path, sizeof path, "%s/footpath_offsets.i32", argv[4]); footpath_offsets = read_all(path, &size); station_count = (int32_t)(size / 4) - 1;
    snprintf(path, sizeof path, "%s/footpath_targets.i32", argv[4]); footpath_targets = read_all(path, &size);
    snprintf(path, sizeof path, "%s/footpath_seconds.i32", argv[4]); footpath_seconds = read_all(path, &size);
    ready_at = malloc(4 * (size_t)station_count); walk_to_end = malloc(4 * (size_t)station_count); came_by = malloc(4 * (size_t)station_count);
    on_trip = malloc((size_t)trip_total); boarded_at = malloc(4 * (size_t)trip_total);
    printf("%zu hops, %d trips, %d stations\n", hop_count, trip_total, station_count);

    FILE *journeys = fopen(argv[5], "r"); if (!journeys) { perror(argv[5]); return 1; }
    static char line[1 << 16]; char name[512] = ""; int32_t direct = NEVER, origin[512], n_origin = 0, engine[2][24], different = 0, compared = 0;
    while (fgets(line, sizeof line, journeys)) {
        char *rest = line + 2; line[strcspn(line, "\n")] = 0;
        if (line[0] == 'J') snprintf(name, sizeof name, "%.500s", rest);
        else if (line[0] == 'W') direct = atoi(rest);
        else if (line[0] == 'O' || line[0] == 'D') {
            int32_t n = (int32_t)strtol(rest, &rest, 10);
            if (line[0] == 'D') for (int32_t s = 0; s < station_count; s++) walk_to_end[s] = NEVER;
            for (int32_t i = 0; i < n; i++) {
                int32_t s = (int32_t)strtol(rest, &rest, 10), w = (int32_t)strtol(rest, &rest, 10);
                if (line[0] == 'O') { origin[2 * i] = s; origin[2 * i + 1] = w; n_origin = n; continue; }
                if (w < walk_to_end[s]) walk_to_end[s] = w;
                for (int32_t f = footpath_offsets[s]; f < footpath_offsets[s + 1]; f++) if (w + footpath_seconds[f] < walk_to_end[footpath_targets[f]]) walk_to_end[footpath_targets[f]] = w + footpath_seconds[f];
            }
        } else if (line[0] == 'T' || line[0] == 'F') {
            for (int hour = 0; hour < 24; hour++) engine[line[0] == 'F'][hour] = (int32_t)strtol(rest, &rest, 10);
            if (line[0] == 'T') continue;
            printf("\n%s   (direct walk %d s)\n   hour: reference / engine to / engine from\n", name, direct);
            for (int hour = 0; hour < 24; hour++) {
                n_origin_now = n_origin; origin_now = origin;
                int64_t sum = sum_of_travel_seconds(direct, hour * 3600, hour * 3600 + 3599, arrival_by_transport(hour * 3600), arrival_by_transport(hour * 3600 + 3599));
                int32_t mine = (int32_t)((sum / 3600 + 30) / 60); compared += 2;
                int wrong = (mine != engine[0][hour]) + (mine != engine[1][hour]); different += wrong;
                printf("   %02d: %4d / %4d / %4d%s\n", hour, mine, engine[0][hour], engine[1][hour], wrong ? "   <-- DIFFERENT" : "");
            }
            const int32_t shown[2] = { 8 * 3600, 23 * 3600 + 1800 };
            for (int i = 0; i < 2; i++) {
                int32_t last_hop, arrival = search(shown[i], n_origin, origin, direct, &last_hop);
                printf("   leaving at "); print_time(shown[i]); printf(": there at "); print_time(arrival); printf(" (%d s)%s; last ride first:\n", arrival - shown[i], last_hop < 0 ? " on foot or capped" : "");
                print_legs(last_hop);
            }
        }
    }
    printf("\n%s: %d of %d hourly values differ from the reference\n", different ? "FAILED" : "PASSED", different, compared);
    return different != 0;
}
