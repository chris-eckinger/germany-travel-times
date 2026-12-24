"""On-demand buses that name side villages without the minutes for the way there: each village gets a run of its own with real driving time.
Works on a country's finished days, before the walks and links.

Usage: python3 -I prep/side_villages.py <built folder> <country>-repairs.json [<output folder>]        without an output folder it only prints the lines

An on-demand bus drives to a side village only if somebody asks. Some operators list these villages between two stops of the main road, all within a
minute or two. The page would then reach the village, and leave it, in no time. Rule 4 of wrong_places.py does not see it, as most rides do take time.

Which calls: up to GROUP calls in a row are a side village if the way over them is SIDE_KM longer than the direct way and SIDE_TIMES as long, would need more
than TOO_FAST_KMH (with a minute to spare), and the direct way fits the minutes given. Such calls also happen on ordinary lines (a wrong minute, a school
bus), so only operators named in the repairs file under "side_villages" [{"operator", "why"}] are looked at, and of these only lines on which at least
LINE_SHARE of the trips, at least LINE_TRIPS over the four kinds of day, have one.

What such a trip becomes:
- the trip itself, without the side villages, at the minutes of the file: the bus when nobody asks. It keeps its name in trip-facts;
- for each side village the same bus when only that village asks ("<trip>#side1", ...): people get on at the main stops before it, get on and off in the
  village, and get off at the main stops behind it. The ways to, in and from the village take the time of LISTED_DRIVES_KMH in straight lines, never less than
  the file says. Behind it the bus is late until waits and slow rides have caught up;
- from each village a run on to the later ones ("#side1on", ...): on only in this village, off in the later ones, late by the ways between them.
So nobody reaches or leaves a village earlier than a bus could, and nobody on the main road is late because of a village nobody asked for.
A bus that reaches the village later than the file says can also be caught by somebody the file lets miss it: a few journeys get quicker by that, rightly.
Trip numbers change (links, groups and tickets have to be made again), stations do not.
"""
import collections
import gzip
import json
import os
import shutil
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from built_trips import KINDS, Built
from container import write_container
from wrong_places import LISTED_DRIVES_KMH

GROUP, SIDE_KM, SIDE_TIMES, TOO_FAST_KMH, DIRECT_KMH, SPARE_SECONDS = 4, 1.5, 1.8, 80, 60, 60
LINE_SHARE, LINE_TRIPS, RAIL = 0.4, 5, 2
STATION, ARRIVES, LEAVES, ON, OFF = range(5)


def way(built, stations):
    """Kilometres in straight lines from station to station."""
    a, b = np.array(stations[:-1]), np.array(stations[1:])
    return float(np.hypot((built.latitude[a] - built.latitude[b]) * 111.195, (built.longitude[a] - built.longitude[b]) * 111.195 * np.cos(np.radians(built.latitude[a]))).sum())


def side_villages(built, calls):
    """The groups of calls (positions) that are side villages; the shortest group first, of these the longest detour."""
    main, groups = list(range(len(calls))), []
    while True:
        best = None
        for size in range(1, GROUP + 1):
            for at in range(len(main) - size - 1):
                part = [calls[number] for number in main[at:at + size + 2]]
                over, direct = way(built, [call[STATION] for call in part]), way(built, [part[0][STATION], part[-1][STATION]])
                seconds = part[-1][ARRIVES] - part[0][LEAVES] + SPARE_SECONDS
                if over - direct >= SIDE_KM and over >= SIDE_TIMES * direct and over * 3600 > TOO_FAST_KMH * seconds and direct * 3600 < DIRECT_KMH * seconds:
                    best = max(best or (0,), (over - direct, at, size))
            if best:
                break
        if not best:
            return main, sorted(groups)
        _, at, size = best
        groups.append(main[at + 1:at + 1 + size])
        del main[at + 1:at + 1 + size]


def run(built, calls, order, asked, on, off):
    """The bus over the calls in this order; the ways to, in and from the calls in asked take real driving time. on, off: positions where one may."""
    result = []
    for before, number in zip([None, *order], order):
        call = calls[number]
        if before is None:
            arrives, leaves = call[ARRIVES], call[LEAVES]
        else:
            stated = call[ARRIVES] - calls[before][LEAVES]
            needs = int(np.ceil(way(built, [calls[before][STATION], call[STATION]]) / LISTED_DRIVES_KMH * 60 - 1e-6)) * 60
            ride = max(stated, needs) if before in asked or number in asked else min(stated, needs)
            arrives = max(call[ARRIVES], result[-1][LEAVES] + ride)
            leaves = max(arrives, call[LEAVES])
        result.append([call[STATION], arrives, leaves, call[ON] and number in on, call[OFF] and number in off])
    return result


