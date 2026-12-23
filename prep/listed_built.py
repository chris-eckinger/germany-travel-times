"""Rule 4 of wrong_places.py (trips on demand that list a whole area), done on a country's finished files, where the timetable file is not at hand
or nothing else shall change.

  python3 -I prep/listed_built.py <built folder> <output folder>

Such a trip keeps its first departure and drives through its stops at a speed that is possible; where that takes too long it is split at the
minutes of the timetable, and the further pieces are trips of their own, named <trip_id>#<number>. Writes service-day-<kind>.bin and trip-facts-<kind>.tsv.gz
and copies the rest. Stations keep their numbers. Trip numbers change (changed trips stand behind the others from the same first station),
so links, groups and tickets have to be made again. Trips that are no lists keep their stops, times and permissions.
"""
import collections
import gzip
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np

from container import read_container, write_container
from wrong_places import CROWD, EVEN_RIDES, EVEN_SHARE, NO_TIME, Places, drive_through, listed

RAIL = 2
built, output = sys.argv[1:3]
stations = read_container(f"{built}/stations.bin")[1]
text, offsets = stations["names_utf8"].tobytes(), stations["name_offsets"].tolist()
places = Places({number: (text[start:end].decode(), latitude / 1e7, longitude / 1e7)
                 for number, (start, end, latitude, longitude) in enumerate(zip(offsets[:-1], offsets[1:], stations["latitude_e7"].tolist(), stations["longitude_e7"].tolist()))})
os.makedirs(output, exist_ok=True)
for name in os.listdir(built):
    if not name.startswith(("service-day-", "hops-", "trip-ids-", "trip-facts-")) and not name.endswith(".raw.bin"):
        shutil.copyfile(f"{built}/{name}", f"{output}/{name}")

