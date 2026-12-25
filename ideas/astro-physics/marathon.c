// Idea 55. marathon INPUT STATIONS : from the engine, for every pair of stations and every minute of a weekday the earliest arrival; then the best order over all subsets (exact, because leaving later never arrives sooner).
// STATIONS: comma list. Prints for stays of 30, 60, 120 minutes: most stations within 24 hours, within 6 to 22 o'clock, and the shortest time for all. Built like hits.c.
static int changed_profile; static unsigned char *used_trip;
#include "engine_hits.c"
#include "inputs_hits.h"
static int st[20], N; static int *to; static unsigned short *f, *best_f; static signed char *from_;
#define AT(i, j, m) to[((i) * N + (j)) * 1440 + (m)]
static int next(int i, int j, int m) { int d = m / 1440, a = AT(i, j, m % 1440); return a > 100000 ? 60000 : a + 1440 * d; }
static void order(int S, int l, int T, int stay) { int o[20], k = 0; while (l >= 0) { o[k++] = l; int p = from_[S * N + l]; S &= ~(1 << l); l = p; } while (k--) { int i = o[k]; (void)i; printf(" %d", i); } printf("\n"); }
static int greedy(int s, int T, int stay, int end) { int seen = 1 << s, t = T, n = 1, l = s; for (;;) { int b = 60000, w = -1; for (int j = 0; j < N; j++) if (!(seen >> j & 1)) { int a = next(l, j, t + stay); if (a < b) b = a, w = j; } if (w < 0 || b + stay > end) return n; seen |= 1 << w; l = w; t = b; n++; } }
int main(int c, char **a) {
  load_inputs(a[1], 0); N = parse_places(a[2], st, 20); to = malloc(4 * 1440 * N * N); int zero = 0;
  for (int j = 0; j < N; j++) { scan(0, 1, &st[j], &zero, 1); for (int i = 0; i < N; i++) for (int m = 0; m < 1440; m++) { int x = i == j ? NEVER : earliest_arrival(st[i], m * 60); AT(i, j, m) = x == NEVER ? 1000000 : (x + 59) / 60; } }
  int F = 1 << N; f = malloc(2 * F * N); from_ = malloc(F * N); int stays[3] = {30, 60, 120};
  for (int q = 0; q < 3; q++) { int stay = stays[q], top[2] = {0, 0}, tt[2] = {0, 0}, te[2] = {99999, 99999}, all = 99999, allT = 0, g[2] = {0, 0}; int bo[3][20] = {{0}}, bt[3][20] = {{0}}, bn[3] = {0};
    for (int T = 0; T < 1440; T += 10) { memset(f, 0xff, 2 * F * N); memset(from_, -1, F * N); for (int s = 0; s < N; s++) f[(1 << s) * N + s] = T; int endday = T >= 360 ? 1320 : 0;
      for (int s = 0; s < N; s++) { int n = greedy(s, T, stay, T + 1440); if (n > g[0]) g[0] = n; if (endday) { n = greedy(s, T, stay, endday); if (n > g[1]) g[1] = n; } }
      for (int S = 1; S < F; S++) for (int l = 0; l < N; l++) { int t = f[S * N + l]; if (t == 65535) continue; int n = __builtin_popcount(S);
        #define TAKE(k) { int R = S, x = l, z = n; bn[k] = n; while (x >= 0) { z--; bo[k][z] = x; bt[k][z] = f[R * N + x]; int y = from_[R * N + x]; R &= ~(1 << x); x = y; } }
        int e = t + stay; for (int w = 0; w < 2; w++) { int lim = w ? endday : T + 1440; if (e <= lim && (n > top[w] || (n == top[w] && e - T < te[w]))) { top[w] = n; te[w] = e - T; tt[w] = T; TAKE(w) } }
        if (S == F - 1) { if (e - T < all) { all = e - T; allT = T; TAKE(2) } continue; }
        for (int j = 0; j < N; j++) if (!(S >> j & 1)) { int x = next(l, j, e), at = (S | 1 << j) * N + j; if (x < f[at]) { f[at] = x; from_[at] = l; } } } }
    for (int k = 0; k < 3; k++) { printf("stay %d | %s | %d |", stay, k == 0 ? "24 hours" : k == 1 ? "6 to 22" : "all", bn[k]); int len = k == 2 ? all : te[k]; printf(" %d h %02d in all; always the nearest next: %d |", len / 60, len % 60, k < 2 ? g[k] : -1); for (int z = 0; z < bn[k]; z++) printf(" %d@%02d:%02d%s", bo[k][z], bt[k][z] / 60 % 24, bt[k][z] % 60, bt[k][z] >= 1440 ? "+" : ""); printf("\n"); } }
  return 0; }
