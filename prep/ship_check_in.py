"""Ships leave without those who come after the check-in has closed. Puts that into a country's finished files.

  python3 -I prep/ship_check_in.py <country> <built folder> <output folder> [<countries/ship-check-in.json>]

A ship whose check-in closes 30 minutes before it sails leaves 30 minutes earlier in the file, and its first ride is 30 minutes
longer. Arrivals stay to the second, so do trip and station numbers, walks and tiles; the engine needs nothing new. Whoever comes by train, or on foot
from the door, has to be there when the check-in closes, and the wait counts as travel time.
At a stop on the way the ship cannot leave before it has come: there the check-in counts only as far as it lies within the stay.
A ship cannot start before the first second of its day: one at 00:10 with 30 minutes gets only 10. (Moving it into the file of the day before
would give trips new numbers, and finished links would no longer fit.) These are counted and said aloud.

A rule with "type" is for another kind of vehicle ("2" trains) and one with "across" only for boardings on trips that go on to the other side: it names
the stops there (Eurostar: 30 minutes for London, none for a ride that stays on one side of the Channel).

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

KINDS, FERRY = ["weekday", "friday", "saturday", "sunday"], "4"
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
    if not name.startswith(("service-day-", "hops-", "trip-ids-")) and not name.endswith(".raw.bin"):
        shutil.copyfile(f"{built}/{name}", f"{output}/{name}")
found = {operator: {"ships": 0, "stops on the way": 0, "of them cut short by the stay": 0, "starts cut short by midnight": 0} for operator in rules}
for kind in KINDS:
    header, day = read_container(f"{built}/service-day-{kind}.bin")
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        facts = [row.split("\t") for row in handle.read().rstrip("\n").split("\n")[1:]]
    assert len(facts) == header["trip_count"], f"{kind}: the trip facts belong to other files"
    hops_of = day["trip_hops"].astype(np.int64)
    starts = np.r_[0, np.cumsum(hops_of)]
    start_time, ride, dwell = day["trip_start_time"].astype(np.int64), day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64)
    ride[day["long_ride_hop"]], dwell[day["long_dwell_hop"]] = day["long_ride_seconds"], day["long_dwell_seconds"]
    for trip, fact in enumerate(facts):
        if fact[3] not in rules or fact[4] != rules[fact[3]].get("type", FERRY):
            continue
        rule, count = rules[fact[3]], found[fact[3]]
        begin, end = starts[trip], starts[trip + 1]
        far = [names[station] in rule.get("across", []) for station in (day["trip_first_station"][trip], *day["hop_arrival_station"][begin:end])]
        if "across" in rule and len(set(far)) == 1:
            continue
        crosses = [("across" not in rule) or (not far[place]) in far[place + 1:] for place in range(len(far))]             # does the trip go on to the other side after this stop?
        minutes = lambda station, place: 60 * rule.get("at", {}).get(names[station], rule["minutes"]) if crosses[place] else 0
        count["ships"] += 1
        wanted = minutes(day["trip_first_station"][trip], 0)
        early = min(wanted, start_time[trip])
        count["starts cut short by midnight"] += int(early < wanted)
        start_time[trip] -= early
        ride[begin] += early
        for hop in range(begin + 1, end):
            wanted = minutes(day["hop_arrival_station"][hop - 1], hop - begin)
            if not wanted:
                continue
            early = min(wanted, dwell[hop])
            dwell[hop] -= early
            ride[hop] += early
            count["stops on the way"] += 1
            count["of them cut short by the stay"] += int(early < wanted)
    long_ride, long_dwell = np.flatnonzero(ride >= 65535), np.flatnonzero(dwell >= 65535)
    changed = {"trip_start_time": start_time, "hop_ride": np.minimum(ride, 65535), "hop_dwell": np.minimum(dwell, 65535), "long_ride_hop": long_ride,
               "long_ride_seconds": ride[long_ride], "long_dwell_hop": long_dwell, "long_dwell_seconds": dwell[long_dwell]}
    write_container(f"{output}/service-day-{kind}.bin", header["content"], {name: changed[name].astype(values.dtype) if name in changed else values for name, values in day.items()}, True,
                    **{name: value for name, value in header.items() if name not in ("content", "compression", "streams")})
json.dump({"rules": list(rules.values()), "found": found}, open(f"{output}/ship-check-in.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for operator, count in found.items():
    print(f"  {operator}: " + (", ".join(f"{value} {name}" for name, value in count.items()) + ", all four kinds of day" if count["ships"] else "NO SHIP FOUND: does the operator still have this name?"))
