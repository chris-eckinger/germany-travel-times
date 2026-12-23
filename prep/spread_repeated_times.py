"""Buses whose timetable has a time at some stops only and repeats it at the stops after it: the repeated times get their share of the minutes.

  python3 -I prep/spread_repeated_times.py <built folder: stations.bin, service-day-<kind>.bin, trip-facts-<kind>.tsv.gz> <output folder>

For countries whose timetable must not or need not be read again; wrong_places.py does the same while the days are built. It concerns every line (file, name,
operator; no trains) of which some trip covers more than REPEATED_KM at one second. On all trips of such a line:
  - a stated time (the first of a row of equal ones) stays; the stops after it get their share up to the next stated time, by distance in straight lines;
  - after the last stated time, and where a stretch with repeated times asks for more than STATED_KMH, the bus drives at LISTED_DRIVES_KMH; the ride to
    the next stated time may keep its own minutes, so that a fast ride on a motorway stays one (if repeated times alone made it too fast, STATED_KMH);
  - a bus late by this keeps its minutes on the next rides, or drives at LISTED_DRIVES_KMH where that is faster, until it has caught up.
Nothing gets earlier, no stop, trip or number changes. A trip that would reach a stated time more than LONGEST_SHIFT late stays as it is: there the place or the time is wrong (repair_built.py).
"""
import gzip
import itertools
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np

from container import read_container, write_container

KINDS, RAIL = ("weekday", "friday", "saturday", "sunday"), "2"
REPEATED_KM, STATED_KMH, LISTED_DRIVES_KMH, LONGEST_SHIFT = 1, 80, 40, 20 * 60


def spread(arrives, leaves, kilometres):
    """Seconds per call and kilometres per ride; the new arrivals and departures."""
    stated = [index for index in range(len(arrives)) if index == 0 or arrives[index] > leaves[index - 1] or leaves[index] > arrives[index]]
    new_arrives, new_leaves = list(arrives), list(leaves)
    for start, end in itertools.zip_longest(stated, stated[1:]):
        rides = range(start + 1, len(arrives) if end is None else end + 1)
        way, seconds = sum(kilometres[index - 1] for index in rides), 0 if end is None else arrives[end] - leaves[start]
        repeated = way > 0 and (len(rides) > 1 or end is None)
        slow = repeated and way * 3600 > seconds * STATED_KMH
        so_far, left = 0, leaves[start]
        for index in rides:
            so_far += kilometres[index - 1]
            drive = kilometres[index - 1] / LISTED_DRIVES_KMH * 3600
            due = arrives[index]                                                                # if nothing before were late
            if slow:
                due = max(due, left + round(min(drive, max(seconds, drive * LISTED_DRIVES_KMH / STATED_KMH)) if index == end else drive))
            elif repeated and index != end:
                due = leaves[start] + int(seconds * so_far / way)
            new_arrives[index] = max(due, new_leaves[index - 1] + min(due - left, round(drive)))
            new_leaves[index] = max(new_arrives[index], leaves[index])
            left = max(due, leaves[index])
    return new_arrives, new_leaves


