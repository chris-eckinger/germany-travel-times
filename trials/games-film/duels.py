# "Which is quicker from here?": pairs of cities in which the farther one is quicker to reach. The 49 cities of the prestored list, main station to main station.
#     python3 -I duels.py tiles LISTS TILES          tile number of every city, for many.c
#     python3 -I duels.py count LISTS WEEKDAY SUNDAY   (outputs of many.c, 49 x 49 averages of the hours 6 to 22, SUBSET = the same tiles)
import json, sys, struct, math, random, array
places = json.load(open(sys.argv[2]))["lists"][0]["places"]; n = len(places)
def km(a, b):
    p, q = math.radians(a["latitude"]), math.radians(b["latitude"]); return 12742 * math.asin(math.sqrt(math.sin((p - q) / 2) ** 2 + math.cos(p) * math.cos(q) * math.sin(math.radians(a["longitude"] - b["longitude"]) / 2) ** 2))
if sys.argv[1] == "tiles":
    b = open(sys.argv[3], "rb").read(); tables = {}
    for i in range(struct.unpack_from("<I", b, 12)[0]):
        a = 64 + 40 * i; count, start = struct.unpack_from("<II", b, a + 28); tables[b[a:a + 24].rstrip(b"\0").decode()] = memoryview(b)[start:start + 4 * count].cast("i") if b[a:a + 24].rstrip(b"\0") in (b"latitude_e7", b"longitude_e7") else None
    la, lo = tables["latitude_e7"], tables["longitude_e7"]; best = [(1e9, -1)] * n
    for t in range(len(la)):
        y, x = la[t] / 1e7, lo[t] / 1e7
        for i, p in enumerate(places):
            dy = y - p["latitude"]
            if abs(dy) < .01:
                d = dy * dy + ((x - p["longitude"]) * .63) ** 2
                if d < best[i][0]: best[i] = (d, t)
    print(",".join(str(t) for _, t in best)); print(max(math.sqrt(d) * 111 for d, _ in best), "km at most from station to tile middle", file=sys.stderr); sys.exit()
def load(f): a = array.array("f"); a.frombytes(open(f, "rb").read()); return [list(a[n * i:n * i + n]) for i in range(n)]
week, sunday = load(sys.argv[3]), load(sys.argv[4]); names = [p["name"] for p in places]; D = [[km(a, b) for b in places] for a in places]
allpairs = right = 0; per = []; good = []
for o in range(n):
    c = 0; others = [i for i in range(n) if i != o and D[o][i] > 25]
    for x in others:
        for y in others:
            if D[o][x] <= D[o][y]: continue
            allpairs += 1; right += week[o][x] >= week[o][y]
            gain = week[o][y] - week[o][x]; ratio = D[o][x] / D[o][y]
            if ratio >= 1.3 and gain >= 15: good.append((gain * math.log(ratio), o, x, y, ratio, gain, sunday[o][y] - sunday[o][x])); c += 1
    per.append(c)
print(f"{allpairs} questions; 'the nearer one' is right in {100 * right / allpairs:.0f}%")
print(f"farther by 30% or more, yet quicker by 15 minutes or more: {len(good)}; per city: lowest {min(per)} ({names[per.index(min(per))]}), middle {sorted(per)[n // 2]}, highest {max(per)}; cities with fewer than 5: {sum(c < 5 for c in per)}")
print(f"still quicker on Sunday: {100 * sum(g[6] > 0 for g in good) / len(good):.0f}%, by 15 minutes or more {100 * sum(g[6] >= 15 for g in good) / len(good):.0f}%")
seen = set(); good.sort(reverse=True)
for g in good:
    if g[1] in seen: continue
    seen.add(g[1]); _, o, x, y, r, m, s = g
    if len(seen) <= 14: print(f"From {names[o]}: {names[x]} ({D[o][x]:.0f} km, {week[o][x]:.0f} min) before {names[y]} ({D[o][y]:.0f} km, {week[o][y]:.0f} min)")
