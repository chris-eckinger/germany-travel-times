// count INPUT KIND TILES... : what a search "from" does that can no longer change anything, and stations where nobody needs to change.
#include "engine_trial.c"
#include "inputs.h"
static int cmp(const void *a, const void *b) { return *(const int *)a - *(const int *)b; }
int main(int c, char **a) {
  load_inputs(a[1], atoi(a[2])); int S = station_count;
  // done[s]: the second at which the station is reached by whoever leaves the place at 24:00 (nothing later can improve any answer there)
  int *done = malloc(4 * S);
  for (int p = 3; p < c; p++) { int t = atoi(a[p]), f = access_offsets[t]; scan(1, access_offsets[t + 1] - f, access_stations + f, access_seconds + f, 1);
    for (int s = 0; s < S; s++) { const StationState *x = &station_states[s]; done[s] = NEVER; const Pair *q = pairs_of(x); for (int i = 0; i < (int)x->count; i++) if (arrival_of(q[i].arrive) == -DAY_SECONDS) { done[s] = -q[i].leave; } }
    long long all = 0, second = 0, dead = 0, dead6 = 0, deadtrip = 0; long long hour_all[72] = {0}, hour_dead[72] = {0};
    for (int d = 0; d < 3; d++) { const DayCopy *y = &day_copies[d]; uint8_t *alive = calloc(y->trip_count, 1); 
      for (int i = y->first; i < y->end; i++) { /* latest first: a ride is needed when this or a later stop of its trip is still open when it gets there */
        const uint32_t *h = y->hops + 3 * (size_t)i; int dep = (h[2] & EIGHTEEN_BITS) + y->shift, ride = (h[0] >> 20) | ((h[2] >> 31) << 12); if (ride == LONG_RIDE_MARK) ride = long_ride_of(y->table, i);
        int to = h[1] & TWENTY_BITS, trip = (h[1] >> 22) | (((h[2] >> 18) & 0x1FFF) << 10), arr = dep + ride; all++; if (dep > DAY_SECONDS) second++;
        int open = arr <= (done[to] == NEVER ? NEVER : done[to] + 1860); dead += !open; if (open) alive[trip] = 1; deadtrip += !alive[trip]; if (dep >= 0) { hour_all[dep / 3600]++; hour_dead[dep / 3600] += !alive[trip]; } } free(alive); }
    int *z = malloc(4 * S), n = 0; for (int s = 0; s < S; s++) if (done[s] != NEVER) z[n++] = done[s]; qsort(z, n, 4, cmp);
    printf("%d: rides %.2f M, after midnight %.1f%%, ending where nothing can change %.1f%%, without use for the rest of the trip %.1f%%; stations never reached %d, half done %.1f h, 99%% %.1f h, last %.1f h\n", t, all / 1e6, 100. * second / all, 100. * dead / all, 100. * deadtrip / all, S - n, z[n / 2] / 3600., z[n * 99 / 100] / 3600., z[n - 1] / 3600.);
    printf("   by hour of tomorrow, useless share:"); for (int h = 24; h < 48; h += 2) printf(" %d:%.0f%%", h, 100. * (hour_dead[h] + hour_dead[h + 1]) / (hour_all[h] + hour_all[h + 1] + 1)); puts(""); free(z); }
  // stations with at most two neighbouring stops over all rides and no footpath: everybody who changes there could change one stop on or never needs to
  { int (*nb)[3] = calloc(S, 12); int *k = calloc(S, 4); int *ends = calloc(S, 4); const Table *T = &tables[0]; long long hops = 0, inner = 0; int *in = calloc(S, 4), *out = calloc(S, 4);
    for (int i = 0; i < T->hop_count; i++) { const uint32_t *h = T->hops + 3 * (size_t)i; int x[2] = { h[0] & TWENTY_BITS, h[1] & TWENTY_BITS }; out[x[0]]++; in[x[1]]++; for (int e = 0; e < 2; e++) { int s = x[e], o = x[1 - e], j = 0; for (; j < k[s] && nb[s][j] != o; j++); if (j == k[s] && k[s] < 3) nb[s][k[s]++] = o; } }
    int plain = 0, plainfoot = 0, used = 0; for (int s = 0; s < S; s++) { if (!k[s]) continue; used++; if (k[s] <= 2) { plainfoot++; if (footpath_offsets[s + 1] == footpath_offsets[s]) plain++; } }
    for (int i = 0; i < T->hop_count; i++) { int s = T->hops[3 * (size_t)i + 1] & TWENTY_BITS; hops++; inner += k[s] == 2 && footpath_offsets[s + 1] == footpath_offsets[s]; }
    printf("stations used %d, with one or two neighbouring stops %d, of these without a footpath %d; rides that end at such a through stop %.1f%%\n", used, plainfoot, plain, 100. * inner / hops); }
  return 0; }