def main(built, output):
    os.makedirs(output, exist_ok=True)
    for name in os.listdir(built):
        if not name.startswith(("service-day-", "hops-")):
            shutil.copyfile(f"{built}/{name}", f"{output}/{name}")
    stations = read_container(f"{built}/stations.bin")[1]
    north = stations["latitude_e7"] / 1e7 * 111.195
    east = stations["longitude_e7"] / 1e7 * 111.195 * np.cos(np.radians(stations["latitude_e7"] / 1e7))
    days, lines = {}, set()
    for kind in KINDS:
        header, day = read_container(f"{built}/service-day-{kind}.bin")
        hops_of = day["trip_hops"].astype(np.int64)
        first = np.r_[0, np.cumsum(hops_of)[:-1]]
        end = day["hop_arrival_station"].astype(np.int64)
        start = np.r_[0, end[:-1]]
        start[first] = day["trip_first_station"]
        start[day["mismatch_hop"]] = day["mismatch_station"]
        ride, dwell = day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64)
        ride[day["long_ride_hop"]], dwell[day["long_dwell_hop"]] = day["long_ride_seconds"], day["long_dwell_seconds"]
        kilometres = np.hypot(north[end] - north[start], east[end] - east[start])
        with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
            facts = [row.split("\t") for row in handle.read().rstrip("\n").split("\n")[1:]]
        line_of = [None if row[4] == RAIL else (row[0].split(":")[0], row[1], row[3]) for row in facts]
        trip_of = np.repeat(np.arange(len(hops_of)), hops_of)
        # rows of rides that take no time, without a wait between: their length
        moves = ride > 0
        begins = np.r_[True, moves[1:] | moves[:-1] | (dwell[1:] > 0) | (trip_of[1:] != trip_of[:-1])]
        row_of = np.cumsum(begins) - 1
        length = np.bincount(row_of, weights=np.where(moves, 0, kilometres))
        long_rows = np.flatnonzero(length > REPEATED_KM)
        lines |= {line_of[trip] for trip in np.unique(trip_of[np.flatnonzero(begins)[long_rows]]).tolist()} - {None}
        days[kind] = header, day, hops_of, first, ride, dwell, kilometres, line_of
    for kind, (header, day, hops_of, first, ride, dwell, kilometres, line_of) in days.items():
        new_ride, new_dwell, touched, too_late, latest = ride.copy(), dwell.copy(), 0, 0, 0
        for trip in [trip for trip, line in enumerate(line_of) if line in lines]:
            here = slice(first[trip], first[trip] + hops_of[trip])
            times = np.cumsum(np.c_[dwell[here], ride[here]].ravel())          # leaves the first of two stops, reaches the second
            times -= dwell[first[trip]]
            leaves, arrives = [*times[0::2].tolist(), int(times[-1])], [0, *times[1::2].tolist()]
            new_arrives, new_leaves = spread(arrives, leaves, kilometres[here].tolist())
            if (new_arrives, new_leaves) == (arrives, leaves):
                continue
            shift = max([new - old for index, (old, new) in enumerate(zip(arrives, new_arrives)) if index and old > leaves[index - 1]], default=0)      # at the stated times
            if shift > LONGEST_SHIFT:
                too_late += 1
                continue
            assert all(b >= a for a, b in zip(arrives, new_arrives)) and all(b >= a for a, b in zip(leaves[:-1], new_leaves))
            touched, latest = touched + 1, max(latest, shift)
            new_ride[here] = np.array(new_arrives[1:]) - np.array(new_leaves[:-1])
            new_dwell[first[trip] + 1:first[trip] + hops_of[trip]] = np.array(new_leaves[1:-1]) - np.array(new_arrives[1:-1])
        assert new_ride.min() >= 0 and new_dwell.min() >= 0
        long_ride, long_dwell = np.flatnonzero(new_ride >= 65535), np.flatnonzero(new_dwell >= 65535)
        changed = {"hop_ride": np.minimum(new_ride, 65535), "hop_dwell": np.minimum(new_dwell, 65535), "long_ride_hop": long_ride, "long_ride_seconds": new_ride[long_ride],
                   "long_dwell_hop": long_dwell, "long_dwell_seconds": new_dwell[long_dwell]}
        streams = {name: changed[name].astype(values.dtype) if name in changed else values for name, values in day.items()}
        write_container(f"{output}/service-day-{kind}.bin", "service-day", streams, True, **{name: value for name, value in header.items() if name not in ("content", "compression")})
        print(f"{kind}: {len(lines)} lines, {touched} trips with new times, at most {latest / 60:.0f} min late at a stated time; {too_late} trips would get too late and stay")


if __name__ == "__main__":
    main(*sys.argv[1:3])
