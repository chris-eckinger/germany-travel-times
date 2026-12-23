"""Find trips whose times are invented, and close them: nobody can get on or off any more.

Usage: python3 -I prep/invented_times.py <built folder: stations.bin, service-day-<kind>.bin, trip-facts-<kind>.tsv.gz> <output folder> [<repairs.json>]

On-demand lines often stand in a timetable as a list of all stops of an area, all at one minute or one minute apart. The bus never drives
that way, but the page would let a passenger cross the area in no time. A trip that is not a train is closed if
  A  it calls at 8 stops or more in a row at the same second, and one may get on and off again among them, 5 km or more apart
     (from 15 stops on: 1 km), or
  B  80 % of its steps (at least 4 steps) are the same one or two minutes, and it would drive faster than 80 km/h in straight lines, or
  C  a passenger could ride 3 km or more at over 150 km/h (a minute added) on 3 or more of its hops,
and so are the other trips of a line of which half or more are closed. A line is the start of the trip id up to the route in trip-facts.
Only the two bits "may get on" and "may get off" change: stations, numbers, trips and their order stay, so nothing else has to be built again.
In the repairs file, "closed_lines": [{"file": ..., "line": <how its name begins>, "operator": <if needed>, "why": ...}] closes lines of the same make that are too short for A to C,
and "closed_calls": [{"file": ..., "stop": [latitude, longitude], "why": ...}] closes single calls in the wrong place.
"""
import collections
import gzip
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from container import read_container, write_container

built, output = sys.argv[1:3]
settings = json.load(open(sys.argv[3], encoding="utf-8")) if len(sys.argv) > 3 else {}
repairs, lines = settings.get("closed_calls", []), settings.get("closed_lines", [])
stations = read_container(f"{built}/stations.bin")[1]
north = stations["latitude_e7"] / 1e7 * 111.195
east = stations["longitude_e7"] / 1e7 * 111.195 * np.cos(np.radians(stations["latitude_e7"] / 1e7))


def reason(places, arrive, leave, on, off):
    """places: north and east of every call; arrive, leave: seconds; on, off: may get on, may get off"""
    x, y = places
    steps, ways = arrive[1:] - leave[:-1], np.hypot(np.diff(x), np.diff(y))
    start = 0
    for end in range(1, len(x) + 1):                                      # A
        if end == len(x) or arrive[end] != leave[start]:
            if end - start >= 8:
                ons = np.flatnonzero(on[start:end]) + start
                offs = np.flatnonzero(off[start:end]) + start
                if len(ons) and len(offs) and (np.hypot(x[offs][None] - x[ons][:, None], y[offs][None] - y[ons][:, None])[offs[None] > ons[:, None]] >= (1 if end - start >= 15 else 5)).any():
                    return "A"
            start = end
    if len(steps) >= 4:                                                   # B
        for step in (60, 120):
            if (steps == step).mean() >= 0.8 and ways.sum() / max(1, steps.sum()) * 3600 > 80:
                return "B"
    usable = np.logical_or.accumulate(on)[:-1] & np.logical_or.accumulate(off[::-1])[::-1][1:]
    if (usable & (ways >= 3) & (ways / (steps + 60) * 3600 > 150)).sum() >= 3:      # C
        return "C"


totals = {}
for kind in ("weekday", "friday", "saturday", "sunday"):
    header, day = read_container(f"{built}/service-day-{kind}.bin")
    facts = [line.rstrip("\n").split("\t") for line in gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8")]
    heads, facts = facts[0], facts[1:]
    hops_of = day["trip_hops"].astype(np.int64)
    first = np.r_[0, np.cumsum(hops_of)[:-1]]
    end = day["hop_arrival_station"].astype(np.int64)
    start = np.r_[0, end[:-1]]
    start[first] = day["trip_first_station"]
    start[day["mismatch_hop"]] = day["mismatch_station"]
    ride, dwell, flags = day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64), day["hop_flags"].copy()
    ride[day["long_ride_hop"]] = day["long_ride_seconds"]
    found, line_of = {}, [(row[0].split(":", 1)[0], row[heads.index("line")], row[heads.index("operator")]) for row in facts]
    for trip in range(len(hops_of)):
        a, b = first[trip], first[trip] + hops_of[trip]
        if day["trip_mode"][trip] == 2 or b - a < 3 or (ride[a:b] > 120).mean() > 0.6:       # quick way out: C needs three fast hops
            if day["trip_mode"][trip] == 2 or b - a < 3 or not ((np.hypot(north[end[a:b]] - north[start[a:b]], east[end[a:b]] - east[start[a:b]]) / (ride[a:b] + 60) * 3600) > 150).sum() >= 3:
                continue
        arrive = np.r_[0, np.cumsum(ride[a:b] + np.r_[0, dwell[a + 1:b]])]
        leave = np.r_[0, arrive[1:-1] + dwell[a + 1:b], arrive[-1]]
        calls = np.r_[start[a], end[a:b]]
        why = reason((north[calls], east[calls]), arrive, leave, np.r_[(flags[a:b] & 1) > 0, False], np.r_[False, (flags[a:b] & 2) > 0])
        if why:
            found[trip] = why
    of_line, closed_line = collections.Counter(line_of), collections.Counter(line_of[trip] for trip in found)
    whole = {line for line, count in closed_line.items() if count >= 0.5 * of_line[line]}
    whole |= {line for line in of_line if any(line[0] == entry["file"] and line[1].startswith(entry["line"]) and entry.get("operator", line[2]) == line[2] for entry in lines)}
    for trip, line in enumerate(line_of):
        if line in whole and trip not in found and day["trip_mode"][trip] != 2:
            found[trip] = "line"
    shut = np.isin(np.repeat(np.arange(len(hops_of)), hops_of), list(found))
    flags[shut] &= 252
    single = 0
    for repair in repairs:
        place = np.flatnonzero(np.hypot(north - repair["stop"][0] * 111.195, east - repair["stop"][1] * 111.195 * np.cos(np.radians(repair["stop"][0]))) < 0.25)
        of_file = np.repeat(np.array([line[0] == repair["file"] for line in line_of]), hops_of)
        if "line" in repair:
            of_file &= np.repeat(np.array([line[1] == repair["line"] for line in line_of]), hops_of)
        leaving, coming = of_file & np.isin(start, place), of_file & np.isin(end, place)
        single += int((flags[leaving] & 1).astype(bool).sum() + (flags[coming] & 2).astype(bool).sum())
        flags[leaving] &= 254
        flags[coming] &= 253
    print(f"{kind}: {len(found)} of {len(hops_of):,} trips closed {dict(collections.Counter(found.values()))}, {single} single permissions closed")
    for line, count in collections.Counter(line_of[trip] for trip in found).most_common():
        totals.setdefault(line, {})[kind] = f"{count}/{of_line[line]}" + "".join(sorted({found[t][0] for t in found if line_of[t] == line}))
    day["hop_flags"] = flags
    os.makedirs(output, exist_ok=True)
    keep = {key: value for key, value in header.items() if key not in ("content", "compression")}
    write_container(f"{output}/service-day-{kind}.bin", "service-day", day, True, **keep)
for line, counts in sorted(totals.items(), key=lambda entry: -int(next(iter(entry[1].values())).split("/")[0])):
    print("  ", *line, counts)
