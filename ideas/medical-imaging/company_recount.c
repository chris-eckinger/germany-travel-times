// Recount for the trial "company" (idea 5h), straight from the timetable and with the page's change times: which hops can each person use on a way that costs at most a minute against their best one, and which of
// these hops can a second person use too? company_recount W HOUR SPOT_TILE < tile numbers of the people: per person the seconds from their first shared hop to the arrival at the spot.
// One scan backwards for everybody (which hops still lead to the spot in time), then one forwards per person. No stations are picked out, as web/share.js does.
#include <stdint.h>
#include "inputs_light.h"
typedef struct { int32_t leave, arrive, from, to, trip, at; uint8_t mode, flags; } Hop;
static int by_leave(const void *a, const void *b) { const Hop *x = a, *y = b; return x->leave != y->leave ? (x->leave > y->leave) - (x->leave < y->leave) : (x->at > y->at) - (x->at < y->at); }
static const int32_t *fo, *ft, *rows; static const uint16_t *fs; static const uint8_t *row_of;
static int32_t change(int32_t x, int a, int32_t y, int b, int32_t walk) { const int32_t *p = rows + 4 * row_of[x], *q = rows + 4 * row_of[y], extra = (a == 2 ? p[3] : 0) + (b == 2 ? q[3] : 0); return p[a] + q[b] + (walk > extra ? walk : extra); }
int main(int c, char **v) {
    if (c < 4) stop("W HOUR SPOT", ""); Container day = read_container(v[1], "in/weekday.bin"), tiles = read_container(v[1], "in/tiles.bin"), paths = read_container(v[1], "in/footpaths.bin"), st = read_container(v[1], "in/stations.bin"); int32_t trips, hops, n, stations;
    const int32_t *first = stream(&day, "trip_first_station", &trips), *start = stream(&day, "trip_start_time", &n), *to = stream(&day, "hop_arrival_station", &hops), *ao = stream(&tiles, "access_offsets", &n), *as = stream(&tiles, "access_stations", &n); const uint16_t *aw = stream(&tiles, "access_seconds", &n);
    const uint16_t *len = stream(&day, "trip_hops", &n), *ride = stream(&day, "hop_ride", &n), *dwell = stream(&day, "hop_dwell", &n); const uint8_t *mode = stream(&day, "trip_mode", &n), *flags = stream(&day, "hop_flags", &n);
    fo = stream(&paths, "footpath_offsets", &n); stations = n - 1; ft = stream(&paths, "footpath_targets", &n); fs = stream(&paths, "footpath_seconds", &n); row_of = stream(&st, "change_row", &n); rows = stream(&st, "change_rows", &n);
    int32_t deadline = atoi(v[2]) * 3600, spot = atoi(v[3]), count = 0, m = 0, *who = malloc(4 * 1000); while (count < 1000 && scanf("%d", who + count) == 1) count++;
    Hop *r = malloc(sizeof *r * 60000000u); uint8_t *good_trip = calloc(2 * (size_t)trips, 1);
    int32_t odd; const int32_t *odd_hop = stream(&day, "mismatch_hop", &odd), *odd_from = stream(&day, "mismatch_station", &n);      // hops that leave from another station than the one before arrived at; the stop time stands before its hop
    for (int back = 0; back < 2; back++) for (int32_t t = 0, h = 0, k = 0; t < trips; t++) { int32_t at = start[t] - 86400 * back, from = first[t]; for (int i = 0; i < len[t]; i++, h++) { at += dwell[h]; while (k < odd && odd_hop[k] < h) k++; if (k < odd && odd_hop[k] == h) from = odd_from[k]; if (at >= -21600 && at + ride[h] <= deadline) { if (m == 60000000) stop("too many", ""); r[m++] = (Hop){ at, at + ride[h], from, to[h], t + back * trips, i, mode[t], flags[h] }; } from = to[h]; at += ride[h]; } }
    qsort(r, m, sizeof *r, by_leave); fprintf(stderr, "%d hops\n", m);
    // the latest arrival at a station by a vehicle of each kind that still leads to the spot in time
    int32_t *latest = malloc(12 * (size_t)stations), *ready = malloc(12 * (size_t)stations); uint8_t *good = calloc(m, 1), *used = calloc(m, 1), *seats = malloc(2 * (size_t)trips); int32_t *people = calloc(m, 4); for (int32_t i = 0; i < 3 * stations; i++) latest[i] = -1000000;
    for (int32_t e = ao[spot]; e < ao[spot + 1]; e++) for (int k = 0; k < 3; k++) latest[3 * as[e] + k] = deadline - aw[e];
    int32_t *begin = malloc(4 * count); for (int i = 0; i < count; i++) begin[i] = -1000000; int32_t *near = malloc(4 * stations);
    for (int32_t i = m - 1; i >= 0; i--) { const Hop *x = r + i; if (!good_trip[x->trip]) { if (!(x->flags & 2) || x->arrive > latest[3 * x->to + x->mode]) continue; good_trip[x->trip] = 1; } good[i] = 1; if (!(x->flags & 1)) continue;
        for (int k = 0; k < 3; k++) { int32_t l = x->leave - change(x->from, k, x->from, x->mode, 0), *own = latest + 3 * x->from + k; if (l > *own) *own = l; }
        for (int32_t f = fo[x->from]; f < fo[x->from + 1]; f++) for (int k = 0; k < 3; k++) { int32_t l = x->leave - change(ft[f], k, x->from, x->mode, fs[f]), *own = latest + 3 * ft[f] + k; if (l > *own) *own = l; } }
    int32_t *board = malloc(4 * stations); for (int32_t s = 0; s < stations; s++) board[s] = -1000000; for (int32_t i = 0; i < m; i++) if (good[i] && (r[i].flags & 1) && r[i].leave > board[r[i].from]) board[r[i].from] = r[i].leave;
    for (int i = 0; i < count; i++) for (int32_t e = ao[who[i]]; e < ao[who[i] + 1]; e++) if (board[as[e]] - aw[e] > begin[i]) begin[i] = board[as[e]] - aw[e];
    uint8_t **all = malloc(sizeof *all * count);
    #define FORWARD(HOP_DONE) for (int32_t q = 0; q < m; q++) { const Hop *x = r + q; if (!seats[x->trip]) { if (!(x->flags & 1) || x->leave < ready[3 * x->from + x->mode]) continue; seats[x->trip] = 1; } HOP_DONE \
        if (!(x->flags & 2)) continue; for (int k = 0; k < 3; k++) { int32_t l = x->arrive + change(x->to, x->mode, x->to, k, 0), *own = ready + 3 * x->to + k; if (l < *own) *own = l; } \
        for (int32_t f = fo[x->to]; f < fo[x->to + 1]; f++) for (int k = 0; k < 3; k++) { int32_t l = x->arrive + change(x->to, x->mode, ft[f], k, fs[f]), *own = ready + 3 * ft[f] + k; if (l < *own) *own = l; } }
    for (int i = 0; i < count; i++) { all[i] = calloc(m / 8 + 1, 1); memset(seats, 0, 2 * (size_t)trips); for (int32_t s = 0; s < 3 * stations; s++) ready[s] = 1000000; if (begin[i] < -900000) continue;
        for (int32_t e = ao[who[i]]; e < ao[who[i] + 1]; e++) for (int k = 0; k < 3; k++) ready[3 * as[e] + k] = begin[i] - 60 + aw[e];
        FORWARD(if (good[q]) { all[i][q >> 3] |= 1 << (q & 7); people[q]++; }) }
    for (int32_t s = 0; s < stations; s++) near[s] = 1000000; for (int32_t e = ao[spot]; e < ao[spot + 1]; e++) near[as[e]] = aw[e];
    for (int i = 0; i < count; i++) { int32_t h = -1; for (int32_t q = 0; q < m; q++) if (people[q] > 1 && all[i][q >> 3] >> (q & 7) & 1) { h = q; break; }
        if (h < 0) { printf("%d %d 0 0\n", who[i], begin[i]); continue; }
        // the earliest arrival at the spot of whoever sits in this hop
        memset(seats, 0, 2 * (size_t)trips); for (int32_t s = 0; s < 3 * stations; s++) ready[s] = 1000000; int32_t arrival = 1000000; const int32_t leave = r[h].leave;
        for (int32_t q = h; q < m; q++) { const Hop *x = r + q; if (q == h) seats[x->trip] = 1; if (!seats[x->trip]) { if (!(x->flags & 1) || x->leave < ready[3 * x->from + x->mode]) continue; seats[x->trip] = 1; }
            if (!(x->flags & 2)) continue; if (near[x->to] < 1000000 && x->arrive + near[x->to] < arrival) arrival = x->arrive + near[x->to];
            for (int k = 0; k < 3; k++) { int32_t l = x->arrive + change(x->to, x->mode, x->to, k, 0), *own = ready + 3 * x->to + k; if (l < *own) *own = l; }
            for (int32_t f = fo[x->to]; f < fo[x->to + 1]; f++) for (int k = 0; k < 3; k++) { int32_t l = x->arrive + change(x->to, x->mode, ft[f], k, fs[f]), *own = ready + 3 * ft[f] + k; if (l < *own) *own = l; } }
        printf("%d %d %d %d\n", who[i], begin[i], arrival - leave, people[h]); }
    return 0;
}
