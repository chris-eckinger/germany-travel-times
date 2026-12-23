"""Every link and every additional set in country-data must have been made for the files that lie there now; otherwise its numbers mean other stops, trips or tiles.

  python3 -I checks/links_fit.py        (from the repository folder; reads only)

Links with Germany name only Germany's files. For their other side the highest number of a trip replaced is compared with the number of trips there.
"""
import glob
import hashlib
import json
import os
import subprocess
import sys
import tempfile

sys.path.insert(0, "prep")
from container import content_hash, read_container

KINDS = ["weekday", "friday", "saturday", "sunday"]
wrong, known = 0, {}


def state(country):
    if country not in known:
        built = f"country-data/{country}/built"
        with tempfile.TemporaryDirectory() as folder:
            subprocess.run([sys.executable, "-I", "prep/unpack_built.py", built, folder], check=True, stdout=subprocess.DEVNULL)
            stations = hashlib.sha256(open(f"{folder}/stations.raw.bin", "rb").read()).hexdigest()
        known[country] = {"stations": stations, "days": {kind: content_hash(f"{built}/service-day-{kind}.bin") for kind in KINDS}}
    return known[country]


for path in sorted(glob.glob("country-data/*/link-*/built-for.json")):
    folder = os.path.dirname(path)
    second, first = folder.split("/")[1], folder.split("/link-")[1]
    built_for = json.load(open(path))
    if "set_stations" in built_for:                 # a set that belongs to all countries: country-data/set-flixbus/link-<country>
        now = {"first_stations": content_hash(f"country-data/{first}/built/stations.bin"), "set_stations": content_hash(f"country-data/{second}/stations.bin"),
               "tiles": {os.path.basename(file): content_hash(file) for file in sorted(glob.glob(f"country-data/{first}/tiles/[cs]*-*.bin"))}}
        faults = [part for part in now if built_for[part] != now[part]]
        wrong += bool(faults)
        print(f"{first} - {second}:", "made for other " + ", ".join(faults) if faults else "fits")
        continue
    if "stations" in built_for:
        built_for = {"germany": {"stations": built_for["stations"], "days": {kind: name.split(".")[1] for kind, name in built_for["days"].items()}}}
    faults = [f"{country}: {part}" for country, files in built_for.items() for part in ("stations", "days") if files[part] != state(country)[part]]
    for kind in KINDS:
        link = read_container(f"{folder}/link-{kind}.bin")[1]
        for country, name in ((first, "replaced_first"), (second, "replaced_second")):
            trips = read_container(f"country-data/{country}/built/service-day-{kind}.bin")[0]["trip_count"]
            if len(link[name]) and int(link[name].max()) >= trips:
                faults.append(f"{country} {kind}: trip {int(link[name].max())} of {trips}")
    wrong += bool(faults)
    print(f"{first} - {second}:", "; ".join(faults) or "fits")
for path in sorted(glob.glob("country-data/*/set-*/set.json")):
    country, described = path.split("/")[1], json.load(open(path))
    now = {size: [content_hash(file) for file in sorted(glob.glob(f"country-data/{country}/tiles/{size}-*.bin"))] for size in ("coarse", "split")}
    now["stations"] = content_hash(f"country-data/{country}/built/stations.bin")
    faults = [part for part in {"coarse", "split", *described["built_for"]} if described["built_for"].get(part) != now[part]]
    wrong += bool(faults)
    print(f"{country}, set {described['key']}:", "made for other " + ", ".join(faults) if faults else "fits")
print("FAILED" if wrong else "PASSED")
sys.exit(1 if wrong else 0)