for kind in ("weekday", "friday", "saturday", "sunday"):
    header, day = read_container(f"{built}/service-day-{kind}.bin")
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        heading, *facts = handle.read().rstrip("\n").split("\n")
    hops_of, first_station = day["trip_hops"].astype(np.int64), day["trip_first_station"].astype(np.int64)
    assert len(facts) == len(hops_of) and not len(day["mismatch_hop"])
    starts = np.r_[0, np.cumsum(hops_of)[:-1]]
    ride, dwell = day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64)
    ride[day["long_ride_hop"]], dwell[day["long_dwell_hop"]] = day["long_ride_seconds"], day["long_dwell_seconds"]
    arrival, flags = day["hop_arrival_station"], day["hop_flags"]
    ticket = day["hop_deutschlandticket"] if "hop_deutschlandticket" in day else np.repeat(day["trip_deutschlandticket"], hops_of)      # Germany: a whole trip counts or not
    rows, counted = {}, collections.Counter()               # {trip: [(number of the piece, its calls)]}
    def rides_of(which):
        return np.add.reduceat(which.astype(np.int64), starts)
    worth_a_look = (hops_of >= 3) & (2 * rides_of(ride <= NO_TIME) > hops_of) | (rides_of(ride == 0) >= CROWD - 1)          # listed() looks closely
    if places.even_pace:
        worth_a_look |= (hops_of >= EVEN_RIDES) & (np.maximum(rides_of(ride == 60), rides_of(ride == 120)) >= EVEN_SHARE * hops_of)
    for trip in np.flatnonzero(worth_a_look & (day["trip_mode"] != RAIL)).tolist():
        begin, now = starts[trip], int(day["trip_start_time"][trip])
        visits, may = [[0, int(first_station[trip]), now, now, "", 0]], [[0, 0, 0]]          # may get on, may get off, ticket of the ride that ends here
        for hop in range(begin, begin + hops_of[trip]):
            if hop > begin:
                now += int(dwell[hop])
                visits[-1][3] = now
            may[-1][0] = int(flags[hop] & 1)
            now += int(ride[hop])
            visits.append([len(visits), int(arrival[hop]), now, now, "", 0])
            may.append([0, int(flags[hop] >> 1 & 1), int(ticket[hop])])
        if listed(places, visits):
            new, done = drive_through(places, visits, {sequence: (get_on, get_off) for sequence, (get_on, get_off, _) in enumerate(may)})
            pieces = collections.defaultdict(list)
            for sequence, station, arrives, leaves, _, piece, *narrower in new:
                get_on, get_off = narrower[0] if narrower else may[sequence][:2]
                pieces[piece].append((station, arrives, leaves, int(get_on), int(get_off), may[sequence][2]))
            rows[trip] = sorted(pieces.items())
            counted[done[0][0]] += 1
            counted["calls left out"] += len(visits) - len({visit[0] for visit in new})
    # every trip as (its hops, its facts); the unchanged ones keep their order, the changed ones follow those from the same station
    old = np.setdiff1d(np.arange(len(hops_of)), list(rows))
    fresh = sorted(((calls[0][0], len(calls), [call[0] for call in calls], calls[0][2], trip, piece, calls) for trip, pieces in rows.items() for piece, calls in pieces), key=lambda entry: entry[:6])
    table = {"hop_arrival_station": arrival.astype(np.int64), "ride": ride, "dwell": dwell, "hop_flags": flags.astype(np.int64), "hop_deutschlandticket": ticket.astype(np.int64)}
    begins, lengths, extra, source = starts[old].tolist(), hops_of[old].tolist(), {name: [] for name in table}, old.tolist()
    first, start_time, names = first_station[old].tolist(), day["trip_start_time"][old].tolist(), [facts[trip] for trip in old]
    position = len(arrival)
    for station, _, _, leaves, trip, piece, calls in fresh:
        pairs = list(zip(calls, calls[1:]))
        extra["hop_arrival_station"] += [b[0] for _, b in pairs]
        extra["ride"] += [b[1] - a[2] for a, b in pairs]
        extra["dwell"] += [0] + [a[2] - a[1] for a, _ in pairs[1:]]
        extra["hop_flags"] += [a[3] + 2 * b[4] for a, b in pairs]
        extra["hop_deutschlandticket"] += [b[5] for _, b in pairs]
        trip_id, rest = facts[trip].split("\t", 1)
        begins.append(position), lengths.append(len(pairs)), source.append(trip), first.append(station), start_time.append(leaves), names.append(f"{trip_id}#{piece + 1}\t{rest}" if piece else facts[trip])
        position += len(pairs)
    table = {name: np.r_[values, np.array(extra[name], dtype=np.int64)] for name, values in table.items()}
    order = np.argsort(np.array(first), kind="stable")
    begins, lengths = np.array(begins)[order], np.array(lengths)[order]
    row = np.repeat(begins - np.r_[0, np.cumsum(lengths)[:-1]], lengths) + np.arange(lengths.sum())
    table = {name: values[row] for name, values in table.items()}
    assert min(values.min() for values in table.values()) >= 0
    long_ride, long_dwell = np.flatnonzero(table["ride"] >= 65535), np.flatnonzero(table["dwell"] >= 65535)
    changed = {"trip_first_station": np.array(first)[order], "trip_start_time": np.array(start_time)[order], "trip_hops": lengths, "hop_arrival_station": table["hop_arrival_station"],
               "hop_ride": np.minimum(table["ride"], 65535), "hop_dwell": np.minimum(table["dwell"], 65535), "hop_flags": table["hop_flags"], "hop_deutschlandticket": table["hop_deutschlandticket"],
               "trip_mode": day["trip_mode"][np.array(source)[order]], "trip_deutschlandticket": day["trip_deutschlandticket"][np.array(source)[order]],
               "long_ride_hop": long_ride, "long_ride_seconds": table["ride"][long_ride], "long_dwell_hop": long_dwell, "long_dwell_seconds": table["dwell"][long_dwell]}
    streams = {name: changed[name].astype(values.dtype) if name in changed else values for name, values in day.items()}
    keep = {name: value for name, value in header.items() if name not in ("content", "compression", "trip_count", "hop_count")}
    write_container(f"{output}/service-day-{kind}.bin", "service-day", streams, True, **keep, trip_count=len(lengths), hop_count=len(row))
    with open(f"{output}/trip-facts-{kind}.tsv.gz", "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", filename="", mtime=0) as handle:
        handle.write("\n".join([heading, *(names[position] for position in order), ""]).encode())
    print(f"{kind}: {len(rows)} trips corrected {dict(counted)}, {len(lengths) - len(hops_of)} more trips")
