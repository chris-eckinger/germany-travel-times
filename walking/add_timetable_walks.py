"""Adds the changes on foot between two stations that the timetable itself names to a country's footpaths, where our own walks lack them.

  python3 -I walking/add_timetable_walks.py <footpaths.bin> <built folder>

<footpaths.bin> is what link_walking.py finish (or a country's own packing) wrote; it is written anew. The changes come from the timetable's
transfers.txt, kept in change-times.bin in the <built folder>. Ours end after 500 metres, or 1,000 where a line needs it, so without this
step a longer one is lost (Nynäshamn station to the ferry). Where ours is longer than 500 metres and the published one shorter, the published one counts. The published time is for the whole change: the two parts every change takes are taken off, but
never less stays than the straight line with a quarter on top at 4.8 km/h. The same both ways, as every footpath. Run twice it changes nothing.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
from container import read_container, write_container

LONGEST = 65535
ALWAYS_OWN = 375                     # seconds, 500 metres: up to there our own path decides
path, built = sys.argv[1:3]
paths = read_container(path)[1]
stations, given = read_container(f"{built}/stations.raw.bin")[1], read_container(f"{built}/change-times.bin")[1]
count = len(stations["latitude_e7"])
assert len(paths["footpath_offsets"]) == count + 1, "footpaths and stations do not belong together"
own = list(zip(np.repeat(np.arange(count), np.diff(paths["footpath_offsets"].astype(np.int64))).tolist(), paths["footpath_targets"].tolist(), paths["footpath_seconds"].tolist()))
known = {(start, end): seconds for start, end, seconds in own}
part = stations["change_rows"].reshape(-1, 4)[stations["change_row"], 0]
latitude, longitude = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7
published = {(start, end): seconds for start, end, seconds in zip(given["station_from"].tolist(), given["station_to"].tolist(), given["largest"].tolist()) if start != end and seconds < LONGEST}
added, shortened = [], {}
for start, end in sorted(set(published) | {(end, start) for start, end in published}):
    if known.get((start, end), LONGEST) <= ALWAYS_OWN:
        continue
    change = max(published.get((start, end), 0), published.get((end, start), 0))
    metres = np.hypot(latitude[start] - latitude[end], (longitude[start] - longitude[end]) * np.cos(np.radians((latitude[start] + latitude[end]) / 2))) * 111195
    seconds = int(np.ceil(max(change - int(part[start]) - int(part[end]), metres * 1.25 / (4.8 / 3.6))))
    if (start, end) not in known:
        added.append((start, end, seconds))
    elif seconds < known[start, end]:
        shortened[start, end] = seconds
own = [(start, end, shortened.get((start, end), seconds)) for start, end, seconds in own]
every = sorted(own + added, key=lambda entry: (entry[0], entry[2], entry[1]))
assert all(entry[2] < LONGEST for entry in every)
write_container(path, "footpaths", {
    "footpath_offsets": np.r_[0, np.cumsum(np.bincount([entry[0] for entry in every], minlength=count))].astype("<u4"),
    "footpath_targets": np.array([entry[1] for entry in every], dtype="<i4"), "footpath_seconds": np.array([entry[2] for entry in every], dtype="<u2")}, True, station_count=count)
print(f"footpaths: {len(own):,} there, {len(added):,} added from the timetable, {len(shortened):,} shortened by it" + (f", the longest {max(entry[2] for entry in added) / 60:.0f} minutes" if added else ""))
