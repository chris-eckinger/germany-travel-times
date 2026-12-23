// labels pin INPUT KIND DIRECTION STRIDE OUT OLD,NEW,NEW...  : one search for OLD, the maps of the NEW places from its labels, and their true maps
// labels ticket INPUT KIND DIRECTION STRIDE OUT PLACES,...   : all connections; what is left without the marked pairs; the true D-Ticket map
// OUT: u16 minutes [map][every STRIDE-th tile][24]. pin: old, then per NEW estimate, true. ticket: per place all, unmarked, true.
// MARKS=FILE (country_marks.py): a country switched off instead of the D-Ticket
#include "engine_labels.c"
static const uint8_t *marks;
#define finish_table(...) (ticket_stream = marks ? marks : stream(&day, "trip_deutschlandticket", &count), (finish_table)(__VA_ARGS__))
#include "inputs.h"
#undef finish_table
static StationState *kept_states; static Pair *kept_pairs; static size_t *kept_at; static int32_t states;
static void keep(void) { size_t n = 0; for (int s = 0; s < states; s++) n += station_states[s].count; free(kept_pairs); kept_pairs = malloc(sizeof(Pair) * (n + 1)); n = 0;
  for (int s = 0; s < states; s++) { kept_at[s] = n; if (station_states[s].count) memcpy(kept_pairs + n, pairs_of(&station_states[s]), sizeof(Pair) * station_states[s].count); kept_states[s] = station_states[s]; n += station_states[s].count; } }
// back to whole seconds: label l gets "shift[l]" seconds more; drop: leave marked pairs out. Beaten pairs are removed.
static void settle(const int32_t *shift, int drop) {
  for (int s = 0; s < states; s++) { StationState *st = &station_states[s]; const Pair *from = kept_pairs + kept_at[s]; Pair *to = pairs_of(&kept_states[s]); int n = kept_states[s].count, k = 0; if (!n) continue;
    for (int i = 0; i < n; i++) { int32_t fine = arrival_of(from[i].arrive), label = fine & 15, units = from[i].arrive & 127; if (drop && (label & 1)) continue;
      int32_t a = (fine >> 4) + shift[label]; if (scan_direction == DIRECTION_FROM_PLACE && a < -DAY_SECONDS) a = -DAY_SECONDS;
      const int32_t packed = a * 128 + units; if (k && to[k - 1].arrive <= packed) continue; to[k].leave = from[i].leave; to[k++].arrive = packed; }
    st->count = k; st->newest = k ? to[k - 1] : NO_PAIR; st->second = k > 1 ? to[k - 2] : NO_PAIR; } }
