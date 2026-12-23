// Large groups: which tiles could a big part of the group swap for a better one? cc -O3 -march=native -fopenmp large.c -lm -o large
//   ./large <times.f32> <residents.u32> <places> <tiles> <tiles compared> <seed> <group size> <groups> [list of place numbers]
// The tiles compared are drawn by residents. For each, over all other tiles drawn: the largest share of the group that would be at least 10 minutes quicker there.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
static int cmp(const void *a, const void *b) { double x = *(double *)a, y = *(double *)b; return (x > y) - (x < y); }
int main(int c, char **v) {
  int P = atoi(v[3]), N = atoi(v[4]), K = atoi(v[5]), n = atoi(v[7]), groups = atoi(v[8]); srand48(atoi(v[6]));
  float *T = malloc((size_t)P * N * 4); unsigned *R = malloc(N * 4L); FILE *f = fopen(v[1], "rb"); if (fread(T, 4, (size_t)P * N, f) != (size_t)P * N) return 1; fclose(f);
  f = fopen(v[2], "rb"); if (fread(R, 4, N, f) != (size_t)N) return 1; fclose(f);
  double *upTo = malloc((N + 1) * 8L); upTo[0] = 0; for (int k = 0; k < N; k++) upTo[k + 1] = upTo[k] + R[k];
  int *tile = malloc(K * 4L); for (int i = 0; i < K; i++) { double x = drand48() * upTo[N]; int lo = 0, hi = N; while (hi - lo > 1) { int m = (lo + hi) / 2; if (upTo[m] <= x) lo = m; else hi = m; } tile[i] = lo; }
  short *S = malloc((size_t)K * n * 2); double limits[5] = { .5, .64, .75, .9, 1 }, *all[8]; for (int i = 0; i < 8; i++) all[i] = malloc(groups * 8L);
  for (int g = 0; g < groups; g++) {
    int who[64]; if (c > 9) for (int i = 0; i < n; i++) who[i] = atoi(v[9 + i]); else for (int i = 0; i < n;) { int p = lrand48() % P, seen = 0; for (int j = 0; j < i; j++) seen |= who[j] == p; if (!seen) who[i++] = p; }
    double low = 1e30, lowFair = 1e30; int best = 0, fair = 0;
    for (int k = 0; k < K; k++) { double s = 0, d = 0; for (int i = 0; i < n; i++) { float t = T[(size_t)who[i] * N + tile[k]]; S[(size_t)k * n + i] = (short)lrintf(t); s += t; for (int j = 0; j < i; j++) d += fabs(t - T[(size_t)who[j] * N + tile[k]]); }
      if (s < low) { low = s; best = k; } d = s / n + d / n / n; if (d < lowFair) { lowFair = d; fair = k; } }
    int *most = malloc(K * 4L);
    #pragma omp parallel for schedule(dynamic, 64)
    for (int k = 0; k < K; k++) { int top = 0; const short *a = S + (size_t)k * n; for (int o = 0; o < K; o++) { const short *b = S + (size_t)o * n; int count = 0; for (int i = 0; i < n; i++) count += a[i] - b[i] >= 10; if (count > top) top = count; } most[k] = top; }
    int least = n; for (int k = 0; k < K; k++) if (most[k] < least) least = most[k];
    for (int l = 0; l < 5; l++) { int count = 0; for (int k = 0; k < K; k++) count += most[k] < limits[l] * n - 1e-9; all[l][g] = 100. * count / K; }
    all[5][g] = 100. * least / n; all[6][g] = 100. * most[best] / n; all[7][g] = 100. * most[fair] / n; free(most);
  }
  printf("%d places, %d groups, medians. Residents (%%) where fewer than 50 / 64 / 75 / 90 / 100%% of the group could agree on a tile at least 10 min quicker for each of them:", n, groups);
  for (int i = 0; i < 8; i++) { qsort(all[i], groups, 8, cmp); if (i == 5) printf("\n   largest such part of the group: at the tile where it is smallest %.0f%%, at the best average %.0f%%, at short and fair %.0f%%\n", all[5][groups / 2], (qsort(all[6], groups, 8, cmp), all[6][groups / 2]), (qsort(all[7], groups, 8, cmp), all[7][groups / 2])); if (i < 5) printf(" %.1f", all[i][groups / 2]); }
}
