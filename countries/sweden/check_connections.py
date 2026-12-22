"""Earliest arrivals between known places, by a small search of its own over the finished files (not the project's engine).

  python3 -I countries/sweden/check_connections.py <built folder> <tiles folder>

Changes take what stations.bin says (the getting-off part and the boarding part), the first boarding is free, walks between stations come from footpaths.bin. For reading by eye: are the times what a
traveller knows, does every region and every island with a boat have a connection?
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container

built, tiles = sys.argv[1:3]
stations = read_container(f"{built}/stations.bin")[1]
raw, ends = stations["names_utf8"].tobytes(), stations["name_offsets"]
names = [raw[ends[index]:ends[index + 1]].decode() for index in range(len(ends) - 1)]
paths = read_container(f"{tiles}/footpaths.bin")[1]
offsets, targets, walks = (paths[name].tolist() for name in ("footpath_offsets", "footpath_targets", "footpath_seconds"))
rows = stations["change_rows"].reshape(-1, 4)[stations["change_row"]]
parts = np.column_stack([rows[:, 0], rows[:, 1], rows[:, 2] + rows[:, 3]]).tolist()      # per station: bus, underground, train


def earliest(hops, modes, start, leave):
    """Scans all hops by departure. ready: when one is there with the getting-off part done; free: when one is there without a ride; arrival: when one is there."""
    free = [10**9] * len(names)
    ready, arrival, came = [10**9] * len(names), [10**9] * len(names), {}
    aboard = {}
    free[start] = arrival[start] = leave
    for entry in range(offsets[start], offsets[start + 1]):
        free[targets[entry]] = arrival[targets[entry]] = leave + walks[entry]
    for a, b, departure, arrives, trip, flags in hops:
        if departure < leave:
            continue
        if trip not in aboard:
            if not (flags & 1 and (free[a] <= departure or ready[a] + parts[a][modes[trip]] <= departure)):
                continue
            aboard[trip] = a
        if not flags & 2:
            continue
        if arrives < arrival[b]:
            arrival[b], came[b] = arrives, (aboard[trip], trip)
        off = arrives + parts[b][modes[trip]]
        if off < ready[b]:
            ready[b] = off
            for entry in range(offsets[b], offsets[b + 1]):
                target = targets[entry]
                if arrives + walks[entry] < arrival[target]:
                    arrival[target], came[target] = arrives + walks[entry], (b, -1)
                ready[target] = min(ready[target], off + walks[entry])
    return arrival


PAIRS = {"Stockholm Centralstation": ["Göteborg Centralstation", "Malmö Centralstation", "Uppsala Centralstation", "Visby", "Kiruna", "Östersund Centralstation", "Umeå Centralstation", "Köpenhamn H", "Ystad station", "Karlskrona Centralstation"],
         "Malmö Centralstation": ["Köpenhamn H", "Ystad station", "Lund Centralstation", "Helsingborg Centralstation"]}
clock = lambda seconds: f"{seconds // 3600:02d}:{seconds % 3600 // 60:02d}" if seconds < 10**9 else "none"
for kind in sys.argv[3:] or ("weekday", "friday", "saturday", "sunday"):
    hops = np.fromfile(f"{built}/hops-{kind}.bin", dtype="<i4", offset=32).reshape(-1, 6)
    hops = hops[np.lexsort((hops[:, 3], hops[:, 2]))].tolist()
    modes = read_container(f"{built}/service-day-{kind}.bin")[1]["trip_mode"].tolist()
    print(f"{kind}, leaving at 07:00")
    for origin, wanted in PAIRS.items():
        arrival = earliest(hops, modes, names.index(origin), 7 * 3600)
        served = {"weekday": 1, "friday": 2, "saturday": 4, "sunday": 8}[kind]
        reached = [index for index in range(len(names)) if stations["served_days"][index] & served]
        missing = [index for index in reached if arrival[index] == 10**9]
        for name in wanted:
            there = [index for index in range(len(names)) if names[index] == name or names[index].startswith(name) and name in ("Visby", "Kiruna")]
            best = min(there, key=lambda index: arrival[index])
            print(f"  {origin} – {names[best]}: {clock(arrival[best])}")
        print(f"  {len(missing):,} of {len(reached):,} stations served that day not reached from {origin}: " + "; ".join(names[index] for index in missing[:12]))
