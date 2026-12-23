"""Adds a small timetable written by hand (lines the country's file lacks, from the operators' own pages) to a country's finished files.

  python3 -I prep/add_own_timetable.py <built folder> <countries/<country>-own-timetable.json> <output folder>

"stations" gives the new stops with their places; a stop not named there has to be in the country already, under exactly that name. "calls" are a
trip's stops with the minutes after its start, "leaves" the starts. Nothing is renumbered: new stops and trips stand behind the last ones, so links to
neighbours need only the new hashes in built-for.json. None of these trips has the Deutschlandticket. Run it before the walks: they have to
know the new stops. An operator that has trips already stops the script, so it cannot be run twice.
The check-in of ships: the times here are the operator's. Where <built folder> had prep/ship_check_in.py already (it holds ship-check-in.json), the rules of
countries/ship-check-in.json for these operators are applied here, as that step would do; else that step does it afterwards.
"assumed" says which part of a line's times the operator does not publish.
With raw files or hops wanted, run prep/unpack_built.py on the output.
"""
import gzip
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np

from change_scheme import row_of
from container import read_container, write_container

KINDS = ["weekday", "friday", "saturday", "sunday"]
KILOMETRES_PER_HOUR = 90                      # nothing on a small island is faster; more is a slip in the file
built, own_file, output = sys.argv[1:4]
assert os.path.realpath(built) != os.path.realpath(output), "the output needs a folder of its own"
own = json.load(open(own_file, encoding="utf-8"))
check_in = {}
if os.path.exists(f"{built}/ship-check-in.json"):
    every = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "countries", "ship-check-in.json"), encoding="utf-8"))
    check_in = {rule["operator"]: rule for rule in every.get(own["country"], []) if rule["operator"] in {line["operator"] for line in own["lines"]}}
    assert not any(set(rule) & {"at", "across", "type"} for rule in check_in.values()), "only one check-in for a whole operator is known here"
found = {operator: {"ships": 0, "stops on the way": 0, "of them cut short by the stay": 0, "starts cut short by midnight": 0} for operator in check_in}
header, stations = read_container(f"{built}/stations.bin")
text, offsets = stations["names_utf8"].tobytes(), stations["name_offsets"].tolist()
names = [text[start:end].decode() for start, end in zip(offsets[:-1], offsets[1:])]
old_count = len(names)
used = {stop for line in own["lines"] for trip in line["trips"] for stop, _ in trip["calls"]}
number = {}
for stop in sorted(used - set(own["stations"])):
    assert names.count(stop) == 1, f"{stop}: {names.count(stop)} stations have this name"
    number[stop] = names.index(stop)
assert set(own["stations"]) <= used and not set(own["stations"]) & set(names), "a new stop that no trip uses, or that is there already"
for stop in own["stations"]:
    number[stop] = len(names)
    names.append(stop)
new = list(own["stations"].values())
latitude, longitude = (np.r_[stations[stream], np.array([round(place[axis] * 1e7) for place in new], dtype="<i4")].astype("<i4") for axis, stream in enumerate(("latitude_e7", "longitude_e7")))
served = np.r_[stations["served_days"], np.zeros(len(new), dtype="<u1")].astype("<u1")
rows = stations["change_rows"].reshape(-1, 4).tolist()
plain = rows.index(list(row_of(0, 0)))


def metres(a, b):
    return np.hypot(latitude[a] - latitude[b], (longitude[a] - longitude[b]) * np.cos(np.radians(latitude[a] / 1e7))) / 1e7 * 111195


os.makedirs(output, exist_ok=True)
for name in os.listdir(built):
    if not name.endswith(".raw.bin") and not name.startswith("hops-"):
        shutil.copyfile(f"{built}/{name}", f"{output}/{name}")
