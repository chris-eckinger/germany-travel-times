"""Lines on demand, named in countries/<country>-drivable.json, get times that can be driven, on a country's finished days: the way at LISTED_DRIVES_KMH in straight lines,
never earlier than before (rule 4 of wrong_places.py, for lines that its general conditions let through).

  python3 -I prep/drivable_lines.py <country> [<built folder>]                    (from the repository folder; default country-data/<country>/built)

Only the times inside the trips change. Stations, number, order, start and permissions of all trips stay, no trip is split; so links, groups, tickets and walks stay valid.
Links store which days they were made for: every country-data/*/link-*/built-for.json that names a day's fingerprint from before gets the new one, no other.
The program stops, changing nothing, if a link replaces one of the changed trips. It leaves <built folder>/drivable-lines.json with the fingerprints before and after,
so it can be run again when more links have come: the days then stay as they are. Run it last, after everything that changes the days; after a new build it
works anew by itself. checks/links_fit.py fails when this step is missing.
"spread" in the settings: trips with a time between two full minutes, which only the spreading makes. "whole": every trip above LISTED_KMH.
"""
import glob
import gzip
import json
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from container import content_hash, read_container, write_container
from wrong_places import LISTED_DRIVES_KMH, LISTED_KMH

KINDS = ("weekday", "friday", "saturday", "sunday")
country = sys.argv[1]
built = sys.argv[2] if len(sys.argv) > 2 else f"country-data/{country}/built"
settings, record_path = json.load(open(f"countries/{country}-drivable.json", encoding="utf-8")), f"{built}/drivable-lines.json"
record = json.load(open(record_path)) if os.path.exists(record_path) else {}
stations = read_container(f"{built}/stations.bin")[1]
latitude, longitude = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7
day_path = lambda kind: f"{built}/service-day-{kind}.bin"
links = sorted(glob.glob("country-data/*/link-*/built-for.json")) if os.path.abspath(built) == os.path.abspath(f"country-data/{country}/built") else []


def kilometres(a, b):
    return 111.195 * math.hypot(latitude[a] - latitude[b], (longitude[a] - longitude[b]) * math.cos(math.radians(latitude[a])))


def repaired(kind):
    header, day = read_container(day_path(kind))
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        lines = ["/".join(row.split("\t")[1:4:2]) for row in handle.read().rstrip("\n").split("\n")[1:]]
    assert len(lines) == len(day["trip_hops"]) and not len(day["mismatch_hop"])
    begins, ride, changed, found, slowest = np.r_[0, np.cumsum(day["trip_hops"].astype(np.int64))], day["hop_ride"].copy(), [], {}, {}
    for trip, line in enumerate(lines):
        if line not in settings["spread"] and line not in settings["whole"]:
            continue
        hops = range(begins[trip], begins[trip + 1])
        rides, waits = day["hop_ride"][hops.start:hops.stop].astype(int).tolist(), day["hop_dwell"][hops.start:hops.stop].astype(int).tolist()     # a wait lies before its ride
        assert max(rides + waits) < 65535
        stops = [int(day["trip_first_station"][trip]), *day["hop_arrival_station"][hops.start:hops.stop].tolist()]
        ways, start, clock, arrives, leaves = [kilometres(a, b) for a, b in zip(stops, stops[1:])], int(day["trip_start_time"][trip]), 0, [], []
        for wait, seconds in zip(waits, rides):
            leaves.append(clock + wait)
            clock += wait + seconds
            arrives.append(clock)
        if not (any((start + second) % 60 for second in arrives) if line in settings["spread"] else sum(ways) * 3600 > clock * LISTED_KMH):
            continue
        now, left, new = leaves[0], leaves[0], []                  # now: to the second; left: as written
        for number, way in enumerate(ways):
            now += way / LISTED_DRIVES_KMH * 3600
            arrive = math.ceil((start + now) / 60 - 1e-6) * 60 - start if now > arrives[number] else arrives[number]
            now = max(now, arrives[number])
            new.append(arrive - left)
            if number + 1 < len(ways):
                now, left = max(now, leaves[number + 1]), max(arrive, leaves[number + 1])
                assert left == arrive or waits[number + 1], "a wait where there was none"
                assert not waits[number + 1], "a trip with a wait on the way: not foreseen"
        assert min(new) >= 0
        if max(np.cumsum(new) - np.cumsum(rides)) <= 60:            # drivable already; only the rounding to minutes would move it again
            continue
        ride[hops.start:hops.stop] = new
        changed.append(trip)
        found.setdefault(line, []).append((round(sum(ways)), clock // 60, sum(new) // 60))
    return header, day, ride, changed, found


def made_for(path):
    """{kind: fingerprint of this country's day a link was made for}, empty for a link without this country."""
    built_for = json.load(open(path, encoding="utf-8"))
    own = built_for if "stations" in built_for and path.split("/link-")[1].split("/")[0] == country else built_for.get(country)
    return {kind: name.split(".")[1] if "." in name else name for kind, name in own["days"].items()} if own else {}


results, faults = {}, []
for kind in KINDS:
    if record.get(kind, {}).get("after") != content_hash(day_path(kind)):
        results[kind] = repaired(kind)
for path in links:
    folder = os.path.dirname(path)
    sides = {folder.split("/link-")[1]: "first", folder.split("/")[1]: "second"}
    stands = made_for(path)
    for kind, (_, _, _, changed, _) in results.items():
        if stands and stands[kind] == content_hash(day_path(kind)):                  # a link made for other days numbers other trips
            link = read_container(f"{folder}/link-{kind}.bin")[1]
            for name in (f"replaced_{sides[country]}", f"uncovered_{sides[country]}_trip"):
                if name in link and len(np.intersect1d(link[name], changed)):
                    faults.append(f"{folder} {kind}: {name} has {np.intersect1d(link[name], changed).tolist()[:5]}")
if faults:
    sys.exit("nothing changed, a link holds trips of these lines:\n" + "\n".join(faults))
for kind, (header, day, ride, changed, found) in results.items():
    before = content_hash(day_path(kind))
    if changed:
        write_container(day_path(kind), "service-day", {**day, "hop_ride": ride.astype(day["hop_ride"].dtype)}, bool(header["compression"]),
                        **{name: value for name, value in header.items() if name not in ("content", "compression")})
    record[kind] = {"before": before, "after": content_hash(day_path(kind)), "trips": len(changed)}
    print(f"{kind}: {len(changed)} trips, {before} -> {record[kind]['after']}")
    for line, trips in sorted(found.items()):
        print(f"  {line}: {len(trips)} trips, e.g. {trips[0][0]} km in {trips[0][2]} instead of {trips[0][1]} minutes")
with open(record_path, "w") as handle:
    handle.write(json.dumps(record, indent=1) + "\n")
renamed, strange = 0, []
for path in links:
    text = new = open(path, encoding="utf-8").read()
    for kind, stands in made_for(path).items():
        if stands == record[kind]["before"]:
            new = new.replace(stands, record[kind]["after"])
        elif stands != record[kind]["after"]:
            strange.append(f"{path}: {kind} was made for {stands}")
    if new != text:
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(new)
        renamed += 1
print(f"{renamed} links renamed")
if strange:
    sys.exit("made for other days, left as they are:\n" + "\n".join(strange))
