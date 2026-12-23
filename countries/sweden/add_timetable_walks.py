"""Adds the walks between two stations that the timetable itself names to the footpaths. Runs after walking/pack_own_tables.py.

  python3 -I countries/sweden/add_timetable_walks.py <walking plain folder> <tiles folder> <built folder>

They stand in transfers.txt, are kept in change-times.bin in the <built folder>, and are longer than the 500 metres of our own, such as
Nynäshamn station - ferry terminal. The published time is for the whole change, so the two parts every change takes are taken off, but
never less than the straight line with a quarter on top at 4.8 km/h. Where our own walk is longer than 500 metres (they go up to 1,000 where
a line needs it) and the published one shorter, the published one counts. Writes footpaths.bin in the <tiles folder> anew.
"""
import os
import sys

import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
sys.path[:0] = [os.path.join(ROOT, "walking"), os.path.join(ROOT, "prep")]
from container import read_container, write_container
from read_tables import read_footpaths

plain, output, built = sys.argv[1:4]
paths = read_footpaths(f"{plain}/station_footpaths.bin")
stations, given = read_container(f"{built}/stations.bin")[1], read_container(f"{built}/change-times.bin")[1]
count = len(stations["latitude_e7"])
own = list(zip(np.repeat(np.arange(count), np.diff(paths["footpath_offsets"])).tolist(), paths["footpath_station"].tolist(), paths["footpath_seconds"].tolist()))
known = {(start, end) for start, end, _ in own}
part = stations["change_rows"].reshape(-1, 4)[stations["change_row"], 0]
latitude, longitude = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7
published = {(start, end): seconds for start, end, seconds in zip(given["station_from"].tolist(), given["station_to"].tolist(), given["largest"].tolist()) if start != end and seconds < 65535}
added, farther = [], {}
FARTHEST_ALWAYS_OWN = 375                     # 500 metres: up to there our own path decides
own_seconds = {(start, end): seconds for start, end, seconds in own}
for start, end in sorted(set(published) | {(end, start) for start, end in published}):
    if own_seconds.get((start, end), 65535) > FARTHEST_ALWAYS_OWN:
        change = max(published.get((start, end), 0), published.get((end, start), 0))          # the same both ways, as every footpath
        metres = np.hypot(latitude[start] - latitude[end], (longitude[start] - longitude[end]) * np.cos(np.radians((latitude[start] + latitude[end]) / 2))) * 111195
        seconds = int(np.ceil(max(change - int(part[start]) - int(part[end]), metres * 1.25 / (4.8 / 3.6))))
        if (start, end) not in known:
            added.append((start, end, seconds))
        elif seconds < own_seconds[start, end]:
            farther[start, end] = seconds
own = [(start, end, farther.get((start, end), seconds)) for start, end, seconds in own]
every = sorted(own + added, key=lambda path: (path[0], path[2], path[1]))
assert all(path[2] < 65535 for path in every)
print(f"footpaths: {len(own):,} of our own, {len(added):,} added from the timetable, {len(farther):,} shortened by it, the longest {max(path[2] for path in added) / 60:.0f} minutes")
write_container(f"{output}/footpaths.bin", "footpaths", {
    "footpath_offsets": np.r_[0, np.cumsum(np.bincount([path[0] for path in every], minlength=count))].astype("<u4"),
    "footpath_targets": np.array([path[1] for path in every], dtype="<i4"), "footpath_seconds": np.array([path[2] for path in every], dtype="<u2")}, True, station_count=count)
