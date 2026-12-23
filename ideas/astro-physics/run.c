// run INPUT KIND DIRECTION STRIDE OUT TILES...   (OUT "-": none). u16 minutes [place][every STRIDE-th tile][24].
// Switches: THETA (1/1024 of the travel time), HOURS=8,12,17 (only "from"), WALK (percent of the walking seconds), CHANGE (seconds more per change),
// SETTLED=1 (trial 3), FULL=1 also times the step to all tiles with the page's own form (walks.c), ROUNDS.
#include "engine_trial.c"
#include "engine/walks.c"
#define set_change_times my_change_times
static int32_t my_change_times(const uint8_t *r, int32_t n, const int32_t *rows);
#include "inputs.h"
#undef set_change_times
static int32_t my_change_times(const uint8_t *r, int32_t n, const int32_t *rows) {
  int32_t *q = malloc(16 * (size_t)n), more = getenv("CHANGE") ? atoi(getenv("CHANGE")) : 0; for (int i = 0; i < 4 * n; i++) q[i] = rows[i] + (i % 4 < 2 + 1 ? more / 2 : 0);
  return set_change_times(r, n, q); }
int main(int c, char **a) {
  load_inputs(a[1], atoi(a[2])); int dir = atoi(a[3]), stride = atoi(a[4]), rounds = getenv("ROUNDS") ? atoi(getenv("ROUNDS")) : 1, full = getenv("FULL") != 0;
  if (getenv("THETA")) theta = atoi(getenv("THETA"));
  skip_settled = getenv("SETTLED") != 0;
  if (getenv("WALK")) for (int k = 0; k < access_offsets[tile_count]; k++) access_seconds[k] = access_seconds[k] * atoi(getenv("WALK")) / 100;
  if (getenv("HOURS")) { int32_t h[24], n = parse_places(getenv("HOURS"), h, 24); hours_chosen = 1; int last = -1; for (int i = 0; i < 25; i++) { for (int k = 0; k < n; k++) if (h[k] == i) last = (i + 1) * 3600; leave_as[i] = last; } }
  FILE *o = strcmp(a[5], "-") ? fopen(a[5], "wb") : 0; int n = 0, e = 0;
  int32_t *off = malloc(4 * (tile_count / stride + 2)), *st = malloc(4 * (size_t)access_offsets[tile_count]), *se = malloc(4 * (size_t)access_offsets[tile_count]), *dw = malloc(4 * (size_t)tile_count);
  for (int t = 0; t < tile_count; t += stride) { off[n++] = e; for (int k = access_offsets[t]; k < access_offsets[t + 1]; k++) { st[e] = access_stations[k]; se[e++] = access_seconds[k]; } } off[n] = e;
  uint16_t *m = malloc(48 * (size_t)n), *all = 0;
  if (full) { all = malloc(48 * (size_t)tile_count); if (begin_walks(tile_count, access_offsets[tile_count])) stop("walks", ""); for (int t = 0; t < tile_count; t += 16384) if (add_walks(tile_count - t < 16384 ? tile_count - t : 16384, access_offsets + t, access_stations, access_seconds)) stop("add", ""); }
  double search = 0, tiles = 0; long long pairs = 0;
  for (int p = 6; p < c; p++) { int t = atoi(a[p]), f = access_offsets[t]; double best = 1e9, bt = 1e9; walk_straight(t);
    if (getenv("WALK")) for (int i = 0; i < tile_count; i++) if (direct_walk[i] < NEVER) direct_walk[i] = direct_walk[i] * (long long)atoi(getenv("WALK")) / 100;
    for (int r = 0; r < rounds; r++) { double b = now_seconds(); if (scan(dir, access_offsets[t + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", ""); b = now_seconds() - b; if (b < best) best = b;
      if (full) { b = now_seconds(); if (evaluate_walks(tile_count, 0, 0, direct_walk, all)) stop("evaluate", ""); b = now_seconds() - b; if (b < bt) bt = b; } }
    search += best; if (full) tiles += bt; pairs += profile_pairs();
    if (o) { for (int i = 0; i < n; i++) dw[i] = direct_walk[i * stride]; if (full) for (int i = 0; i < n; i++) memcpy(m + 24 * i, all + 24 * (size_t)i * stride, 48); else evaluate_tiles(n, off, st, se, dw, 0, m); fwrite(m, 48, n, o); } }
  int k = c - 6; if (o) fclose(o); printf("%d places: search %.3f s, tiles %.3f s, pairs %.2f M, boardings %.2f M, inserts %.2f M each\n", k, search / k, tiles / k, pairs / 1e6 / k, count_board / 1e6 / k / rounds, count_insert / 1e6 / k / rounds); return 0; }
