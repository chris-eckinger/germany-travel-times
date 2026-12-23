"""Meeting place: best average against best longest trip, and what the night adds. Input: the files of collect_times.js.
   python3 average_or_longest.py <folder with the numbers>"""
import itertools, os, sys
import numpy as np

folder = sys.argv[1]
names = [n for n in "Hamburg Berlin Koeln Muenchen Frankfurt Leipzig Stuttgart Hannover Passau Meschede Goerlitz Freiburg".split() if os.path.exists(f"{folder}/{n}.u16")]
lat, lon = (np.fromfile(f"{folder}/{f}.i32", "i4") / 1e7 for f in ("lat", "lon"))
residents = np.fromfile(f"{folder}/residents.u32", "u4").astype(float)
borders = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080])     # colour steps of the page
MORNING, DAY, EVENING, NIGHT = range(6, 10), range(10, 16), range(16, 20), [20, 21, 22, 23, 0, 1, 2, 3, 4, 5]

def shares(*parts):                                  # (hours, weight) -> share of each hour, as in combine.js
    result, total = np.zeros(24), sum(weight for _, weight in parts)
    for hours, weight in parts: result[list(hours)] = weight / total / len(hours)
    return result

overall = shares((MORNING, 2), (DAY, 1), (EVENING, 2), (NIGHT, 1))
without_night = shares((MORNING, 2), (DAY, 1), (EVENING, 2))

times = []
for name in names:
    hourly = np.fromfile(f"{folder}/{name}.u16", "u2").reshape(-1, 24)
    whole, day = (hourly @ overall).astype("f4"), (hourly @ without_night).astype("f4")
    more = whole - day; order = np.argsort(more); median = more[order][np.searchsorted(np.cumsum(residents[order]), residents.sum() / 2)]
    other, near = np.digitize(whole, borders) != np.digitize(day, borders), day < 120
    print(f"{name:10} night adds {median:.0f} min (median resident); other colour step: {100 * residents[other].sum() / residents.sum():.0f}% of residents, {100 * residents[other & near].sum() / residents[near].sum():.0f}% of those within 2 h")
    times.append(whole)
times = np.stack(times)

for size in range(2, min(6, len(names)) + 1):
    groups = list(itertools.combinations(range(len(names)), size))
    if len(groups) > 220: groups = [groups[i] for i in np.random.default_rng(1).choice(len(groups), 220, replace=False)]
    rows = []
    for group in groups:
        own = times[list(group)]; average, longest = own.mean(0), own.max(0); a, b = average.argmin(), longest.argmin()
        rows.append((own[:, a].min() < 10, longest[a], longest[b], longest[a] - longest[b], average[b] - average[a]))
    rows = np.array(rows, float); middle = np.median(rows, 0)
    print(f"{size} places, {len(groups)} groups: best average at someone's own station {100 * rows[:, 0].mean():.0f}%; longest trip {middle[1]:.0f} -> {middle[2]:.0f} min (median saving {middle[3]:.0f}); average +{middle[4]:.0f}; saving under 5 min in {100 * (rows[:, 3] < 5).mean():.0f}%")

example = ["Hamburg", "Berlin", "Koeln", "Muenchen"]
if all(name in names for name in example):
    own = times[[names.index(name) for name in example]]
    for rule, tile in (("average", own.mean(0).argmin()), ("longest", own.max(0).argmin())):
        print(f"{'+'.join(example)}, best {rule}: tile {tile} at {lat[tile]:.3f}, {lon[tile]:.3f}; times {own[:, tile].round(1)}, average {own[:, tile].mean():.1f}")
