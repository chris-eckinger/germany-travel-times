"""Ships leave without those who come after the check-in has closed. Puts that into a country's finished files.

  python3 -I prep/ship_check_in.py <country> <built folder> <output folder> [<countries/ship-check-in.json>]

A ship whose check-in closes 30 minutes before it sails leaves 30 minutes earlier in the file, and its first ride is 30 minutes
longer. Arrivals stay to the second, so do trip and station numbers, walks and tiles; the engine needs nothing new. Whoever comes by train, or on foot
from the door, has to be there when the check-in closes, and the wait counts as travel time.
At a stop on the way the ship cannot leave before it has come: there the check-in counts only as far as it lies within the stay.
A ship cannot start before the first second of its day: one at 00:10 with 30 minutes gets only 10. (Moving it into the file of the day before
would give trips new numbers, and finished links would no longer fit.) These are counted and said aloud.

Trains across the sea (a rule with "across", the stations beyond it: Eurostar): only boardings for the crossing get the check-in. A train that starts
beyond the sea simply starts earlier, whoever boards it later in the mainland does so without check-in. A train that ends there keeps its mainland
part as it is, and every boarding on the way becomes a direct trip of its own to the end, named <trip_id>#<number>: a stay of four minutes at Lille could not hold 30.
Only then do trip numbers change (the new trips stand behind the others from the same first station).

Run it after the repairs and before the joining, once: the output holds ship-check-in.json, and a folder that has one is refused. With raw files wanted, run
prep/unpack_built.py on the output. An operator of the list without any ship is said aloud.
"""
import gzip
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np

from container import read_container, write_container

KINDS, FERRY, TRAIN = ["weekday", "friday", "saturday", "sunday"], "4", "2"
country, built, output = sys.argv[1:4]
settings_file = sys.argv[4] if len(sys.argv) > 4 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "countries", "ship-check-in.json")
rules = {rule["operator"]: rule for rule in json.load(open(settings_file, encoding="utf-8")).get(country, [])}
assert not os.path.exists(f"{built}/ship-check-in.json"), "the check-in is in these files already"
assert os.path.realpath(built) != os.path.realpath(output), "the output needs a folder of its own"
_, stations = read_container(f"{built}/stations.bin")
text, offsets = stations["names_utf8"].tobytes(), stations["name_offsets"].tolist()
names = [text[start:end].decode() for start, end in zip(offsets[:-1], offsets[1:])]
for rule in rules.values():
    unknown = (set(rule.get("at", {})) | set(rule.get("across", []))) - set(names)
    assert not unknown, f"{rule['operator']}: no stop called {unknown}"

os.makedirs(output, exist_ok=True)
for name in os.listdir(built):
    if not name.startswith(("service-day-", "hops-", "trip-ids-", "trip-facts-")) and not name.endswith(".raw.bin"):
        shutil.copyfile(f"{built}/{name}", f"{output}/{name}")
