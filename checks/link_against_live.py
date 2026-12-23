"""A finished link beside the one that is live: did stations, joined trips or walks get lost? Last line of link_pair.sh.

  python3 -I checks/link_against_live.py <first> <second> [<link folder>]
  python3 -I checks/link_against_live.py write <docs/data/countries>            writes countries/live-links.json anew after a publish

Exit code 0 always: a loss can have a reason, but it needs one.
"""
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "prep"))
from container import read_container

LIVE = os.path.join(HERE, "..", "countries", "live-links.json")
COUNTED = {"stations in common": ("stations", "same_first"), "joined trips weekday": ("weekday", "trip_hops"), "joined trips saturday": ("saturday", "trip_hops"), "footpaths": ("footpaths", "source"),
           "walks from tiles": ("tiles", "access_seconds"), "ticket walks coarse": ("ticket-coarse", "access_seconds"), "ticket walks fine": ("ticket-fine", "access_seconds")}
LOSS = 0.9


def numbers(path_of):
    return {name: len(read_container(path_of(file))[1][stream]) if path_of(file) else 0 for name, (file, stream) in COUNTED.items()}


if sys.argv[1] == "write":
    folder, found = sys.argv[2], {}
    for path in sorted(glob.glob(f"{folder}/*-stations.*")):
        pair = re.sub(r"-stations\..*", "", os.path.basename(path))
        if glob.glob(f"{folder}/{pair}-footpaths.*") and "same_first" in read_container(path)[1]:
            found[pair] = numbers(lambda file: next(iter(glob.glob(f"{folder}/{pair}-{file}.*")), None))
    json.dump(found, open(LIVE, "w"), indent=1)
    print(f"{len(found)} pairs")
    sys.exit()
first, second = sys.argv[1:3]
folder = sys.argv[3] if len(sys.argv) > 3 else f"country-data/{second}/link-{first}"
new, live = numbers(lambda file: f"{folder}/link-{file}.bin" if os.path.exists(f"{folder}/link-{file}.bin") else None), json.load(open(LIVE)).get(f"{first}-{second}")
if live is None:
    print("not live yet, nothing to compare:", ", ".join(f"{name} {value:,}" for name, value in new.items()))
    sys.exit()
print("live -> new:", ", ".join(f"{name} {live[name]:,} -> {new[name]:,}" for name in new))
lost = [name for name in new if new[name] < LOSS * live[name]]
print(f"LESS THAN LIVE, needs a reason: {', '.join(lost)}" if lost else "nothing got lost against the live link")