def runs(built, calls, main, groups):
    """[(ending of the name, calls)]"""
    result = [("", [calls[number] for number in main])]
    for count, group in enumerate(groups, 1):
        before, behind = [n for n in main if n < group[0]], [n for n in main if n > group[-1]]
        result.append((f"#side{count}", run(built, calls, before + group + behind, set(group), {*before, *group}, {*group, *behind})))
    for count, group in enumerate(groups, 1):                           # from this village on to the later ones; the bus is here at the minute of the run above
        later = [number for other in groups for number in other if other != group and number > group[0]]                  # one group can lie inside another
        if later:
            there = {number: call for number, call in zip([n for n in main if n < group[0]] + group, result[count][1])}
            timed = [[calls[n][STATION], *there[n][ARRIVES:LEAVES + 1], *calls[n][ON:]] if n in group else calls[n] for n in range(len(calls))]
            result.append((f"#side{count}on", run(built, timed, sorted(group + later), {*group, *later}, set(group), set(later))))
    return [(ending, part) for ending, part in result if len(part) > 1 and any(call[ON] for call in part[:-1]) and any(call[OFF] for call in part[1:])]


def main():
    built, output = Built(sys.argv[1]), sys.argv[3] if len(sys.argv) > 3 else None
    operators = {entry["operator"] for entry in json.load(open(sys.argv[2], encoding="utf-8")).get("side_villages", [])}
    found, trips_of, side_trips, odd = {}, collections.Counter(), collections.Counter(), 0
    for kind in KINDS:
        day, lines, found[kind] = built.days[kind][1], built.lines(kind), {}
        begins, _, arrives = built.times(kind)
        dwell = day["hop_dwell"].astype(np.int64)
        dwell[day["long_dwell_hop"]] = day["long_dwell_seconds"]
        for trip in np.flatnonzero([line.split("/")[-1] in operators for line in lines]).tolist():
            if day["trip_mode"][trip] == RAIL:
                continue
            a, b = int(begins[trip]), int(begins[trip]) + int(day["trip_hops"][trip])
            trips_of[lines[trip]] += 1
            if np.isin(day["mismatch_hop"], np.arange(a, b)).any():
                odd += 1
                continue
            stations = [int(day["trip_first_station"][trip]), *day["hop_arrival_station"][a:b].tolist()]
            comes = [int(day["trip_start_time"][trip]), *arrives[a:b].tolist()]
            goes = [comes[0], *(comes[number] + int(dwell[a + number]) for number in range(1, b - a)), comes[-1]]
            flags = day["hop_flags"][a:b].tolist()
            calls = [[station, come, go, number < b - a and bool(flags[number] & 1), number > 0 and bool(flags[number - 1] & 2)] for number, (station, come, go) in enumerate(zip(stations, comes, goes))]
            main_road, groups = side_villages(built, calls)
            if groups:
                side_trips[lines[trip]] += 1
                found[kind][trip] = (calls, main_road, groups)
    caught = {line for line, count in side_trips.items() if count >= LINE_TRIPS and count >= LINE_SHARE * trips_of[line]}
    print(f"trips left alone because they leave from another stop than they reach: {odd}")
    names, extra = collections.defaultdict(set), collections.Counter()
    for kind in KINDS:
        header, day = built.days[kind]
        lines, begins = built.lines(kind), built.times(kind)[0]
        rows = [(trip, ending, part) for trip, entry in found[kind].items() if lines[trip] in caught for ending, part in runs(built, *entry)]
        for trip, ending, part in rows:
            extra[lines[trip]] += ending != ""
        for trip, (calls, _, groups) in found[kind].items():
            names[lines[trip]].update(built.names[calls[number][STATION]] for group in groups for number in group)
        gone = sorted({trip for trip, _, _ in rows})
        assert {trip for trip, ending, _ in rows if not ending} == set(gone)
        hops = [(a, b, trip) for trip, _, part in rows for a, b in zip(part, part[1:])]
        print(f"{kind}: {len(gone):,} trips lose their side villages, {len(rows) - len(gone):,} runs of their own, hops {len(day['hop_ride']):,} -> {len(day['hop_ride']) - int(day['trip_hops'][gone].sum()) + len(hops):,}")
        if not output:
            continue
        os.makedirs(output, exist_ok=True)
        lengths = np.r_[day["trip_hops"].astype(np.int64), [len(part) - 1 for _, _, part in rows]].astype(np.int64)
        starts = np.r_[0, np.cumsum(lengths)[:-1]]
        place = np.r_[np.arange(len(lines)), [trip if not ending else len(lines) + number for number, (trip, ending, _) in enumerate(rows)]]      # the trip itself stays where it was
        first = np.r_[day["trip_first_station"].astype(np.int64), [part[0][STATION] for _, _, part in rows]].astype(np.int64)
        order = np.lexsort((place, first))
        order = order[~np.isin(order, gone)]
        assert np.all(np.diff(day["trip_first_station"].astype(np.int64)) >= 0)
        row_of = np.repeat(starts[order] - np.r_[0, np.cumsum(lengths[order])[:-1]], lengths[order]) + np.arange(lengths[order].sum())
        of_hop = {"hop_arrival_station": [b[STATION] for _, b, _ in hops], "hop_ride": [b[ARRIVES] - a[LEAVES] for a, b, _ in hops],
                  "hop_dwell": [0 if number == 0 else a[LEAVES] - a[ARRIVES] for _, _, part in rows for number, a in enumerate(part[:-1])],
                  "hop_flags": [int(a[ON]) + 2 * int(b[OFF]) for a, b, _ in hops]}
        if "hop_deutschlandticket" in day:
            of_hop["hop_deutschlandticket"] = [int(day["hop_deutschlandticket"][begins[trip]]) for _, _, trip in hops]
        of_trip = {"trip_first_station": [part[0][STATION] for _, _, part in rows], "trip_start_time": [part[0][LEAVES] for _, _, part in rows], "trip_hops": [len(part) - 1 for _, _, part in rows],
                   **{name: [int(day[name][trip]) for trip, _, _ in rows] for name in ("trip_mode", "trip_deutschlandticket") if name in day}}
        moved_to = np.full(lengths.sum(), -1)
        moved_to[row_of] = np.arange(len(row_of))
        apart = {}
        for name, value in (("mismatch_hop", "mismatch_station"), ("long_ride_hop", "long_ride_seconds"), ("long_dwell_hop", "long_dwell_seconds")):
            now = moved_to[day[name].astype(np.int64)]
            assert (now >= 0).all(), "one of these trips has a hop that is listed apart"
            still = np.argsort(now)
            apart[name], apart[value] = now[still].astype(day[name].dtype), day[value][still]
        assert set(day) == set(of_hop) | set(of_trip) | set(apart), f"streams this program does not know: {set(day) ^ (set(of_hop) | set(of_trip) | set(apart))}"
        assert min(of_hop["hop_ride"] + of_hop["hop_dwell"], default=0) >= 0 and max(of_hop["hop_ride"] + of_hop["hop_dwell"], default=0) < 65535
        streams = {name: apart[name] if name in apart else np.r_[values, np.array(of_hop[name], dtype=values.dtype)][row_of] if name in of_hop else np.r_[values, np.array(of_trip[name], dtype=values.dtype)][order]
                   for name, values in day.items()}
        keep = {name: value for name, value in header.items() if name not in ("content", "compression", "trip_count", "hop_count")}
        write_container(f"{output}/service-day-{kind}.bin", "service-day", streams, True, **keep, trip_count=len(order), hop_count=len(row_of))
        facts = built.facts[kind] + ["\t".join([built.facts[kind][trip].split("\t")[0] + ending, *built.facts[kind][trip].split("\t")[1:]]) for trip, ending, _ in rows]
        with open(f"{output}/trip-facts-{kind}.tsv.gz", "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", filename="", mtime=0) as handle:
            handle.write("\n".join([built.heading, *(facts[number] for number in order), ""]).encode())
    for name in ("stations.bin", "station-ids.txt") if output else ():
        shutil.copyfile(f"{sys.argv[1]}/{name}", f"{output}/{name}")
    print("line | trips with a side village of all, four kinds of day | runs added | villages")
    for line in sorted(caught, key=lambda line: (line.split("/")[-1], line)):
        some = sorted(names[line])
        print(f"  {line} | {side_trips[line]} of {trips_of[line]} | {extra[line]} | {', '.join(some[:6])}{f' and {len(some) - 6} more' if len(some) > 6 else ''}")
    print("not caught, but with such calls:", "; ".join(f"{line.split('/')[0]} {count} of {trips_of[line]}" for line, count in side_trips.most_common() if line not in caught))


if __name__ == "__main__":
    main()
