// thin INPUT GAP OUT TILES_FILE: Monday-Thursday with frequent lines thinned. Of trips with the same stops in the same order and the same kind of vehicle, one is left out when the next one starts at most GAP seconds after the last one kept (0: nothing left out).
// Searches from every tile of the list, both ways, and writes the 24 hourly minutes of every 81st tile: u16 [way: to, from][place][tile][24]. Prints the time of the search alone.
#include "engine/engine.c"
#include "trials/search/inputs.h"
typedef struct { uint64_t key; int32_t start, trip; } Row;
static int by_key(const void *x, const void *y) { const Row *a = x, *b = y; return a->key < b->key ? -1 : a->key > b->key ? 1 : a->start < b->start ? -1 : a->start > b->start; }
static uint64_t mix(uint64_t h, uint64_t v) { h = (h ^ v) * 0x9E3779B97F4A7C15ull; return h ^ h >> 29; }
int main(int c, char **a) {
    int gap = atoi(a[2]); char name[1024]; snprintf(name, sizeof name, "%s/weekday.bin", a[1]); load_inputs(a[1], 0);
    if (gap) { Container day = read_container(a[1], "weekday.bin"); int32_t trips, hops, n, m, r, d; const int32_t *first = stream(&day, "trip_first_station", &trips); int32_t *start = (int32_t *)stream(&day, "trip_start_time", &n);
        const uint16_t *len = stream(&day, "trip_hops", &n); const uint8_t *mode = stream(&day, "trip_mode", &n); const int32_t *arr = stream(&day, "hop_arrival_station", &hops); const uint16_t *ride = stream(&day, "hop_ride", &n), *dwell = stream(&day, "hop_dwell", &n); const uint8_t *flags = stream(&day, "hop_flags", &n);
        const int32_t *mh = stream(&day, "mismatch_hop", &m), *ms = stream(&day, "mismatch_station", &n), *rh = stream(&day, "long_ride_hop", &r), *rs = stream(&day, "long_ride_seconds", &n), *dh = stream(&day, "long_dwell_hop", &d), *ds = stream(&day, "long_dwell_seconds", &n);
        Row *row = malloc(sizeof(Row) * (size_t)trips); int32_t h = 0; for (int t = 0; t < trips; t++) { uint64_t k = mix(mix(7, first[t]), mode[t] * 65536u + len[t]); for (int e = h + len[t]; h < e; h++) k = mix(k, (uint32_t)arr[h] * 256ull + flags[h]); row[t] = (Row){ k, start[t], t }; }
        qsort(row, trips, sizeof(Row), by_key); int left = 0; int64_t out = 0; int32_t kept = 0; for (int i = 1; i < trips; i++) { if (row[i].key != row[i - 1].key) { kept = i; continue; }
            if (i + 1 < trips && row[i + 1].key == row[i].key && row[i + 1].start - row[kept].start <= gap) { start[row[i].trip] = CLOCK_LIMIT; left++; out += len[row[i].trip]; } else kept = i; }
        discard_profiles(); int32_t table = begin_table(trips, hops); if (table < 0) stop("begin_table", ""); int32_t got = finish_table(table, first, start, len, mode, arr, ride, dwell, flags, m, mh, ms, r, rh, rs, d, dh, ds, 0, CLOCK_LIMIT); if (got < 0) stop("finish_table", "");
        if (choose_days(table, table, table) != 0) stop("choose_days", ""); printf("gap %d s: %d of %d trips left out, %.1f of %.1f m rides, %.0f%% kept\n", gap, left, trips, (hops - got) / 1e6, hops / 1e6, 100. * got / hops); }
    int n = 0, e = 0; int32_t cells = tile_count / 81 + 1, *off = malloc(4 * (size_t)(cells + 1)), *st = malloc(4 * (size_t)access_offsets[tile_count]), *se = malloc(4 * (size_t)access_offsets[tile_count]), *dw = malloc(4 * (size_t)cells); uint16_t *min = malloc(48 * (size_t)cells);
    for (int t = 0; t < tile_count; t += 81) { off[n++] = e; for (int k = access_offsets[t]; k < access_offsets[t + 1]; k++) { st[e] = access_stations[k]; se[e++] = access_seconds[k]; } } off[n] = e;
    FILE *in = fopen(a[4], "r"), *o = fopen(a[3], "wb"); int tile[256], count = 0; while (fscanf(in, "%d", tile + count) == 1) count++;
    for (int way = 0; way < 2; way++) { double best = 0; for (int p = 0; p < count; p++) { int t = tile[p], f = access_offsets[t]; double least = 1e9; for (int again = 0; again < 3; again++) { double b = now_seconds(); if (scan(way, access_offsets[t + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", ""); b = now_seconds() - b; if (b < least) least = b; } best += least;
            walk_straight(t); for (int i = 0; i < n; i++) dw[i] = direct_walk[81 * i]; evaluate_tiles(n, off, st, se, dw, 0, min); fwrite(min, 48, n, o); } printf("gap %d s, %s: search %.2f s on average\n", gap, way ? "from" : "to", best / count); }
    fclose(o); return 0;
}
