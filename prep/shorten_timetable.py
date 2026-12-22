"""Leaves out of a published timetable every trip that runs on none of the dates chosen in countries.json. Nothing else is changed.

Usage: python3 -I prep/shorten_timetable.py <country> <database_file> <timetable.zip> <output.zip>

Trips longer than 72 hours stay, whatever their dates: prepare_country.py cuts them into parts that start three days later.
Shapes are left out. Building from the result gives the same files as building from the whole timetable.
"""
import csv
import io
import json
import re
import sys
import zipfile

import duckdb

country, database_file, source, target = sys.argv[1:5]
dates = sorted(set(re.findall(r"\d{8}", " ".join(json.load(open("countries.json"))["neighbours"][country]["days"].values()))))
connection = duckdb.connect(database_file, read_only=True)
kept = {re.sub(r"#\d+$", "", row[0]) for row in connection.execute(
    f"SELECT DISTINCT trip_id FROM trips JOIN active USING(service_id) WHERE date::VARCHAR IN ({','.join(map(repr, dates))}) OR trip_id LIKE '%#%'").fetchall()}


def entry(name):
    info = zipfile.ZipInfo(name)
    info.compress_type, info._compresslevel = zipfile.ZIP_DEFLATED, 9
    return info


with zipfile.ZipFile(source) as archive, zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as shorter:
    for name in archive.namelist():
        if name == "shapes.txt":
            continue
        with archive.open(name) as raw, shorter.open(entry(name), "w", force_zip64=True) as out:
            if name not in ("trips.txt", "stop_times.txt"):
                out.write(raw.read())
                continue
            rows = csv.reader(io.TextIOWrapper(raw, "utf-8-sig", newline=""))
            text = io.TextIOWrapper(out, "utf-8", newline="")
            writer = csv.writer(text, lineterminator="\n")
            header = next(rows)
            column = header.index("trip_id")
            writer.writerow(header)
            writer.writerows(row for row in rows if row[column] in kept)
            text.flush()
            text.detach()
print(f"{country}: {len(kept):,} trips kept, dates {', '.join(dates)}")
