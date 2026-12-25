"""Idea 54: which trips can matter? python3 hits.py <engine.c> <inputs.h> <empty folder> <input folder>. Needs clang and numpy. Germany, weekday."""
import sys, os, subprocess, json, numpy as np
from concurrent.futures import ThreadPoolExecutor
engine, inputs, W, IN = sys.argv[1:5]; HERE = os.path.dirname(os.path.abspath(__file__))
def put(text, old, new, n=1):
    assert text.count(old) == n, (text.count(old), old[:60]); return text.replace(old, new)
e = open(engine).read()
e = put(e, "state->count = count + 1;\n        return;", "state->count = count + 1; changed_profile = 1;\n        return;")
e = put(e, "    state->count = (uint32_t)new_count; state->newest = pairs[new_count - 1];", "    changed_profile = 1; state->count = (uint32_t)new_count; state->newest = pairs[new_count - 1];")
e = put(e, "                        board(state, board_station, board_time, trip_modes[trip], best);", "                        { changed_profile = 0; board(state, board_station, board_time, trip_modes[trip], best); if (used_trip && changed_profile) used_trip[trip] = 1; }")
open(W + "/engine_hits.c", "w").write(e)
i = open(inputs).read()
i = put(i, "    int32_t table = begin_table(trips, hops);", r'''    if (getenv("KEEP")) { uint8_t *keep = malloc(trips); FILE *k = fopen(getenv("KEEP"), "rb"); if (!k || fread(keep, 1, trips, k) != (size_t)trips) stop("KEEP", ""); fclose(k);
      int32_t *new_hop = malloc(4 * (size_t)(hops + 1)), h = 0, n = 0, q = 0; int32_t *F = (int32_t *)first, *S = (int32_t *)start; uint16_t *L = (uint16_t *)lengths, *R = (uint16_t *)ride, *D = (uint16_t *)dwell; uint8_t *M = (uint8_t *)modes, *G = (uint8_t *)flags; int32_t *A = (int32_t *)arrival;
      for (int32_t t = 0; t < trips; t++) { int32_t l = L[t]; for (int32_t j = 0; j < l; j++, h++) { new_hop[h] = keep[t] ? q : -1; if (keep[t]) { A[q] = A[h]; R[q] = R[h]; D[q] = D[h]; G[q] = G[h]; q++; } } if (keep[t]) { F[n] = F[t]; S[n] = S[t]; L[n] = l; M[n++] = M[t]; } }
      #define REMAP(hop, value, count) { int32_t w = 0; for (int32_t j = 0; j < count; j++) if (new_hop[hop[j]] >= 0) { ((int32_t *)value)[w] = value[j]; ((int32_t *)hop)[w++] = new_hop[hop[j]]; } count = w; }
      REMAP(mh, ms, mismatches) REMAP(rh, rs, rides) REMAP(dh, ds, dwells) trips = n; hops = q; free(new_hop); free(keep); }
    int32_t table = begin_table(trips, hops);''')
open(W + "/inputs_hits.h", "w").write(i)
subprocess.run(["clang", "-O3", "-msse4.1", "-w", "-I", W, "-o", W + "/hits", HERE + "/hits.c", "-lm"], check=True)
def run(way, what, out, tiles, keep=None): return subprocess.run([W + "/hits", IN, "0", str(way), what, out, *map(str, tiles)], check=True, capture_output=True, text=True, env=dict(os.environ, **({"KEEP": keep} if keep else {}))).stdout.strip()
sys.path.insert(0, HERE)
def stream(path, name, kind):
    b = open(path, "rb").read(); n = int.from_bytes(b[12:16], "little")
    for k in range(n):
        q = b[64 + 40 * k:104 + 40 * k]
        if q[:24].rstrip(b"\0").decode() == name: c, o = int.from_bytes(q[28:32], "little"), int.from_bytes(q[32:36], "little"); return np.frombuffer(b, kind, c, o)
    raise KeyError(name)
la, lo = stream(IN + "/tiles.bin", "latitude_e7", "<i4") / 1e7, stream(IN + "/tiles.bin", "longitude_e7", "<i4") / 1e7
length = stream(IN + "/weekday.bin", "trip_hops", "<u2").astype(np.int64); first = stream(IN + "/weekday.bin", "trip_first_station", "<i4")
start = stream(IN + "/weekday.bin", "trip_start_time", "<i4"); number = np.empty(len(start), np.int64); number[np.argsort(start, kind="stable")] = np.arange(len(start))   # the engine numbers the trips by their start; the file does not
def learned(path): return np.fromfile(path, np.uint8).reshape(-1, len(start)).astype(bool)[:, number]
ao, st, se = stream(IN + "/tiles.bin", "access_offsets", "<i4"), stream(IN + "/tiles.bin", "access_stations", "<i4"), stream(IN + "/tiles.bin", "access_seconds", "<u2")
S = max(int(st.max()), int(first.max())) + 1; sla, slo = np.full(S, np.nan), np.full(S, np.nan); o = np.argsort(-se.astype(int), kind="stable"); at = np.repeat(np.arange(len(la)), np.diff(ao)); sla[st[o]], slo[st[o]] = la[at[o]], lo[at[o]]   # a station lies where the nearest tile is
near = lambda y, x: int(np.argmin(np.hypot(la - y, (lo - x) * .63)))
T = {"Munich": near(48.137, 11.575), "Munich, 4 km away": near(48.17, 11.60), "Augsburg": near(48.366, 10.89), "Hamburg": near(53.553, 10.0), "Cologne": near(50.941, 6.96), "Leipzig": near(51.345, 12.38), "Fulda": near(50.554, 9.68), "Village near Bamberg": near(49.95, 11.05)}
names = list(T); H = length.sum(); km = lambda y, x: np.hypot((sla[first] - y) * 111.2, (slo[first] - x) * 111.2 * .63)
if __name__ == "__main__":
    for way in (0, 1):
        print("TO the place" if way == 0 else "FROM the place"); print(run(way, "learn", f"{W}/u{way}", T.values()))
        u = learned(f"{W}/u{way}"); share = lambda m, w=slice(None): (length[w] * m[w]).sum() / length[w].sum()
        for n, m in zip(names, u): d = km(la[T[n]], lo[T[n]]); print(f"  {n}: rides that matter {share(m):.0%}; within 50 km {share(m, d < 50):.0%}, 50 to 200 {share(m, (d >= 50) & (d < 200)):.0%}, beyond {share(m, d >= 200):.0%}")
        print("  all eight together", f"{share(u.any(0)):.0%}")
        for a, b in (("Munich", "Munich, 4 km away"), ("Munich", "Augsburg"), ("Munich", "Hamburg"), ("Cologne", "Fulda")):
            x, y = u[names.index(a)], u[names.index(b)]; d = np.minimum(km(la[T[a]], lo[T[a]]), km(la[T[b]], lo[T[b]])) >= 200; print(f"  of the rides that matter for {b}, already for {a}: {share(x & y) / share(y):.1%}; more than 200 km from both {(length * (x & y & d)).sum() / (length * (y & d)).sum():.2%}")