static int stride, n, *off, *st, *se, *dw; static uint16_t *m; static FILE *o;
static double write_map(int place) { walk_straight(place); for (int i = 0; i < n; i++) dw[i] = direct_walk[i * stride]; double b = now_seconds(); evaluate_tiles(n, off, st, se, dw, 0, m); b = now_seconds() - b; fwrite(m, 48, n, o); return b; }
static double search(int dir, int t) { int f = access_offsets[t]; double b = now_seconds(); if (scan(dir, access_offsets[t + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", ""); return now_seconds() - b; }
static int32_t *home;   // the tile nearest to a station, for its position
static double metres(int a, int b) { double k = M_PI / 180e7, y = (tile_latitude[a] - tile_latitude[b]) * k, x = (tile_longitude[a] - tile_longitude[b]) * k * cos(tile_latitude[a] * k); return 6371008.8 * sqrt(x * x + y * y); }
int main(int c, char **a) { int ticket = !strcmp(a[1], "ticket"); if (getenv("MARKS")) { FILE *f = fopen(getenv("MARKS"), "rb"); uint8_t *b = malloc(4000000); fread(b, 1, 4000000, f); fclose(f); marks = b; } load_inputs(a[2], atoi(a[3])); int dir = atoi(a[4]); stride = atoi(a[5]); o = fopen(a[6], "wb"); int32_t p[512]; int np = parse_places(a[7], p, 512);
  states = station_count + twin_count; kept_states = malloc(sizeof(StationState) * states); kept_at = malloc(8 * (size_t)states); station_label = calloc(station_count, 1);
  int e = 0; off = malloc(4 * (tile_count / stride + 2)); st = malloc(4 * (size_t)access_offsets[tile_count]); se = malloc(4 * (size_t)access_offsets[tile_count]); dw = malloc(4 * (size_t)tile_count);
  for (int t = 0; t < tile_count; t += stride) { off[n++] = e; for (int k = access_offsets[t]; k < access_offsets[t + 1]; k++) { st[e] = access_stations[k]; se[e++] = access_seconds[k]; } } off[n] = e; m = malloc(48 * (size_t)n);
  int32_t zero[16] = { 0 }; double ts = 0, tk = 0, tt = 0, plain = 0;
  if (ticket) { for (int i = 0; i < np; i++) { ticket_flag = 1; ts += search(dir, p[i]); keep(); settle(zero, 0); write_map(p[i]); double b = now_seconds(); settle(zero, 1); tk += now_seconds() - b; write_map(p[i]);
      ticket_flag = 0; ticket_only = 1; plain += search(dir, p[i]); keep(); settle(zero, 0); write_map(p[i]); ticket_only = 0; }
    printf("search with marks %.3f s, taking marked pairs out %.3f s, own D-Ticket search %.3f s\n", ts / np, tk / np, plain / np); return 0; }
  home = malloc(4 * (size_t)station_count); int32_t *near = malloc(4 * (size_t)station_count); for (int s = 0; s < station_count; s++) near[s] = NEVER;
  for (int t = 0; t < tile_count; t++) for (int k = access_offsets[t]; k < access_offsets[t + 1]; k++) if (access_seconds[k] < near[access_stations[k]]) { near[access_stations[k]] = access_seconds[k]; home[access_stations[k]] = t; }
  // a first search without labels tells the place's stations; then 16 groups, each new one started at the station farthest from the others
  plain = search(dir, p[0]); int32_t *old = malloc(4 * (size_t)station_count), *own = malloc(4 * (size_t)station_count), count = 0; memcpy(old, walk_to_place, 4 * (size_t)station_count);
  for (int s = 0; s < station_count; s++) if (old[s] != NEVER && near[s] != NEVER) own[count++] = s;
  int groups = getenv("GROUPS16") ? atoi(getenv("GROUPS16")) : 16, centre[16], g = 0; double *away = malloc(8 * (size_t)count); for (int i = 0; i < count; i++) away[i] = 1e12;
  for (int next = 0; g < groups && g < count; g++) { if (!g) for (int i = 1; i < count; i++) if (old[own[i]] < old[own[next]]) next = i; centre[g] = own[next];
    for (int i = 0; i < count; i++) { double d = metres(home[own[i]], home[centre[g]]); if (d < away[i]) { away[i] = d; station_label[own[i]] = g; } } next = 0; for (int i = 1; i < count; i++) if (away[i] > away[next]) next = i; }
  ts = search(dir, p[0]); keep(); settle(zero, 0); write_map(p[0]);
  StationState *ks = 0; for (int i = 1; i < np; i++) { int t = p[i], f = access_offsets[t]; double sum[16] = { 0 }; int num[16] = { 0 }; int32_t shift[16] = { 0 };
    for (int j = 0; j < count; j++) { int s = own[j]; double w = -1; for (int k = f; k < access_offsets[t + 1]; k++) if (access_stations[k] == s) w = access_seconds[k];
      if (w < 0) w = metres(home[s], t) * 1.33 / (4.8 / 3.6) + 60; sum[station_label[s]] += w - old[s]; num[station_label[s]]++; }
    for (int l = 0; l < 16; l++) if (num[l]) shift[l] = (int32_t)(sum[l] / num[l]);
    double b = now_seconds(); settle(shift, 0); tk += now_seconds() - b; tt += write_map(t); }
  // the true maps last: a search uses the memory of the kept lists anew
  for (int i = 1; i < np; i++) { memset(station_label, 0, station_count); search(dir, p[i]); keep(); settle(zero, 0); write_map(p[i]); }
  printf("%d stations; search %.3f s, with labels %.3f s, shift %.3f s\n", count, plain, ts, tk / (np - 1)); return 0; }