for bit, kind in enumerate(KINDS):
    first, start, hops, arrival, ride, dwell, facts = [], [], [], [], [], [], []
    for line in own["lines"]:
        for pattern in line["trips"]:
            if kind not in pattern["days"]:
                continue
            stops, minutes = [number[stop] for stop, _ in pattern["calls"]], [minute for _, minute in pattern["calls"]]
            for a, b, leaves, arrives in zip(stops, stops[1:], minutes, minutes[1:]):
                assert arrives > leaves and metres(a, b) / 1000 <= KILOMETRES_PER_HOUR * (arrives - leaves + 1) / 60, f"{names[a]} to {names[b]} in {arrives - leaves} minutes"
            served[stops] |= 1 << bit
            assert len(set(pattern["leaves"])) == len(pattern["leaves"])
            for clock in pattern["leaves"]:
                leaves = int(clock[:2]) * 3600 + int(clock[3:]) * 60
                early = 0
                if line["operator"] in check_in:
                    assert len(stops) == 2 and line["type"] == 4
                    early = min(check_in[line["operator"]]["minutes"] * 60, leaves)
                    found[line["operator"]]["ships"] += 1
                    found[line["operator"]]["starts cut short by midnight"] += early < check_in[line["operator"]]["minutes"] * 60
                first.append(stops[0])
                start.append(leaves - early)
                hops.append(len(stops) - 1)
                arrival += stops[1:]
                ride += [(b - a) * 60 + (early if at == 0 else 0) for at, (a, b) in enumerate(zip(minutes, minutes[1:]))]
                dwell += [0] * (len(stops) - 1)
                facts.append(f"own-{kind}-{len(facts) + 1}\t{line['line']}\t\t{line['operator']}\t{line['type']}\t{line['type']}")
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        lines = handle.read().rstrip("\n").split("\n")
    there = {line.split("\t")[3] for line in lines[1:]} & {line["operator"] for line in own["lines"]}
    assert not there, f"has trips already: {there}"
    day_header, day = read_container(f"{built}/service-day-{kind}.bin")
    assert len(lines) - 1 == day_header["trip_count"]
    more = {"trip_first_station": first, "trip_start_time": start, "trip_hops": hops, "hop_arrival_station": arrival, "hop_ride": ride, "hop_dwell": dwell, "hop_flags": [3] * len(ride),
            "trip_deutschlandticket": [0] * len(first), "trip_mode": [0] * len(first), "hop_deutschlandticket": [0] * len(ride)}
    grown = {name: np.r_[values, np.array(more[name], dtype=values.dtype)].astype(values.dtype) if name in more else values for name, values in day.items()}
    assert len({len(grown[name]) for name in grown if name.startswith("trip_")}) == len({len(grown[name]) for name in ("hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags", "hop_deutschlandticket")}) == 1
    write_container(f"{output}/service-day-{kind}.bin", "service-day", grown, True, **{name: day_header[name] for name in ("service_date", "fill_date", "train_date")},
                    station_count=len(names), trip_count=day_header["trip_count"] + len(first), hop_count=day_header["hop_count"] + len(ride))
    with open(f"{output}/trip-facts-{kind}.tsv.gz", "wb") as target, gzip.GzipFile(fileobj=target, mode="wb", mtime=0, filename="") as handle:
        handle.write(("\n".join(lines + facts) + "\n").encode())
    print(f"{kind}: {len(first):,} trips and {len(ride):,} hops added behind {day_header['trip_count']:,} trips")
encoded = [name.encode() for name in names]
write_container(f"{output}/stations.bin", "stations", {**stations, "latitude_e7": latitude, "longitude_e7": longitude, "served_days": served,
    "train_station": np.r_[stations["train_station"], np.zeros(len(new), dtype="<u1")].astype("<u1"), "change_row": np.r_[stations["change_row"], np.full(len(new), plain)].astype(stations["change_row"].dtype),
    "name_offsets": np.r_[0, np.cumsum([len(name) for name in encoded])].astype("<u4"), "names_utf8": np.frombuffer(b"".join(encoded), dtype="<u1")}, True, station_count=len(names))
if os.path.exists(f"{built}/station-ids.txt"):
    ids = open(f"{built}/station-ids.txt", encoding="utf-8").read().split("\n")[:old_count]
    with open(f"{output}/station-ids.txt", "w", encoding="utf-8") as handle:
        handle.write("\n".join([*ids, *(f"own:{name}" for name in own["stations"])]) + "\n")
print(f"stations: {len(new):,} new ones from number {old_count:,} on")
if check_in:
    done = json.load(open(f"{built}/ship-check-in.json", encoding="utf-8"))
    done["rules"] += check_in.values()
    done["found"].update(found)
    json.dump(done, open(f"{output}/ship-check-in.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"check-in: {found}")
