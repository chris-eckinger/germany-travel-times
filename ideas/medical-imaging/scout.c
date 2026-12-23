// scout INPUT WAY(0 to, 1 from) KM OUT TILES_FILE PART PARTS STATIONS_DIR: the "scout view" of idea 5v. For each place a search with all trains and those other trips that touch a station within KM km of the place.
// Writes per place the average "Overall" of every tile (tenths of a minute, u16) as this small timetable gives it. Prints the rides used and the seconds of the search alone.
#include "engine/engine.c"
#include "trials/search/inputs.h"
#include <unistd.h>
#include <sys/wait.h>
int main(int c, char **a) {
    int way = atoi(a[2]), part = atoi(a[6]), parts = atoi(a[7]); double km = atof(a[3]); char name[1024]; int32_t n, trips, hops;
    Container day = read_container(a[1], "weekday.bin");
    const int32_t *first = stream(&day, "trip_first_station", &trips), *start = stream(&day, "trip_start_time", &n), *arr = stream(&day, "hop_arrival_station", &hops); const uint16_t *len = stream(&day, "trip_hops", &n), *ride = stream(&day, "hop_ride", &n), *dwell = stream(&day, "hop_dwell", &n); const uint8_t *mode = stream(&day, "trip_mode", &n), *flags = stream(&day, "hop_flags", &n);
    snprintf(name, 1024, "%s/latitude_e7", a[8]); FILE *f = fopen(name, "rb"); int32_t *la = malloc(4000000), *lo = malloc(4000000); fread(la, 4, 1000000, f); fclose(f); snprintf(name, 1024, "%s/longitude_e7", a[8]); f = fopen(name, "rb"); fread(lo, 4, 1000000, f); fclose(f);
    int32_t *F = malloc(4 * (size_t)trips), *ST = malloc(4 * (size_t)trips), *A = malloc(4 * (size_t)hops); uint16_t *L = malloc(2 * (size_t)trips), *R = malloc(2 * (size_t)hops), *D = malloc(2 * (size_t)hops); uint8_t *M = malloc(trips), *G = malloc(hops);
    FILE *o = fopen(a[4], "wb"), *list = fopen(a[5], "r"); int place, at = 0;
    while (fscanf(list, "%d", &place) == 1) { if (at++ % parts != part) continue;
        pid_t child = 0; fflush(o); if ((child = fork())) { int st; waitpid(child, &st, 0); fseek(o, 0, SEEK_END); continue; }      // the engine keeps one state: a process per place
        Container paths = read_container(a[1], "footpaths.bin"), stations = read_container(a[1], "stations.bin"), tiles = read_container(a[1], "tiles.bin"); int32_t count, targets, numbers;
        const int32_t *offsets = stream(&paths, "footpath_offsets", &count), *target = stream(&paths, "footpath_targets", &targets); const uint16_t *walk = stream(&paths, "footpath_seconds", &targets); int32_t *sec = malloc(4 * (size_t)targets); for (int i = 0; i < targets; i++) sec[i] = walk[i];
        if (set_stations(count - 1, offsets, target, sec)) stop("set_stations", ""); const uint8_t *rows = stream(&stations, "change_row", &count); const int32_t *cr = stream(&stations, "change_rows", &numbers); set_change_times(rows, numbers / 4, cr);
        tile_latitude = stream(&tiles, "latitude_e7", &tile_count); tile_longitude = stream(&tiles, "longitude_e7", &count); access_offsets = stream(&tiles, "access_offsets", &count); int32_t e; access_stations = stream(&tiles, "access_stations", &e); const uint16_t *ac = stream(&tiles, "access_seconds", &e); access_seconds = malloc(4 * (size_t)e); for (int i = 0; i < e; i++) access_seconds[i] = ac[i]; direct_walk = malloc(4 * (size_t)tile_count);
        double py = tile_latitude[place] * 110.6e-7, px = tile_longitude[place] * 70.04e-7; int T = 0, H = 0;
        #define NEAR(s) (km > 0 && fabs(la[s] * 110.6e-7 - py) < km && fabs(lo[s] * 70.04e-7 - px) < km && hypot(la[s] * 110.6e-7 - py, lo[s] * 70.04e-7 - px) < km)
        for (int t = 0, h = 0; t < trips; h += len[t++]) { int keep = mode[t] == 2 || NEAR(first[t]); for (int k = 0; k < len[t] && !keep; k++) keep = NEAR(arr[h + k]); if (!keep) continue;
            F[T] = first[t]; ST[T] = start[t]; L[T] = len[t]; M[T++] = mode[t]; memcpy(A + H, arr + h, 4 * len[t]); memcpy(R + H, ride + h, 2 * len[t]); memcpy(D + H, dwell + h, 2 * len[t]); memcpy(G + H, flags + h, len[t]); H += len[t]; }
        int table = begin_table(T, H), z = 0; if (finish_table(table, F, ST, L, M, A, R, D, G, 0, &z, &z, 0, &z, &z, 0, &z, &z, 0, CLOCK_LIMIT) < 0) stop("finish", ""); choose_days(table, table, table);
        int k = access_offsets[place]; double t0 = now_seconds(); if (scan(way, access_offsets[place + 1] - k, access_stations + k, access_seconds + k, 1) < 0) stop("scan", ""); double t1 = now_seconds();
        walk_straight(place); uint16_t *m = malloc(48 * (size_t)tile_count), *v = malloc(2 * (size_t)tile_count); evaluate_tiles(tile_count, access_offsets, access_stations, access_seconds, direct_walk, 0, m);
        for (int i = 0; i < tile_count; i++) { double s = 0; for (int h = 6; h < 20; h++) { int x = m[24 * (size_t)i + h]; s += (x < 1440 ? x : 1440) * (h < 10 || h > 15 ? 2 / 4. : 1 / 6.); } v[i] = (uint16_t)(s / 5 * 10 + .5); }
        fwrite(v, 2, tile_count, o); fflush(o); fprintf(stderr, "%d rides %d search %.3f s\n", place, H, t1 - t0); _exit(0);
    }
    return 0;
}
