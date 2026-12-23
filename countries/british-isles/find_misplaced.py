"""Lists stations that probably lie in the wrong place: nearly every ride to or from them would be impossibly fast.

  python3 -I countries/british-isles/find_misplaced.py <built folder> [<kind of day>]

A ride counts as impossible above 150 km/h (trains 330) and more than 3 km farther than that speed allows; minutes are rounded, so two are added.
"""
import gzip
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container

built, kind = sys.argv[1], (sys.argv + ["weekday"])[2]
header, stations = read_container(f"{built}/stations.raw.bin")
text, at = stations["names_utf8"].tobytes(), stations["name_offsets"]
hops = np.fromfile(f"{built}/hops-{kind}.bin", "<i4", offset=32).reshape(-1, 6)
train = np.array([line.split("\t")[4] in "26" for line in gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8")][1:])
latitude, longitude = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7
a, b = hops[:, 0], hops[:, 1]
metres = np.hypot(latitude[a] - latitude[b], (longitude[a] - longitude[b]) * np.cos(np.radians(latitude[a]))) * 111195
too_fast = metres > (hops[:, 3] - hops[:, 2] + 120) * np.where(train[hops[:, 4]], 330, 150) / 3.6 + 3000
count = len(latitude)
rides = np.bincount(a, minlength=count) + np.bincount(b, minlength=count)
wrong = np.bincount(a[too_fast], minlength=count) + np.bincount(b[too_fast], minlength=count)
print(f"{int(too_fast.sum()):,} impossible rides of {len(hops):,}")
for station in np.argsort(-wrong / np.maximum(rides, 1), kind="stable"):
    if wrong[station] < 0.8 * rides[station] or not wrong[station]:
        break
    print(f"{station} {text[at[station]:at[station + 1]].decode()} {latitude[station]:.5f},{longitude[station]:.5f}: {wrong[station]} of {rides[station]} rides, largest excess {metres[too_fast & ((a == station) | (b == station))].max() / 1000:.0f} km")
