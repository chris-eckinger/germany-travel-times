#include <stdint.h>
#include <limits.h>
// Scout view against the full search, for the tiles a visitor sees.
//   scout_large <dump> <folder of dump>/<kind> <tiles.i4> <places.i4> <out> <part> <parts>
// tiles.i4: number of tiles, the tiles. places.i4: number of places, their tiles. BONES: kilometres a bus must get away from its first stop (60).
// Scout: every train, the long-distance buses, and what the region files of the place hold: the stretches of all other trips inside its own regions.
// NEAR=km adds the regions that have a stop within so many km of the place. ALL=1: every ride (then both must be equal).
// Out, per place: [to, from][scout, full][tile] x 3 values in tenths of a minute: "Overall" (6 to 9 and 16 to 19 o'clock double... see WEIGHTS), 8 o'clock, 21 o'clock.
#include "engine_wide.c"
#include "common.h"
#include <math.h>
#include <unistd.h>
#include <sys/wait.h>
static void need(int64_t r, const char *what) { if (r < 0) { fprintf(stderr, "%s failed: %lld\n", what, (long long)r); exit(1); } }
int main(int c, char **a) {
    size_t n, T; const char *B = a[1]; static int only; only = getenv("FULLONLY") != 0; const double far = getenv("BONES") ? atof(getenv("BONES")) : 60, close_by = getenv("NEAR") ? atof(getenv("NEAR")) : 0; const int all = getenv("ALL") != 0;
    int32_t *fo = rd(B, "fp_offsets.i4", &n, 4), S = n - 1, *ft = rd(B, "fp_targets.i4", 0, 4), *fs = rd(B, "fp_seconds.i4", 0, 4); size_t rows; uint8_t *cr = rd(B, "change_row.u1", 0, 1); int32_t *rw = rd(B, "change_rows.i4", &rows, 16), *region = rd(B, "part_b.i4", 0, 4);
    double *la = rd(B, "lat.f8", 0, 8), *lo = rd(B, "lon.f8", 0, 8); for (int s = 0; s < S; s++) la[s] /= 1e7, lo[s] /= 1e7;
    uint32_t *to = rd(B, "tile_accessOffsets.Uint32Array", &T, 4); int32_t *ts = rd(B, "tile_accessStations.Int32Array", 0, 4), *tla = rd(B, "tile_latitudeE7.Int32Array", 0, 4), *tlo = rd(B, "tile_longitudeE7.Int32Array", 0, 4); uint16_t *tw = rd(B, "tile_accessSeconds.Uint16Array", 0, 2);
    Day x = load_day(a[2]); size_t H = x.hops, N = x.trips; int32_t *dep = rd(a[2], "hop_dep.i4", 0, 4);
    int32_t *tl = rd("", a[3] + 1, 0, 4), M = *tl++, *pl = rd("", a[4] + 1, 0, 4), P = *pl++, part = atoi(a[6]), parts = atoi(a[7]);
    need(-(set_stations(S, fo, ft, fs) || set_change_times(cr, rows, rw)), "stations");
    int full = begin_table(N, H); need(full, "begin"); need(finish_table(full, x.first, x.start, x.th, x.mode, x.arr, x.ride, x.dwell, x.flags, x.nmis, x.mh, x.ms, x.nlr, x.lrh, x.lrs, x.nld, x.ldh, x.lds, 0, CLOCK_LIMIT), "finish");
    uint8_t *marks = getenv("MARKS") ? rd("", getenv("MARKS") + 1, 0, 1) : 0; uint8_t *bone = calloc(N, 1); size_t bones = 0;
    for (size_t t = 0, h = 0; t < N; h += x.th[t++]) { bone[t] = all || x.mode[t] == 2; int f = x.first[t]; double g = 111.2 * cos(la[f] * M_PI / 180); for (int k = 0; k < x.th[t] && !bone[t]; k++) { int q = x.arr[h + k]; bone[t] = hypot((la[q] - la[f]) * 111.2, (lo[q] - lo[f]) * g) >= far; } if (bone[t]) bones += x.th[t]; }
    if (!part) fprintf(stderr, "bones %zu of %zu rides\n", bones, H);
    int64_t e = 0; for (int i = 0; i < M; i++) e += tl[i] < 0 ? 1 : to[tl[i] + 1] - to[tl[i]]; int32_t *off = malloc(4 * (size_t)(M + 1)), *st = malloc(4 * e + 4), *se = malloc(4 * e + 4), *dw = malloc(4 * (size_t)M); e = 0; int M2 = 0;
    for (int i = 0; i < M; i++) { off[i] = e; if (tl[i] < 0) { M2++; if (tl[i] != INT32_MIN) st[e] = -1 - tl[i], se[e++] = 0; } else for (uint32_t k = to[tl[i]]; k < to[tl[i] + 1]; k++) st[e] = ts[k], se[e++] = tw[k]; } off[M] = e; if (getenv("LASTHOURS")) M2 = atoi(getenv("LASTHOURS"));
    char name[900]; snprintf(name, 900, "%s.%d", a[5], part); FILE *o = fopen(name, "wb"); fclose(o); { char hn[950]; snprintf(hn, 950, "%s.h", name); remove(hn); }
    for (int p = part; p < P; p += parts) { fflush(0); pid_t child = fork(); if (child) { int s; waitpid(child, &s, 0); if (s) { fprintf(stderr, "place %d failed\n", p); return 1; } continue; }
        int home = pl[p]; uint32_t k0 = to[home], near = to[home + 1] - k0; double py = tla[home] / 1e7, px = tlo[home] / 1e7, g = 111.2 * cos(py * M_PI / 180); uint8_t *mine = calloc(1000, 1); int regions = 0;
        for (uint32_t k = 0; k < near; k++) mine[region[ts[k0 + k]]] = 1; if (close_by > 0) for (int s = 0; s < S; s++) if (region[s] >= 0 && hypot((la[s] - py) * 111.2, (lo[s] - px) * g) < close_by) mine[region[s]] = 1; for (int r = 0; r < 1000; r++) regions += mine[r];
        #define IN(s) (region[s] >= 0 && mine[region[s]])
        size_t mt = N + N / 2 + 1000, t2 = 0, h2 = 0; int32_t *F = malloc(4 * mt), *ST = malloc(4 * mt), *A = malloc(4 * H); uint16_t *L = malloc(2 * mt), *R = malloc(2 * H), *D = malloc(2 * H); uint8_t *Mo = malloc(mt), *G = malloc(H);
        int32_t *mh = malloc(4 * x.nmis + 4), *ms = malloc(4 * x.nmis + 4), *rh = malloc(4 * x.nlr + 4), *rs = malloc(4 * x.nlr + 4), *lh = malloc(4 * x.nld + 4), *ls = malloc(4 * x.nld + 4); size_t im = 0, ir = 0, id = 0, nm = 0, nr = 0, nd = 0;
        for (size_t t = 0, h = 0; t < N; h += x.th[t++]) { int open = 0; int32_t clock = x.start[t];
            for (int k = 0; k < x.th[t]; k++) { size_t q = h + k; int32_t ride = x.ride[q], dwell = x.dwell[q], isMis = 0, isLongRide = 0, isLongDwell = 0;
                while (im < x.nmis && (size_t)x.mh[im] < q) im++; isMis = im < x.nmis && (size_t)x.mh[im] == q; while (ir < x.nlr && (size_t)x.lrh[ir] < q) ir++; if (ir < x.nlr && (size_t)x.lrh[ir] == q) isLongRide = 1, ride = x.lrs[ir]; while (id < x.nld && (size_t)x.ldh[id] < q) id++; if (id < x.nld && (size_t)x.ldh[id] == q) isLongDwell = 1, dwell = x.lds[id];
                if (k) clock += dwell;
                if (!only && ((marks ? marks[q] || region[dep[q]] != region[x.arr[q]] : bone[t]) || (IN(dep[q]) && IN(x.arr[q])))) {
                    if (!open) { open = 1; F[t2] = dep[q]; ST[t2] = clock; L[t2] = 0; Mo[t2++] = x.mode[t]; } else { if (isMis) mh[nm] = h2, ms[nm++] = x.ms[im]; if (isLongDwell) lh[nd] = h2, ls[nd++] = dwell; }
                    if (isLongRide) rh[nr] = h2, rs[nr++] = ride; A[h2] = x.arr[q]; R[h2] = x.ride[q]; D[h2] = L[t2 - 1] ? x.dwell[q] : 0; G[h2++] = x.flags[q]; L[t2 - 1]++;
                } else open = 0;
                clock += ride; } }
        int table = begin_table(t2, h2); need(table, "begin scout"); need(finish_table(table, F, ST, L, Mo, A, R, D, G, nm, mh, ms, nr, rh, rs, nd, lh, ls, 0, CLOCK_LIMIT), "finish scout");
        free(F); free(ST); free(A); free(L); free(R); free(D); free(Mo); free(G);
        for (int i = 0; i < M; i++) { if (tl[i] < 0) { dw[i] = 0x3fffffff; continue; }  double d = hypot((tla[tl[i]] - tla[home]) / 1e7 * 111.2, (tlo[tl[i]] - tlo[home]) / 1e7 * g); dw[i] = d < 12 ? (int)(d * 1000 * 1.25 / 1.3) : 0x3fffffff; }
        int32_t *acc = malloc(4 * near + 4); for (uint32_t k = 0; k < near; k++) acc[k] = tw[k0 + k];
        uint16_t *m = malloc(48 * (size_t)M), *v = malloc(6 * (size_t)M); double sec[4] = {0}; o = fopen(name, "ab");
        for (int j = 0; j < 4; j++) { if (getenv("FULLONLY") && !(j & 1)) continue; if (marks && (j & 1) && !getenv("BOTH")) continue; int tb = j & 1 ? full : table; need(choose_days(tb, tb, tb), "days"); double t0 = now(); need(scan(j >> 1, near, ts + k0, acc, 1), "scan"); sec[j] = now() - t0; evaluate_tiles(M, off, st, se, dw, 0, m);
            for (int i = 0; i < M; i++) { uint16_t *w = m + 24 * (size_t)i; double q = 0, sum = 0; for (int h = 6; h < 20; h++) { double u = h < 10 || h > 15 ? .5 : 1 / 6.; q += u * (w[h] < 1440 ? w[h] : 1440); sum += u; } v[3 * (size_t)i] = q / sum * 10 + .5; v[3 * (size_t)i + 1] = 10 * w[8]; v[3 * (size_t)i + 2] = 10 * w[21]; }
            { uint16_t *w = (uint16_t *)v; for (int32_t i = 1; i < M; i++) w[i] = w[3 * (size_t)i]; fwrite(w, 2, M - M2, o); if (M2) { char hn[950]; snprintf(hn, 950, "%s.h", name); FILE *q = fopen(hn, "ab"); for (int i = M - M2; i < M; i++) fwrite(m + 24 * (size_t)i + 6, 2, 14, q); fclose(q); } } }
        fclose(o); fprintf(stderr, "place %d regions %d scout rides %zu search to %.3f %.3f from %.3f %.3f\n", p, regions, h2, sec[0], sec[1], sec[2], sec[3]); _exit(0); }
    return 0;
}
