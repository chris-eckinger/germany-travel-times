"""Packs a merged timetable small enough for the repository: the same rows, stop times ordered by the pattern of stops, bzip2.

  python3 -I prep/pack_timetable.py <from.zip> <to.zip> <temporary folder>

Italy: 142 MB become 87 MB. unzip and Python read the result; build_change_times.py and load_feed.py need no change.
"""
import os
import sys
import zipfile

import duckdb

source, target, folder = sys.argv[1:4]
os.makedirs(folder, exist_ok=True)
with zipfile.ZipFile(source) as archive:
    archive.extract("stop_times.txt", folder)
    connection = duckdb.connect(config={"temp_directory": folder})
    connection.execute(f"""CREATE TABLE s AS SELECT * FROM read_csv('{folder}/stop_times.txt', header=true, all_varchar=true, delim=',', quote='"', escape='"', comment='')""")
    connection.execute(f"""COPY (SELECT s.* FROM s JOIN (SELECT trip_id, string_agg(stop_id, ' ' ORDER BY stop_sequence::INTEGER) AS pattern, min(departure_time) AS start FROM s GROUP BY trip_id) p USING(trip_id)
        ORDER BY split_part(trip_id, ':', 1), pattern, start, trip_id, stop_sequence::INTEGER) TO '{folder}/stop_times.txt' (HEADER, DELIMITER ',')""")
    with zipfile.ZipFile(target, "w", zipfile.ZIP_BZIP2, compresslevel=9) as packed:
        for name in sorted(archive.namelist()):
            entry = zipfile.ZipInfo(name)                      # no clock time, so that the same contents give the same file
            entry.compress_type = zipfile.ZIP_BZIP2
            with (open(f"{folder}/{name}", "rb") if name == "stop_times.txt" else archive.open(name)) as inside, packed.open(entry, "w", force_zip64=True) as outside:
                while block := inside.read(1 << 22):
                    outside.write(block)
os.remove(f"{folder}/stop_times.txt")
print(f"{os.path.getsize(source):,} -> {os.path.getsize(target):,} bytes")
