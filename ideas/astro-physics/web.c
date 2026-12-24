// Idea 61. web INPUT STATIONS.i32 FROM TO OUT.f32: for the towns FROM..TO-1 as destination the mean minutes from every town, setting out every 10 minutes from 6 to 22 o'clock (waiting included, at most 24 hours). Built like hits.c.
static int changed_profile; static unsigned char *used_trip;
#include "engine_hits.c"
#include "inputs_hits.h"
int main(int c, char **a) {
  load_inputs(a[1], 0); FILE *f = fopen(a[2], "rb"); static int st[5000]; int N = fread(st, 4, 5000, f), zero = 0; fclose(f); f = fopen(a[5], "wb"); float *r = malloc(4 * N);
  for (int j = atoi(a[3]); j < atoi(a[4]) && j < N; j++) { scan(0, 1, &st[j], &zero, 1);
    for (int i = 0; i < N; i++) { double s = 0; for (int m = 360; m < 1320; m += 10) { int x = i == j ? m * 60 : earliest_arrival(st[i], m * 60); double d = x == NEVER ? 1440 : (x - m * 60) / 60.0; s += d > 1440 ? 1440 : d; } r[i] = s / 96; }
    fwrite(r, 4, N, f); }
  return fclose(f); }
