"""Joins the timetables of several countries on its own and compares the result with what web/countries.js makes of them.

  python3 -I checks/countries_join.py <file of countries_join.mjs> <kind of day> all|deutschlandticket

The hops come from hops-<kind>.bin of each country (written before any packing), the joined trips from the link files.
Compared are all hops one can board or leave: stations, times, flags, and which of them belong to one trip.
"""
import json
import os
import sys

REPOSITORY = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))
import numpy as np

from container import read_container

page_file, kind, ticket_mode = sys.argv[1:4]
about, data = json.load(open(page_file + ".json")), os.path.join(REPOSITORY, "data")
only_ticket = ticket_mode == "deutschlandticket"
built = lambda country: f"{data}/built/native" if country == "germany" else f"{data}/{country}/built"
offsets = {"germany": 0, **{part["key"]: part["offset"] for part in about["parts"]}}
canonical = np.arange(max(part["offset"] + part["stationCount"] for part in about["parts"]))
links = []
for first, second in about["links"]:
    folder = f"{data}/{second}/link-{first}"
    same = read_container(f"{folder}/link-stations.bin")[1]
    own = same["same_second"] + offsets[second]
    fresh = canonical[own] == own
    canonical[own[fresh]] = canonical[same["same_first"][fresh] + offsets[first]]
    links.append((first, second, read_container(f"{folder}/link-{kind}.bin")[1]))
number = lambda link, codes: canonical[np.where(codes >= 0, codes + offsets[link[0]], offsets[link[1]] - codes - 1)]

pieces, trips_before = [], 0
for country, offset in offsets.items():
    hops = np.fromfile(f"{built(country)}/hops-{kind}.bin", dtype="<i4", offset=32).reshape(-1, 6)
    trip_count = int(hops[-1, 4]) + 1
    gone = np.zeros(trip_count, dtype=bool)
    keep = hops[:, 5] > 0
    streams = read_container(f"{built(country)}/service-day-{kind}.raw.bin")[1]
    if only_ticket:
        keep &= streams["hop_deutschlandticket"] > 0 if "hop_deutschlandticket" in streams else streams["trip_deutschlandticket"][hops[:, 4]] > 0
    for link in links:
        for side, name in ((0, "replaced_first"), (1, "replaced_second")):
            if link[side] == country:
                gone[link[2][name]] = True
        if link[0] == country and only_ticket:
            first_hop = np.r_[0, np.cumsum(np.bincount(hops[:, 4], minlength=trip_count))[:-1]]
            keep[first_hop[link[2]["uncovered_first_trip"]] + link[2]["uncovered_first_hop"]] = False
    hops = hops[keep & ~gone[hops[:, 4]]]
    pieces.append(np.column_stack([hops[:, 4] + trips_before, canonical[hops[:, 0] + offset], canonical[hops[:, 1] + offset], hops[:, 2], hops[:, 3], hops[:, 5]]).astype("<i4"))
    trips_before += trip_count
for link in links:
    streams, rows, hop, changes = link[2], [], 0, {}
    changes = dict(zip(streams["mismatch_hop"].tolist(), streams["mismatch_station"].tolist()))
    for trip, count in enumerate(streams["trip_hops"].tolist()):
        station, clock = int(streams["trip_first_station"][trip]), int(streams["trip_start_time"][trip])
        for step in range(count):
            clock += int(streams["hop_dwell"][hop]) if step else 0
            station = changes.get(hop, station)
            arrival, target = clock + int(streams["hop_ride"][hop]), int(streams["hop_arrival_station"][hop])
            if streams["hop_flags"][hop] and (not only_ticket or streams["hop_deutschlandticket"][hop]):
                rows.append((trip + trips_before, station, target, clock, arrival, int(streams["hop_flags"][hop])))
            station, clock, hop = target, arrival, hop + 1
    rows = np.array(rows, dtype=np.int64).reshape(-1, 6)
    rows[:, 1], rows[:, 2] = number(link, rows[:, 1]), number(link, rows[:, 2])
    pieces.append(rows.astype("<i4"))
    trips_before += len(streams["trip_hops"])
own = np.concatenate(pieces)
page = np.fromfile(page_file, dtype="<i4").reshape(-1, 6)
print(f"{kind}, {ticket_mode}: {len(own):,} usable hops here, {len(page):,} in the page, {trips_before:,} trips here, {about['trips']:,} in the page")
if own.shape != page.shape or trips_before != about["trips"] or not np.array_equal(own, page):
    sys.exit("DIFFERENT")
print("identical, hop by hop")