found = {operator: {"ships": 0, "stops on the way": 0, "of them cut short by the stay": 0, "starts cut short by midnight": 0} for operator in rules}
for kind in KINDS:
    header, day = read_container(f"{built}/service-day-{kind}.bin")
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        heading, *lines = handle.read().rstrip("\n").split("\n")
    facts = [row.split("\t") for row in lines]
    assert len(facts) == header["trip_count"], f"{kind}: the trip facts belong to other files"
    hops_of = day["trip_hops"].astype(np.int64)
    starts = np.r_[0, np.cumsum(hops_of)]
    start_time, ride, dwell = day["trip_start_time"].astype(np.int64), day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64)
    ride[day["long_ride_hop"]], dwell[day["long_dwell_hop"]] = day["long_ride_seconds"], day["long_dwell_seconds"]
    split = []                           # trains to a station beyond the sea with several boardings
    for trip, fact in enumerate(facts):
        if fact[3] not in rules or fact[4] != (TRAIN if "across" in rules[fact[3]] else FERRY):
            continue
        rule, count = rules[fact[3]], found[fact[3]]
        seconds = lambda station: 60 * rule.get("at", {}).get(names[station], rule["minutes"])
        begin, end = starts[trip], starts[trip + 1]
        if "across" in rule:
            calls = [day["trip_first_station"][trip], *day["hop_arrival_station"][begin:end]]
            beyond = [names[station] in rule["across"] for station in calls]
            if all(beyond) or not any(beyond):
                continue
            assert beyond in ([True] + [False] * (len(calls) - 1), [False] * (len(calls) - 1) + [True]), f"{fact[0]}: one stop beyond the sea, at an end, was expected"
            if beyond[-1] and len(calls) > 2:
                count["trains with a boarding on the way"] = count.get("trains with a boarding on the way", 0) + 1
                split.append((trip, seconds))
                count["ships"] += 1
                continue
        count["ships"] += 1
        wanted = seconds(day["trip_first_station"][trip])
        early = min(wanted, start_time[trip])
        count["starts cut short by midnight"] += int(early < wanted)
        start_time[trip] -= early
        ride[begin] += early
        for hop in range(begin + 1, begin if "across" in rule else end):
            wanted = seconds(day["hop_arrival_station"][hop - 1])
            early = min(wanted, dwell[hop])
            dwell[hop] -= early
            ride[hop] += early
            count["stops on the way"] += 1
            count["of them cut short by the stay"] += int(early < wanted)
    # every trip as (first station, start, where its hops lie, facts); the new ones follow at the end of the table
    first, begins, starts_at = day["trip_first_station"].astype(np.int64).tolist(), starts[:-1].tolist(), start_time.tolist()
    lengths, source, new_hops = hops_of.tolist(), list(range(len(lines))), []
    per_hop = [name for name in day if name.startswith("hop_") and len(day[name]) == len(ride)]
    for trip, seconds in split:
        begin, end, now = starts[trip], starts[trip + 1], int(start_time[trip])
        arrives = int(now + ride[begin:end].sum() + dwell[begin + 1:end].sum())
        for number, hop in enumerate(range(begin, end)):                 # the boarding before this ride
            station = int(first[trip] if hop == begin else day["hop_arrival_station"][hop - 1])
            now += int(dwell[hop]) if hop > begin else 0
            if day["hop_flags"][hop] & 1:
                early = min(seconds(station), now)
                first.append(station), starts_at.append(now - early), begins.append(len(ride) + len(new_hops)), lengths.append(1), source.append(trip)
                lines.append(lines[trip].replace("\t", f"#{number + 1}\t", 1))
                new_hops.append((hop, end - 1, arrives - now + early))
            now += int(ride[hop])
        lengths[trip] -= 1                                               # the mainland part
    table = {name: day[name] for name in per_hop} | {"hop_ride": ride, "hop_dwell": dwell}
    if new_hops:
        boards, last, rides = (np.array(column) for column in zip(*new_hops))
        for name, values in table.items():
            added = rides if name == "hop_ride" else np.zeros(len(rides), np.int64) if name == "hop_dwell" else values[last]
            if name == "hop_flags":
                added = values[boards] & 1 | values[last] & 2
            table[name] = np.r_[values, added]
    order = np.argsort(np.array(first), kind="stable")
    begins, lengths, source = np.array(begins)[order], np.array(lengths)[order], np.array(source)[order]
    row = np.repeat(begins - np.r_[0, np.cumsum(lengths)[:-1]], lengths) + np.arange(lengths.sum())
    assert not split or not len(day["mismatch_hop"])
    table = {name: values[row] for name, values in table.items()}
    ride, dwell = table["hop_ride"], table["hop_dwell"]
    long_ride, long_dwell = np.flatnonzero(ride >= 65535), np.flatnonzero(dwell >= 65535)
    changed = table | {name: values[source] for name, values in day.items() if name.startswith("trip_") and len(values) == len(facts)} | {
               "trip_first_station": np.array(first)[order], "trip_start_time": np.array(starts_at)[order], "trip_hops": lengths,
               "hop_ride": np.minimum(ride, 65535), "hop_dwell": np.minimum(dwell, 65535), "long_ride_hop": long_ride,
               "long_ride_seconds": ride[long_ride], "long_dwell_hop": long_dwell, "long_dwell_seconds": dwell[long_dwell]}
    write_container(f"{output}/service-day-{kind}.bin", header["content"], {name: changed[name].astype(values.dtype) if name in changed else values for name, values in day.items()}, True,
                    **{name: value for name, value in header.items() if name not in ("content", "compression", "streams", "trip_count", "hop_count")}, trip_count=len(lengths), hop_count=len(row))
    if split:
        with open(f"{output}/trip-facts-{kind}.tsv.gz", "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", filename="", mtime=0) as handle:
            handle.write("\n".join([heading, *(lines[position] for position in order), ""]).encode())
    else:
        shutil.copyfile(f"{built}/trip-facts-{kind}.tsv.gz", f"{output}/trip-facts-{kind}.tsv.gz")
json.dump({"rules": list(rules.values()), "found": found}, open(f"{output}/ship-check-in.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for operator, count in found.items():
    print(f"  {operator}: " + (", ".join(f"{value} {name}" for name, value in count.items()) + ", all four kinds of day" if count["ships"] else "NO SHIP OR TRAIN FOUND: does the operator still have this name?"))
