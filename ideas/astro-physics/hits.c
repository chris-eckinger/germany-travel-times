// Idea 54. hits INPUT KIND DIRECTION learn OUT TILES...  : u8 per trip of the first table and place: did it change any station's result?
//          hits INPUT KIND DIRECTION run OUT TILES...    : search times, and hourly minutes (u16, 24 each) of the tiles named in the file TILES (int32). KEEP=file (u8 per trip): only these trips are loaded.
// Built by hits.py from engine/engine.c (three marks added) and trials/search/inputs.h (reads KEEP). Kind 0 only: all three days are the same table.
static int changed_profile; static unsigned char *used_trip;
#include "engine_hits.c"
#include "inputs_hits.h"
int main(int c, char **a) {
  load_inputs(a[1], atoi(a[2])); int dir = atoi(a[3]), learn = a[4][0] == 'l'; FILE *o = fopen(a[5], "wb"); int trips = day_copies[TODAY].trip_count; double all = 0;
  int32_t m = 0, e = 0, *home = 0, *off, *st, *sec, *dw; uint16_t *out; if (!learn) { FILE *q = fopen(getenv("TILES"), "rb"); fseek(q, 0, SEEK_END); m = ftell(q) / 4; rewind(q); home = malloc(4 * m); fread(home, 4, m, q); fclose(q);
    off = malloc(4 * (m + 1)); st = malloc(400 * (size_t)m * 4); sec = malloc(400 * (size_t)m * 4); dw = malloc(4 * m); out = malloc(48 * (size_t)m); for (int i = 0; i < m; i++) { off[i] = e; for (int k = access_offsets[home[i]]; k < access_offsets[home[i] + 1] && k < access_offsets[home[i]] + 400; k++) { st[e] = access_stations[k]; sec[e++] = access_seconds[k]; } } off[m] = e; }
  for (int p = 6; p < c; p++) { int t = atoi(a[p]), f = access_offsets[t]; double best = 1e9; used_trip = learn ? calloc(trips, 1) : 0;
    for (int r = 0; r < (learn ? 1 : 3); r++) { double b = now_seconds(); if (scan(dir, access_offsets[t + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", ""); b = now_seconds() - b; if (b < best) best = b; }
    all += best; if (learn) { fwrite(used_trip, 1, trips, o); free(used_trip); } else { walk_straight(t); for (int i = 0; i < m; i++) dw[i] = direct_walk[home[i]]; evaluate_tiles(m, off, st, sec, dw, 0, out); fwrite(out, 2, 24 * (size_t)m, o); } }
  printf("%d trips, %d places, search %.3f s\n", trips, c - 6, all / (c - 6)); return 0; }
