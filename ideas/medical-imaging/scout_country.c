// scout_country INPUT FIRST LAST STRIDE KM PLACES OUT PART PARTS: scout view and full search (idea 5v) for one country and BOTH ways; Monday to Thursday, "Overall", every STRIDE-th tile from FIRST to LAST.
// OUT.PART: u16 [place][to, from][scout, full][tile], tenths of a minute. OUT.tiles: number of judged tiles, then all tiles of a row: the judged ones, then those at the train stations.
// KM = 99999 keeps every trip: then scout and full must be equal.
#include "engine/engine.c"
#include "trials/search/inputs.h"
#include <unistd.h>
#include <sys/wait.h>
static double *sx, *sy;
int main(int c, char **a) {
    int lo = atoi(a[2]), hi = atoi(a[3]), stride = atoi(a[4]), part = atoi(a[8]), parts = atoi(a[9]); double km = atof(a[5]); char name[1024]; int32_t n, trips, hops;
    load_inputs(a[1], 0);                                                        // the full timetable, shared by all places
    Container day = read_container(a[1], "weekday.bin");
    const int32_t *first = stream(&day, "trip_first_station", &trips), *start = stream(&day, "trip_start_time", &n), *arr = stream(&day, "hop_arrival_station", &hops); const uint16_t *len = stream(&day, "trip_hops", &n), *ride = stream(&day, "hop_ride", &n), *dwell = stream(&day, "hop_dwell", &n); const uint8_t *mode = stream(&day, "trip_mode", &n), *flags = stream(&day, "hop_flags", &n);
    // the timetable's lists beside the streams: hops that start at another station than the last one ended, rides and stops too long for 16 bits
    static const char *names[6] = {"mismatch_hop", "mismatch_station", "long_ride_hop", "long_ride_seconds", "long_dwell_hop", "long_dwell_seconds"}; const int32_t *lists[6]; int32_t size[6]; for (int i = 0; i < 6; i++) lists[i] = stream(&day, names[i], &size[i]);
    // a station lies where the tile with the shortest walk to it lies; a train station is one where a train stops
    sx = malloc(8 * (size_t)station_count); sy = malloc(8 * (size_t)station_count); int32_t *walk = malloc(4 * (size_t)station_count), *at = malloc(4 * (size_t)station_count); for (int s = 0; s < station_count; s++) walk[s] = 1 << 30, at[s] = -1, sx[s] = sy[s] = 1e9;
    for (int t = 0; t < tile_count; t++) for (int k = access_offsets[t]; k < access_offsets[t + 1]; k++) if (access_seconds[k] < walk[access_stations[k]]) walk[access_stations[k]] = access_seconds[k], at[access_stations[k]] = t;
    for (int s = 0; s < station_count; s++) if (at[s] >= 0) sy[s] = tile_latitude[at[s]] * 110.6e-7, sx[s] = tile_longitude[at[s]] * 1e-7;
    // bones: every train; with the setting BONES=60 also every bus or tram that gets 60 km or more away from its first stop
    uint8_t *mark = calloc(tile_count, 1), *train = calloc(station_count, 1), *bone = calloc(trips, 1); double far = getenv("BONES") ? atof(getenv("BONES")) : 1e9; int32_t *calls = calloc(station_count, 4); long long bones = 0;
    for (int t = 0, h = 0; t < trips; h += len[t++]) { bone[t] = mode[t] == 2; int f = first[t]; double g = 111.3 * cos(sy[f] / 110.6 * M_PI / 180); if (sx[f] < 1e8) for (int k = 0; k < len[t] && !bone[t]; k++) { int q = arr[h + k]; bone[t] = sx[q] < 1e8 && hypot(sy[q] - sy[f], (sx[q] - sx[f]) * g) >= far; }
        if (bone[t]) { bones += len[t]; if (mode[t] != 2) for (int k = 0; k < len[t]; k++) calls[arr[h + k]]++; } }
    for (int t = 0, h = 0; t < trips; h += len[t++]) if (mode[t] == 2) { train[first[t]] = 1; for (int k = 0; k < len[t]; k++) train[arr[h + k]] = 1; }
    for (int s = 0; s < station_count; s++) if (train[s] && at[s] >= lo && at[s] < hi) mark[at[s]] = 1;
    if (far < 1e8) { static int32_t best[400][2000]; for (int s = 0; s < station_count; s++) if (calls[s] && at[s] >= lo && at[s] < hi) { int y = (int)(sy[s] / 5) - 600, x = (int)((sx[s] + 30) * 111.3 * cos(sy[s] / 110.6 * M_PI / 180) / 5); int r = ((y % 400) + 400) % 400, q = x % 2000; if (calls[s] > (best[r][q] ? calls[best[r][q] - 1] : 0)) best[r][q] = s + 1; }      // of the bus stops the busiest one per square of 5 km
        for (int r = 0; r < 400; r++) for (int q = 0; q < 2000; q++) if (best[r][q]) mark[at[best[r][q] - 1]] = 1; }
    if (part == 0) fprintf(stderr, "bones: %lld of %d rides\n", bones, hops);
    int count = 0, m1 = 0; int32_t *tile = malloc(4 * (size_t)(hi - lo)); for (int t = lo; t < hi; t += stride) tile[count++] = t; m1 = count; for (int t = lo; t < hi; t++) if (mark[t]) tile[count++] = t;
    if (part == 0) { snprintf(name, 1024, "%s.tiles", a[7]); FILE *g = fopen(name, "wb"); fwrite(&m1, 4, 1, g); fwrite(tile, 4, count, g); fclose(g); }
    int32_t *off = malloc(4 * (size_t)(count + 1)), e = 0; for (int i = 0; i < count; i++) e += access_offsets[tile[i] + 1] - access_offsets[tile[i]]; int32_t *st = malloc(4 * (size_t)e + 4), *se = malloc(4 * (size_t)e + 4), *dw = malloc(4 * (size_t)count); e = 0;
    for (int i = 0; i < count; i++) { off[i] = e; for (int k = access_offsets[tile[i]]; k < access_offsets[tile[i] + 1]; k++) st[e] = access_stations[k], se[e++] = access_seconds[k]; } off[count] = e;
    snprintf(name, 1024, "%s.%d", a[7], part); FILE *o = fopen(name, "wb"), *list = fopen(a[6], "r"); int place, nr = 0; fclose(o);
    while (fscanf(list, "%d", &place) == 1) { if (nr++ % parts != part) continue;
        pid_t child = fork(); if (child) { int s; waitpid(child, &s, 0); if (s) stop("place", a[6]); continue; }
        double py = tile_latitude[place] * 110.6e-7, pl = tile_longitude[place] * 1e-7, f = 111.3 * cos(tile_latitude[place] * 1e-7 * M_PI / 180); int T = 0, H = 0; uint8_t *near = malloc(station_count); for (int s = 0; s < station_count; s++) near[s] = hypot(sy[s] - py, (sx[s] - pl) * f) < km;
        int32_t *F = malloc(4 * (size_t)trips), *ST = malloc(4 * (size_t)trips), *A = malloc(4 * (size_t)hops); uint16_t *L = malloc(2 * (size_t)trips), *R = malloc(2 * (size_t)hops), *D = malloc(2 * (size_t)hops); uint8_t *M = malloc(trips), *G = malloc(hops);
        int32_t *cut[6], cuts[3] = {0}, seen[3] = {0}; for (int i = 0; i < 6; i++) cut[i] = malloc(4 * (size_t)size[i] + 4);
        for (int t = 0, h = 0; t < trips; h += len[t++]) { int keep = bone[t] || near[first[t]]; for (int k = 0; k < len[t] && !keep; k++) keep = near[arr[h + k]]; for (int i = 0; i < 3; i++) for (; seen[i] < size[2 * i] && lists[2 * i][seen[i]] < h + len[t]; seen[i]++) if (keep) cut[2 * i][cuts[i]] = lists[2 * i][seen[i]] - h + H, cut[2 * i + 1][cuts[i]++] = lists[2 * i + 1][seen[i]];
            if (!keep) continue;
            F[T] = first[t]; ST[T] = start[t]; L[T] = len[t]; M[T++] = mode[t]; memcpy(A + H, arr + h, 4 * len[t]); memcpy(R + H, ride + h, 2 * len[t]); memcpy(D + H, dwell + h, 2 * len[t]); memcpy(G + H, flags + h, len[t]); H += len[t]; }
        int full = 0, table = begin_table(T, H); if (table < 0 || finish_table(table, F, ST, L, M, A, R, D, G, cuts[0], cut[0], cut[1], cuts[1], cut[2], cut[3], cuts[2], cut[4], cut[5], 0, CLOCK_LIMIT) < 0) stop("finish", "");
        walk_straight(place); for (int i = 0; i < count; i++) dw[i] = direct_walk[tile[i]]; uint16_t *m = malloc(48 * (size_t)count), *v = malloc(2 * (size_t)count); int k = access_offsets[place]; double s[4]; o = fopen(name, "ab");
        for (int j = 0; j < 4; j++) { int tb = j & 1 ? full : table; choose_days(tb, tb, tb); double t0 = now_seconds(); if (scan(j >> 1, access_offsets[place + 1] - k, access_stations + k, access_seconds + k, 1) < 0) stop("scan", ""); s[j] = now_seconds() - t0; evaluate_tiles(count, off, st, se, dw, 0, m);
            for (int i = 0; i < count; i++) { double q = 0; for (int h = 6; h < 20; h++) { int x = m[24 * (size_t)i + h]; q += (x < 1440 ? x : 1440) * (h < 10 || h > 15 ? 2 / 4. : 1 / 6.); } v[i] = (uint16_t)(q / 5 * 10 + .5); } fwrite(v, 2, count, o); }
        fclose(o); fprintf(stderr, "%d rides %d of %d search to %.3f %.3f from %.3f %.3f\n", place, H, hops, s[0], s[1], s[2], s[3]); _exit(0);
    }
    return 0;
}
