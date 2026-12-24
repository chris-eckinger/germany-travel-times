// Recount of "Arrive by" (prototype/arrivals.c) from the bare timetable. It shares no code with the page: a plain search backwards finds the latest second of leaving
// that is there by a moment, a plain search forwards says how early that trip arrives; so the hour is gone through trip by trip, and every second of it is counted.
//     cc -O2 -o recount checks/arrivals_recount.c && ./recount <folder of arrivals_timetable.mjs> [day] [day before] ... < questions
// questions, one per line: to|from  place  tile  seconds on foot all the way  hour hour ... -1       answer: the same line without -1, then : and the minutes of each hour
// Rules as in checks/plain_search.mjs: a change takes the parts of both kinds of vehicle; on the way to a neighbouring station the walk counts instead if it is longer than the
// trains' extras; the lists of both ends also hold the neighbours of their stations. The last kind of day named (without any: weekday)
// is that of every day before it too, for example: sunday saturday friday weekday.
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
enum { DAY = 86400, NEVER = 1 << 29, FIRST = -DAY, SECONDS = 2 * DAY };
typedef struct { int32_t trip, from, to, leaves, arrives; } Ride;
enum { DAYS = 6 };
static Ride *rides, *file_rides[DAYS]; static uint8_t *kinds, *file_kinds[DAYS], *rows; static long file_count[DAYS]; static int32_t *change, *path_at, *path_to, *path_walk, *back_at, *back_from, *back_walk, stations, trips; static long total, *first_of;
static void *whole(const char *folder, const char *name, long *bytes) {
    char path[4096]; snprintf(path, sizeof path, "%s/%s", folder, name); FILE *file = fopen(path, "rb"); if (!file) { perror(path); exit(2); }
    fseek(file, 0, SEEK_END); *bytes = ftell(file); rewind(file); void *data = malloc((size_t)*bytes + 8); if (fread(data, 1, (size_t)*bytes, file) != (size_t)*bytes) exit(2); fclose(file); return data;
}
typedef struct { char name[64]; int32_t count, *station, *walk; } Spot; static Spot spots[4096]; static int spot_count;
static const Spot *spot(const char *name) { for (int s = 0; s < spot_count; s++) if (!strcmp(spots[s].name, name)) return spots + s; fprintf(stderr, "no spot %s\n", name); exit(2); }
static int32_t part(int32_t station, int kind) { return change[4 * rows[station] + kind]; }
static int32_t extra(int32_t station, int kind) { return kind == 2 ? change[4 * rows[station] + 3] : 0; }
static int32_t change_here(int32_t station, int off, int on) { return part(station, off) + extra(station, off) + part(station, on) + extra(station, on); }
static int32_t change_on_foot(int32_t one, int off, int32_t other, int on, int32_t walk) { const int32_t extras = extra(one, off) + extra(other, on); return part(one, off) + part(other, on) + (walk > extras ? walk : extras); }
static int32_t *moment, *start_walk, *end_walk; static uint8_t *on_trip;
static int32_t latest_leaving(int32_t until) {
    int32_t best = -NEVER; for (long m = 0; m < 3L * stations; m++) moment[m] = -NEVER; memset(on_trip, 0, 6L * trips);
    if (until + 1 - FIRST < 1) return best;
    for (long h = first_of[(until + 1 < DAY ? until + 1 : DAY) - FIRST] - 1; h >= 0; h--) {
        const Ride *r = rides + h; if (r->leaves <= best || r->leaves < until - DAY - 3600) break;
        const int kind = kinds[h] >> 2;
        if (!on_trip[r->trip]) { if (!(kinds[h] & 2) || !(r->arrives + end_walk[r->to] <= until || r->arrives <= moment[3 * r->to + kind])) continue; on_trip[r->trip] = 1; }
        if (!(kinds[h] & 1)) continue;
        if (r->leaves - start_walk[r->from] > best) best = r->leaves - start_walk[r->from];
        for (int off = 0; off < 3; off++) { int32_t *known = moment + 3 * r->from + off; const int32_t own = r->leaves - change_here(r->from, off, kind); if (own > *known) *known = own; }
        for (int32_t p = back_at[r->from]; p < back_at[r->from + 1]; p++) for (int off = 0; off < 3; off++) { int32_t *known = moment + 3 * back_from[p] + off; const int32_t own = r->leaves - change_on_foot(back_from[p], off, r->from, kind, back_walk[p]); if (own > *known) *known = own; }
    }
    return best;                                                    // may lie up to an hour more than a day back: see main
}
static int32_t earliest_arrival(int32_t leaves) {
    int32_t best = NEVER; for (long m = 0; m < 3L * stations; m++) moment[m] = NEVER; memset(on_trip, 0, 6L * trips);
    if (leaves < FIRST) return best;
    for (long h = first_of[leaves - FIRST]; h < total; h++) {
        const Ride *r = rides + h; if (r->leaves >= best) break;
        const int kind = kinds[h] >> 2;
        if (!on_trip[r->trip]) { if (!(kinds[h] & 1) || !(leaves + start_walk[r->from] <= r->leaves || moment[3 * r->from + kind] <= r->leaves)) continue; on_trip[r->trip] = 1; }
        if (!(kinds[h] & 2)) continue;
        if (r->arrives + end_walk[r->to] < best) best = r->arrives + end_walk[r->to];
        for (int on = 0; on < 3; on++) { int32_t *known = moment + 3 * r->to + on; const int32_t own = r->arrives + change_here(r->to, kind, on); if (own < *known) *known = own; }
        for (int32_t p = path_at[r->to]; p < path_at[r->to + 1]; p++) for (int on = 0; on < 3; on++) { int32_t *known = moment + 3 * path_to[p] + on; const int32_t own = r->arrives + change_on_foot(r->to, kind, path_to[p], on, path_walk[p]); if (own < *known) *known = own; }
    }
    return best;
}
static void put(int32_t *walks, const Spot *s) {
    for (int32_t station = 0; station < stations; station++) walks[station] = NEVER;
    for (int32_t e = 0; e < s->count; e++) { const int32_t station = s->station[e], walk = s->walk[e]; if (walk < walks[station]) walks[station] = walk; }
    for (int32_t e = 0; e < s->count; e++) for (int32_t p = path_at[s->station[e]]; p < path_at[s->station[e] + 1]; p++) if (s->walk[e] + path_walk[p] < walks[path_to[p]]) walks[path_to[p]] = s->walk[e] + path_walk[p];
}
int main(int argc, char **argv) {
    if (argc < 2) return 2;
    long bytes; const char *folder = argv[1]; 
    for (int day = 0; day < DAYS; day++) {
        const int named = argc < 3 ? 0 : day < argc - 2 ? day : argc - 3; if (day && named < day) { file_rides[day] = file_rides[day - 1]; file_kinds[day] = file_kinds[day - 1]; file_count[day] = file_count[day - 1]; continue; }
        char file[64]; const char *kind = argc < 3 ? "weekday" : argv[2 + named]; snprintf(file, sizeof file, "rides_%s", kind); file_rides[day] = whole(folder, file, &bytes); file_count[day] = bytes / (long)sizeof(Ride); snprintf(file, sizeof file, "kinds_%s", kind); file_kinds[day] = whole(folder, file, &bytes);
    }
     rows = whole(folder, "station_rows", &bytes); change = whole(folder, "change_rows", &bytes);
    path_at = whole(folder, "path_offsets", &bytes); stations = (int32_t)(bytes / 4) - 1; path_to = whole(folder, "path_targets", &bytes); path_walk = whole(folder, "path_seconds", &bytes);
    const long path_count = bytes / 4; back_at = calloc((size_t)stations + 2, 4); back_from = malloc((size_t)bytes + 4); back_walk = malloc((size_t)bytes + 4);
    for (long p = 0; p < path_count; p++) back_at[path_to[p] + 2]++;
    for (int32_t s = 0; s < stations; s++) back_at[s + 2] += back_at[s + 1];
    for (int32_t s = 0; s < stations; s++) for (int32_t p = path_at[s]; p < path_at[s + 1]; p++) { const int32_t at = back_at[path_to[p] + 1]++; back_from[at] = s; back_walk[at] = path_walk[p]; }
    char name[4096]; snprintf(name, sizeof name, "%s/access.txt", folder); FILE *file = fopen(name, "r"); if (!file) return 2;
    while (spot_count < 4096 && fscanf(file, "%63s %d", spots[spot_count].name, &spots[spot_count].count) == 2) { Spot *s = spots + spot_count++; s->station = malloc(4 * (size_t)s->count + 4); s->walk = malloc(4 * (size_t)s->count + 4); for (int32_t e = 0; e < s->count; e++) if (fscanf(file, "%d %d", s->station + e, s->walk + e) != 2) return 2; }
    fclose(file);
    // The rides of six days, moved to the two days from yesterday 0:00 on, in the order of leaving.
    for (int day = 0; day < DAYS; day++) for (long h = 0; h < file_count[day]; h++) if (file_rides[day][h].trip >= trips) trips = file_rides[day][h].trip + 1;
    first_of = calloc(SECONDS + 2, sizeof(long));
    for (int day = 0; day < DAYS; day++) for (long h = 0; h < file_count[day]; h++) { const int32_t at = file_rides[day][h].leaves - day * DAY - FIRST; if (at >= 0 && at < SECONDS) first_of[at + 1]++; }
    for (int s = 0; s < SECONDS; s++) first_of[s + 1] += first_of[s];
    total = first_of[SECONDS]; rides = malloc((size_t)total * sizeof(Ride)); kinds = malloc((size_t)total); long *next = malloc((SECONDS + 1) * sizeof(long)); memcpy(next, first_of, (SECONDS + 1) * sizeof(long));
    for (int day = 0; day < DAYS; day++) for (long h = 0; h < file_count[day]; h++) { const Ride *r = file_rides[day] + h; const int32_t at = r->leaves - day * DAY - FIRST; if (at < 0 || at >= SECONDS) continue; const long to = next[at]++; rides[to] = (Ride){ r->trip + day * trips, r->from, r->to, r->leaves - day * DAY, r->arrives - day * DAY }; kinds[to] = file_kinds[day][h]; }
    moment = malloc(12 * (size_t)stations); start_walk = malloc(4 * (size_t)stations); end_walk = malloc(4 * (size_t)stations); on_trip = malloc(6 * (size_t)trips);
    fprintf(stderr, "%ld rides in two days, %d stations\n", total, stations);
    char way[8], place[64], tile[64]; int32_t direct;
    while (scanf("%7s %63s %63s %d", way, place, tile, &direct) == 4) {
        const int is_to = !strcmp(way, "to"); put(is_to ? end_walk : start_walk, spot(place)); put(is_to ? start_walk : end_walk, spot(tile));
        const long limit = direct < DAY ? direct : DAY; int32_t hour, asked[24], minutes[24], hours = 0; long over = 0, found = 0;
        while (scanf("%d", &hour) == 1 && hour >= 0) {
            long sum = 0;
            for (int32_t t = 3600 * hour + 3599; t >= 3600 * hour;) {
                const int32_t leaves = latest_leaving(t);
                // More than 24 hours: no connection, until the same departure is less than a day away.
                if (leaves < t - DAY) { const int32_t stop = leaves + DAY > 3600 * hour - 1 ? leaves + DAY : 3600 * hour - 1; found++; sum += limit * (t - stop); t = stop; continue; }
                const int32_t arrives = earliest_arrival(leaves); if (arrives > t) { fprintf(stderr, "the two searches disagree\n"); return 1; }
                found++; if (leaves < 0) over++; if (getenv("SHOW")) fprintf(stderr, "%s %s: there by %.2f leave %.2f arrive %.2f\n", place, tile, t / 3600., leaves / 3600., arrives / 3600.);
                for (; t >= 3600 * hour && t >= arrives; t--) sum += (long)t - leaves < limit ? (long)t - leaves : limit;
            }
            asked[hours] = hour; minutes[hours++] = (int32_t)((sum / 3600 + 30) / 60);
        }
        printf("%s %s %s %d", way, place, tile, direct); for (int h = 0; h < hours; h++) printf(" %d", asked[h]); printf(" :"); for (int h = 0; h < hours; h++) printf(" %d", minutes[h]); printf(" | %ld %ld\n", found, over); fflush(stdout);
    }
    return 0;
}
