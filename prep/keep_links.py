"""Service days that only got trips at the end: proves that the old ones are untouched, then writes the new file names into the links and groups built for the old days.

  python3 -I prep/keep_links.py <country> <old built folder> <new built folder> [<folder with links and groups> ...] [--write]

A link or a group names each trip of a country by its number, and the service days it was built for by the name of their files (built-for.json). Trips behind the last number change
no number, so the link still fits, but the names differ and the page would switch it off. This program
1. compares every value of every old trip, the lists of single hops, the header and stations.bin with station-ids.txt byte for byte, and stops at the first difference;
2. looks in the folders (default: country-data) for every built-for.json, group.json and set.json that names the country (for Germany also those of the older form without a country's name);
3. stops if one of them was built for days other than the old ones;
4. writes the new names, only with --write. Nothing is written if 1 or 3 fails anywhere. Files that name the new days already stay.
Changes of the lines inside a country (more ways to travel) do not reach the trips a link holds: those hold what crosses the border and stay as they are.
"""
import glob
import gzip
import hashlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np

from container import read_container

KINDS = ["weekday", "friday", "saturday", "sunday"]
PER_TRIP = {"trip_first_station", "trip_start_time", "trip_hops", "trip_mode", "trip_deutschlandticket"}
PER_HOP = {"hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"}
APART = {"mismatch_hop": "mismatch_station", "long_ride_hop": "long_ride_seconds", "long_dwell_hop": "long_dwell_seconds"}
arguments = [argument for argument in sys.argv[1:] if argument != "--write"]
country, old, new, *folders = arguments
folders = folders or ["country-data"]


def content_hash(path):
    with open(path, "rb") as handle:
        return hashlib.sha256(handle.read()).hexdigest()[:10]


def refuse(why):
    sys.exit(f"REFUSED, nothing written: {why}")


for name in ("stations.bin", "station-ids.txt"):
    if open(f"{old}/{name}", "rb").read() != open(f"{new}/{name}", "rb").read():
        refuse(f"{name} differs")
for kind in KINDS:
    (header, a), (header_2, b) = (read_container(f"{folder}/service-day-{kind}.bin") for folder in (old, new))
    if set(a) != set(b) or not PER_TRIP | PER_HOP | set(APART) | set(APART.values()) >= set(a):
        refuse(f"{kind}: streams this program does not know: {sorted(set(a) ^ set(b) or set(a))}")
    if {key: value for key, value in header.items() if key not in ("trip_count", "hop_count", "streams")} != {key: value for key, value in header_2.items() if key not in ("trip_count", "hop_count", "streams")}:
        refuse(f"{kind}: the headers differ")
    trips, hops = len(a["trip_hops"]), len(a["hop_ride"])
    if hops != int(a["trip_hops"].astype(np.int64).sum()) or len(b["hop_ride"]) != int(b["trip_hops"].astype(np.int64).sum()):
        refuse(f"{kind}: hops and trips do not fit")
    for name in a:
        if name in PER_TRIP or name in PER_HOP:
            limit = trips if name in PER_TRIP else hops
            fine = len(b[name]) >= limit and a[name].dtype == b[name].dtype and np.array_equal(a[name], b[name][:limit])
        else:
            hop = name if name in APART else next(key for key, value in APART.items() if value == name)
            old_ones = b[hop] < hops
            fine = np.array_equal(a[name], b[name][old_ones])
        if not fine:
            refuse(f"{kind}: {name} of an old trip differs")
    facts, facts_2 = (gzip.open(f"{folder}/trip-facts-{kind}.tsv.gz", "rb").read() for folder in (old, new))
    if not facts_2.startswith(facts) or facts_2.count(b"\n") != len(b["trip_hops"]) + 1:
        refuse(f"{kind}: the facts of the trips differ")
    print(f"{kind}: {trips:,} old trips with {hops:,} hops identical, {len(b['trip_hops']) - trips:,} trips behind them")

before, after = ({kind: content_hash(f"{folder}/service-day-{kind}.bin") for kind in KINDS} for folder in (old, new))
names = lambda value: {kind: value.get(kind) for kind in KINDS}


def form(value, hashes):
    """The value of "days" for these hashes in the form a file uses: the bare hash, or the name of the published file."""
    return {kind: hashes[kind] if value[kind] and "/" not in value[kind] else f"data/service-day-{kind}.{hashes[kind]}.bin" for kind in KINDS}


changes = []
for path in sorted({path for folder in folders for name in ("built-for.json", "group.json", "set.json") for path in glob.glob(f"{folder}/**/{name}", recursive=True)}):
    whole = json.load(open(path, encoding="utf-8"))
    built_for = whole if path.endswith("built-for.json") else whole.get("built_for") or {}
    entry = built_for if country == "germany" and set(built_for) == {"stations", "days"} else built_for.get(country) if country in built_for else None
    if not isinstance(entry, dict) or "days" not in entry:
        continue
    if names(entry["days"]) == form(entry["days"], after):
        print(f"names the new days already: {path}")
    elif names(entry["days"]) == form(entry["days"], before):
        entry["days"].update(form(entry["days"], after))
        changes.append((path, whole))
    else:
        refuse(f"{path} was built for other days of {country}: {entry['days']}")
for path, whole in changes:
    if "--write" in sys.argv:
        with open(path, "w", encoding="utf-8") as handle:
            json.dump(whole, handle, indent=1, ensure_ascii=False)
    print(("new names written: " if "--write" in sys.argv else "would write the new names: ") + path)
