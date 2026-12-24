"""Links and additional sets name the files they were made for. When stations and trips were only added behind the last ones, their numbers still hold: this gives them the new names. The record of drivable_lines.py too.

  python3 -I prep/refit_links.py <country> <built before> <tiles before> [<built now> <tiles now>]                    (default: country-data/<country>/built and tiles)

Stops, changing nothing, if an old trip or station is not the same as before (its days of service may grow). Only names of exactly the files before are changed.
"""
import glob
import hashlib
import os
import subprocess
import sys
import tempfile

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from container import content_hash, read_container

KINDS = ("weekday", "friday", "saturday", "sunday")
country, built_before, tiles_before = sys.argv[1:4]
built_now, tiles_now = sys.argv[4:6] if len(sys.argv) > 4 else (f"country-data/{country}/built", f"country-data/{country}/tiles")


def begins(name, only=None):
    old, new = (read_container(f"{folder}/{name}")[1] for folder in (built_before, built_now))
    for stream, values in old.items():
        if (only is None or stream in only) and not np.array_equal(new[stream][:len(values)], values):
            sys.exit(f"nothing changed: {name} {stream} is not as before")


def raw_hash(folder):                                    # links name the unpacked stations
    with tempfile.TemporaryDirectory() as empty:
        subprocess.run([sys.executable, "-I", os.path.join(os.path.dirname(os.path.abspath(__file__)), "unpack_built.py"), folder, empty], check=True, stdout=subprocess.DEVNULL)
        return hashlib.sha256(open(f"{empty}/stations.raw.bin", "rb").read()).hexdigest()


begins("stations.bin", ("latitude_e7", "longitude_e7", "train_station", "name_offsets", "names_utf8", "change_row", "change_rows"))
names = {raw_hash(built_before): raw_hash(built_now), content_hash(f"{built_before}/stations.bin"): content_hash(f"{built_now}/stations.bin")}
for kind in KINDS:
    begins(f"service-day-{kind}.bin")
    names[content_hash(f"{built_before}/service-day-{kind}.bin")] = content_hash(f"{built_now}/service-day-{kind}.bin")
for path in sorted(glob.glob(f"{tiles_before}/*-*.bin")):
    old, new = (read_container(f"{folder}/{os.path.basename(path)}")[1] for folder in (tiles_before, tiles_now))
    if not (np.array_equal(old["h3_low"], new["h3_low"]) and np.array_equal(old["h3_high"], new["h3_high"])):
        sys.exit(f"nothing changed: {path} has other tiles now")
    names[content_hash(path)] = content_hash(f"{tiles_now}/{os.path.basename(path)}")
for path in sorted({*glob.glob(f"country-data/*/link-{country}/built-for.json"), *glob.glob(f"country-data/{country}/link-*/built-for.json"), *glob.glob(f"country-data/{country}/set-*/set.json"), *glob.glob(f"{built_now}/drivable-lines.json")}):
    text = new = open(path, encoding="utf-8").read()
    for before, now in names.items():
        new = new.replace(before, now)
    if new != text:
        open(path, "w", encoding="utf-8").write(new)
    print(path, "renamed" if new != text else "names none of these files")
