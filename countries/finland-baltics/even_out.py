"""Shares minutes out where a vehicle would be impossibly fast between two stops, on a country's finished files.

  python3 -I countries/finland-baltics/even_out.py <built folder> <output folder>

Timetables in full minutes, or filled in by hand, let a bus take no time for 6 km and then two minutes for 400 m, or repeat one time at ten
stops in a row. Two things are looked for: rides as checks/wrong_stations_live.py finds them (3 km or more at over 150 km/h in a straight line,
a minute added), and five or more rides in a row without any time, 5 km or more together. The fewest rides around them are taken that
together have a possible speed: 75 km/h in a straight line (a ship 25), or the average of the trip where that is faster, as on a motorway.
Their time is shared among them by distance, but nobody goes slower than 30 km/h for it (a ship 10): what is
left stays on the ride that was the longest, as it is a break. So the calls around keep the published time, and so do all waits. Where even the whole trip
is too fast, it arrives later at the stops from there on instead. A trip of over 300 km/h on average has its stops in the wrong
places all over the country: nobody can get on or off any more. Trains are left alone. Run after prep/repair_built.py (single stops in the
wrong place first). prep/invented_times.py is not needed after it: it would also close ordinary lines that are timed a little too fast.
Stations, trips and their order stay.
"""
import gzip
import os
import shutil
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container, write_container

built, output = sys.argv[1:3]
stations = read_container(f"{built}/stations.bin")[1]
latitude, longitude = np.radians(stations["latitude_e7"] / 1e7), np.radians(stations["longitude_e7"] / 1e7)
too_fast = lambda way, time: way >= 3 and way / (time + 60) * 3600 > 150


def seeds(ways, times):
    """First and last + 1 of the rides that cannot be right."""
    found = [(ride, ride + 1) for ride in range(len(ways)) if too_fast(ways[ride], times[ride])]
    edges = np.flatnonzero(np.diff(np.r_[False, times == 0, False].astype(np.int8)))
    return found + [(first, end) for first, end in zip(edges[::2].tolist(), edges[1::2].tolist()) if end - first >= 5 and ways[first:end].sum() >= 5]


def shared(ways, times, speed, slowest):
    """New times of a trip's rides, and whether the later calls had to be pushed back."""
    times, late = times.astype(np.float64), False
    while found := seeds(ways, times):
        begin, stop = max(found, key=lambda seed: seed[1] - seed[0])
        choice = None
        for size in range(stop - begin, len(ways) + 1):
            for first in range(max(0, stop - size), min(begin, len(ways) - size) + 1):
                way, time = ways[first:first + size].sum(), times[first:first + size].sum()
                if time and way / time * 3600 <= speed and (choice is None or way / time < choice[0]):
                    choice = (way / time, first, first + size)
            if choice:
                break
        if choice:
            pace, first, end = choice
            total, longest = times[first:end].sum(), first + int(times[first:end].argmax())
            times[first:end] = ways[first:end] / max(pace, slowest / 3600)
            times[longest] += total - times[first:end].sum()
        else:
            times[begin:stop], late = ways[begin:stop] / speed * 3600, True
    # whole seconds that still add up
    return np.diff(np.round(np.r_[0, np.cumsum(times)])).astype(np.int64), late


os.makedirs(output, exist_ok=True)
for name in os.listdir(built):
    if not name.startswith(("service-day-", "hops-", "trip-ids-")) and os.path.abspath(built) != os.path.abspath(output):
        shutil.copyfile(f"{built}/{name}", f"{output}/{name}")
for kind in ("weekday", "friday", "saturday", "sunday"):
    header, day = read_container(f"{built}/service-day-{kind}.bin")
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        facts = [row.rstrip("\n").split("\t") for row in handle][1:]
    hops = day["trip_hops"].astype(np.int64)
    ends = np.cumsum(hops)
    assert len(facts) == len(hops)
    ride = day["hop_ride"].astype(np.int64)
    ride[day["long_ride_hop"]] = day["long_ride_seconds"]
    to = day["hop_arrival_station"].astype(np.int64)
    start = np.r_[0, to[:-1]]
    start[ends - hops] = day["trip_first_station"]
    start[day["mismatch_hop"]] = day["mismatch_station"]
    way = 6371.0 * np.hypot(latitude[to] - latitude[start], (longitude[to] - longitude[start]) * np.cos((latitude[to] + latitude[start]) / 2))
    flags = day["hop_flags"].copy()
    changed = pushed = closed = most = 0
    for trip in np.unique(np.searchsorted(ends, np.flatnonzero((way >= 3) & (way / (ride + 60) * 3600 > 150) | (ride == 0)), side="right")).tolist():
        part = slice(ends[trip] - hops[trip], ends[trip])
        if facts[trip][4] == "2" or not seeds(way[part], ride[part]):
            continue
        average = way[part].sum() / max(ride[part].sum(), 1) * 3600
        if average > 300 and way[part].sum() > 100:
            flags[part] &= 252
            closed += 1
            print("   closed:", *facts[trip][:4])
            continue
        speed = 25.0 if facts[trip][4] == "4" else min(max(75.0, 1.15 * average), 110.0)
        new, late = shared(way[part], ride[part], speed, 10 if facts[trip][4] == "4" else 30)
        shift = int(np.abs(np.cumsum(new) - np.cumsum(ride[part])).max())
        most = max(most, 0 if late else shift)
        if shift > 300:
            print(f"   {shift // 60} minutes{', later until the end' if late else ''}:", *facts[trip][1:4])
        ride[part] = new
        changed, pushed = changed + 1, pushed + late
    limit = np.iinfo(day["hop_ride"].dtype).max
    long = np.flatnonzero(ride > limit)
    assert set(long.tolist()) == set(day["long_ride_hop"].tolist()), "a ride has become too long for its field"
    keep = day["hop_ride"].copy()
    normal = np.ones(len(ride), dtype=bool)
    normal[day["long_ride_hop"]] = False
    keep[normal] = ride[normal]
    day["hop_flags"], day["hop_ride"], day["long_ride_seconds"] = flags, keep, ride[day["long_ride_hop"]].astype(day["long_ride_seconds"].dtype)
    write_container(f"{output}/service-day-{kind}.bin", "service-day", day, True, **{name: value for name, value in header.items() if name not in ("content", "compression")})
    print(f"{kind}: {changed} trips evened out, by at most {most} seconds; {pushed} of them arrive later at the end; {closed} closed")
