// Random groups of places: what each rule for "good for all" costs, which tiles somebody could swap for one that is better for everybody, and taking turns.
//   cc -O3 -march=native -fopenmp groups.c -lm -o groups && ./groups <times.f32> <residents.u32> <places> <tiles> <groups per size> <seed> <first place> <last place>
// times.f32: places x tiles, 32 bit, average minutes (6 to 20 h, Mon-Thu, from the places), written by prepare.py. stations.i32 in the same folder: the tile of each place.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <omp.h>
#define MOST 6
static int P, N, GROUPS; static float *T; static unsigned *R; static int *home;
static double giniMean(const double *t, int n, double *mean) { double s = 0, d = 0; for (int i = 0; i < n; i++) { s += t[i]; for (int j = 0; j < i; j++) d += fabs(t[i] - t[j]); } *mean = s / n; return s / n + d / ((double)n * n); }
enum { AVERAGE, FAIR, SQUARED, LONGEST, KOLM, RULES };
static const char *NAMES[RULES] = { "average", "short and fair", "squared", "longest", "Kolm-Pollak" };
static double score(int rule, const double *t, int n) {
  double m, g = giniMean(t, n, &m), s = 0, top = 0;
  if (rule == AVERAGE) return m; if (rule == FAIR) return g;
  for (int i = 0; i < n; i++) if (t[i] > top) top = t[i];
  if (rule == LONGEST) return top + m * 1e-4;
  if (rule == SQUARED) { for (int i = 0; i < n; i++) s += t[i] * t[i]; return sqrt(s / n); }
  for (int i = 0; i < n; i++) s += exp((t[i] - top) / 60); return top + 60 * log(s / n);     // one hour as the scale
}
static int bestOf(int rule, const int *who, int n, const double *before) {      // before: minutes already travelled at earlier meetings, or NULL
  int best = -1; double low = 1e30;
  #pragma omp parallel
  { int b = -1; double l = 1e30, t[MOST];
    #pragma omp for nowait schedule(static)
    for (int k = 0; k < N; k++) { for (int i = 0; i < n; i++) t[i] = T[(size_t)who[i] * N + k] + (before ? before[i] : 0); double s = score(rule, t, n); if (s < l) { l = s; b = k; } }
    #pragma omp critical
    if (l < low || (l == low && b < best)) { low = l; best = b; } }
  return best;
}
static int cmp(const void *a, const void *b) { double x = *(double *)a, y = *(double *)b; return (x > y) - (x < y); }
static double median(double *v, int n) { qsort(v, n, sizeof *v, cmp); return n % 2 ? v[n / 2] : (v[n / 2 - 1] + v[n / 2]) / 2; }
static float *sums; static int bySum(const void *a, const void *b) { float x = sums[*(int *)a], y = sums[*(int *)b]; return (x > y) - (x < y); }
int main(int c, char **v) {
  P = atoi(v[3]); N = atoi(v[4]); GROUPS = atoi(v[5]); srand(atoi(v[6])); int from = atoi(v[7]), to = atoi(v[8]);
  T = malloc((size_t)P * N * 4); R = malloc(N * 4L); home = malloc(P * 4); sums = malloc(N * 4L); int *order = malloc(N * 4L); float *gain = malloc(N * 4L);
  FILE *f = fopen(v[1], "rb"); if (fread(T, 4, (size_t)P * N, f) != (size_t)P * N) return 1; fclose(f);
  f = fopen(v[2], "rb"); if (fread(R, 4, N, f) != (size_t)N) return 1; fclose(f);
  char path[500]; snprintf(path, 500, "%s", v[1]); char *cut = strrchr(path, 47); strcpy(cut ? cut + 1 : path, "stations.i32"); f = fopen(path, "rb"); if (fread(home, 4, P, f) != (size_t)P) return 1; fclose(f);
  double residents = 0; for (int k = 0; k < N; k++) residents += R[k];
  for (int n = 2; n <= MOST; n++) { if (n == 5 || n > to - from + 1) continue;
    double *avg[RULES], *lon[RULES], *turnAvg[3], *turnLon[3], *turnFair[3], *open[3], *prop = malloc(GROUPS * P * 8L); int props = 0, propsBetter = 0;
    for (int r = 0; r < RULES; r++) avg[r] = malloc(GROUPS * 8), lon[r] = malloc(GROUPS * 8);
    for (int r = 0; r < 3; r++) turnAvg[r] = malloc(GROUPS * 8), turnLon[r] = malloc(GROUPS * 8), turnFair[r] = malloc(GROUPS * 8), open[r] = malloc(GROUPS * 8);
    for (int g = 0; g < GROUPS; g++) {
      int who[MOST]; for (int i = 0; i < n;) { int p = from + rand() % (to - from + 1), seen = 0; for (int j = 0; j < i; j++) seen |= who[j] == p; if (!seen) who[i++] = p; }
      double t[MOST], m; int at[RULES];
      for (int r = 0; r < RULES; r++) { at[r] = bestOf(r, who, n, NULL); double top = 0; for (int i = 0; i < n; i++) { t[i] = T[(size_t)who[i] * N + at[r]]; top = fmax(top, t[i]); } giniMean(t, n, &m); avg[r][g] = m; lon[r][g] = top; }
      // Tiles nobody can swap for one that is shorter for everybody: go through by sum, keep what no kept one beats.
      for (int k = 0; k < N; k++) { float s = 0; for (int i = 0; i < n; i++) s += T[(size_t)who[i] * N + k]; sums[k] = s; order[k] = k; }
      qsort(order, N, 4, bySum); int kept = 0; float *K = malloc((size_t)N * n * 4);
      for (int q = 0; q < N; q++) { int k = order[q], beaten = 0; float x[MOST]; for (int i = 0; i < n; i++) x[i] = T[(size_t)who[i] * N + k];
        for (int s = 0; s < kept && !beaten; s++) { int all = 1; for (int i = 0; i < n; i++) all &= K[s * n + i] <= x[i]; beaten = all; }
        if (!beaten) { memcpy(K + kept * n, x, n * 4); kept++; } }
      // gain: by how many minutes at least everybody would be quicker at the best other tile for that
      #pragma omp parallel for schedule(static)
      for (int k = 0; k < N; k++) { float top = 0; for (int s = 0; s < kept; s++) { float low = 1e9f; for (int i = 0; i < n; i++) { float d = T[(size_t)who[i] * N + k] - K[s * n + i]; low = d < low ? d : low; } top = low > top ? low : top; } gain[k] = top; }
      double count[3] = { 0, 0, 0 }; for (int k = 0; k < N; k++) for (int r = 0; r < 3; r++) if (gain[k] <= (r == 0 ? 0 : r == 1 ? 10 : 30)) count[r] += R[k];
      for (int r = 0; r < 3; r++) open[r][g] = 100 * count[r] / residents;
      for (int p = 0; p < P; p++) { int seen = 0; for (int i = 0; i < n; i++) seen |= who[i] == p; if (seen || p < from || p > to) continue; prop[props++] = gain[home[p]]; propsBetter += gain[home[p]] >= 10; }
      free(K);
      for (int way = 0; way < 3; way++) {                                       // six meetings: always the best average; always "short and fair"; looking back
        double sum[MOST] = { 0 }; for (int meeting = 0; meeting < 6; meeting++) { int k = way == 0 ? at[AVERAGE] : way == 1 ? at[FAIR] : bestOf(FAIR, who, n, sum); for (int i = 0; i < n; i++) sum[i] += T[(size_t)who[i] * N + k]; }
        double top = 0, gm; for (int i = 0; i < n; i++) top = fmax(top, sum[i] / 6); gm = giniMean(sum, n, &m); turnAvg[way][g] = m / 6; turnLon[way][g] = top; turnFair[way][g] = 100 * (2 - gm / m); }
    }
    printf("\n%d places, %d groups. Rule: median average, median longest trip | mean average, mean longest\n", n, GROUPS);
    for (int r = 0; r < RULES; r++) { double a = 0, l = 0; for (int g = 0; g < GROUPS; g++) a += avg[r][g] / GROUPS, l += lon[r][g] / GROUPS; printf("  %-15s %5.0f %5.0f | %5.0f %5.0f\n", NAMES[r], median(avg[r], GROUPS), median(lon[r], GROUPS), a, l); }
    printf("  residents (%%) where no tile is quicker for everybody by more than 0 / 10 / 30 min (medians): %.2f %.2f %.1f\n", median(open[0], GROUPS), median(open[1], GROUPS), median(open[2], GROUPS));
    printf("  somebody else's station as a proposal: %d%% could be swapped for a tile at least 10 min quicker for everybody; median gain %.0f min (%d proposals)\n", 100 * propsBetter / (props ? props : 1), props ? median(prop, props) : 0, props);
    const char *WAYS[3] = { "always best average", "always short and fair", "looking back" };
    for (int w = 0; w < 3; w++) { double a = 0, l = 0; for (int g = 0; g < GROUPS; g++) a += turnAvg[w][g] / GROUPS, l += turnLon[w][g] / GROUPS; printf("  six meetings, %-22s per meeting: mean average %4.0f, mean of who travels most %4.0f, median fairness %3.0f%%\n", WAYS[w], a, l, median(turnFair[w], GROUPS)); }
    fflush(stdout);
  }
}
