"""Copy the files meant for the website under names that carry a content hash, and write the manifest.

Usage: python3 -I prep/write_manifest.py <database_file> <feed_zip> <native_folder> <site_folder> <manifest_file>

Writes <site_folder>/<name>.<hash>.bin for the four service days, the stations and the footpaths,
<site_folder>/manifest.json, and the same manifest (with the native files listed too) to <manifest_file>.
Older hashed copies of the same files in <site_folder> are removed. Stops if a website file is above 25 MB.
"""
import glob
import hashlib
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb

from container import content_hash, read_container

LARGEST_SITE_FILE_BYTES = 25 * 1000 * 1000
KINDS = ["weekday", "friday", "saturday", "sunday"]
KIND_BITS = {"weekday": 1, "friday": 2, "saturday": 4, "sunday": 8}
STANDS_FOR = {"weekday": "Monday to Thursday", "friday": "Friday", "saturday": "Saturday", "sunday": "Sunday"}

database_file, feed_zip, native_folder, site_folder, manifest_file = sys.argv[1:6]
connection = duckdb.connect(database_file, read_only=True)
os.makedirs(site_folder, exist_ok=True)


def publish(name):
    """Copy <native_folder>/<name>.bin to <site_folder>/<name>.<hash>.bin and describe it."""
    source = f"{native_folder}/{name}.bin"
    hashed_name = f"{name}.{content_hash(source)}.bin"
    for old in glob.glob(f"{site_folder}/{name}.*.bin"):
        os.remove(old)
    shutil.copyfile(source, f"{site_folder}/{hashed_name}")
    size = os.path.getsize(source)
    assert size <= LARGEST_SITE_FILE_BYTES, f"{hashed_name} is above 25 MB"
    return {"file": hashed_name, "bytes": size}


def native(name):
    return {"file": name, "bytes": os.path.getsize(f"{native_folder}/{name}")}


zip_digest = hashlib.sha256()
with open(feed_zip, "rb") as handle:
    for block in iter(lambda: handle.read(1 << 20), b""):
        zip_digest.update(block)
first_date, last_date = connection.execute("SELECT min(date), max(date) FROM dates").fetchone()
station_count, train_stations = connection.execute("SELECT count(*), count(*) FILTER (WHERE train_station) FROM stations").fetchone()

days = {}
for kind in KINDS:
    header, day_streams = read_container(f"{native_folder}/service-day-{kind}.bin")
    not_covered = day_streams["trip_deutschlandticket"] == 0
    trips, filled_trips = connection.execute(
        f"""SELECT count(DISTINCT h.trip_id), count(DISTINCT h.trip_id) FILTER (WHERE d.filled)
            FROM service_day_hops h JOIN service_day_trips d USING(kind, trip_id) WHERE h.kind = '{kind}'""").fetchone()
    hops, filled_hops = connection.execute(
        f"""SELECT count(*), count(*) FILTER (WHERE d.filled)
            FROM service_day_hops h JOIN service_day_trips d USING(kind, trip_id) WHERE h.kind = '{kind}'""").fetchone()
    assert (trips, hops) == (header["trip_count"], header["hop_count"])
    service_date, fill_date, train_date = connection.execute("SELECT service_date, fill_date, train_date FROM service_day_choice WHERE kind = ?", [kind]).fetchone()
    days[kind] = {
        "stands_for": STANDS_FOR[kind], "date": service_date, "fill_date": fill_date, "train_date": train_date,
        "trips": trips, "hops": hops, "trips_from_fill_date": filled_trips, "hops_from_fill_date": filled_hops,
        "trips_not_covered_by_deutschlandticket": int(not_covered.sum()),
        "hops_not_covered_by_deutschlandticket": int(day_streams["trip_hops"][not_covered].sum(dtype="int64")),
        "stations_served": connection.execute(f"SELECT count(*) FROM stations WHERE served_days & {KIND_BITS[kind]} > 0").fetchone()[0],
        "site": publish(f"service-day-{kind}"),
        "native": {"streams": native(f"service-day-{kind}.raw.bin"), "hops": native(f"hops-{kind}.bin"),
                   "trip_ids": native(f"trip-ids-{kind}.txt")},
    }

manifest = {
    "format": "containers GTTDATA1, see prep/README.md",
    "feed": {
        "source": "https://download.gtfs.de/germany/free/latest.zip",
        "version": connection.execute("SELECT feed_version FROM feed_info").fetchone()[0],
        "publisher": connection.execute("SELECT feed_publisher_name FROM feed_info").fetchone()[0],
        "calendar_first_date": first_date, "calendar_last_date": last_date,
        "zip_bytes": os.path.getsize(feed_zip), "zip_sha256": zip_digest.hexdigest(),
    },
    "fill_rule": "a line with no trip on date, or at most half as many as on fill_date, takes its trips from fill_date instead if its stop pairs have at most half of their rides left (thinned_lines.py); a filled trip that repeats a trip of date hop for hop is left out",
    "train_rule": "trains and the buses that stand in for them are those of train_date, never filled; everything else is that of date and fill_date",
    "days": days,
    "stations": {"count": station_count, "train_stations": train_stations,
                 "train_station_rule": "served by at least one trip of a route with route_type 2 on any of the four days",
                 "site": publish("stations"), "native": native("stations.raw.bin")},
    "footpaths": {**json.load(open(f"{native_folder}/footpaths.info.json", encoding="utf-8")),
                  "site": publish("footpaths"), "native": native("footpaths.raw.bin")},
}
site_manifest = json.loads(json.dumps(manifest))
for entry in list(site_manifest["days"].values()) + [site_manifest["stations"], site_manifest["footpaths"]]:
    del entry["native"]
with open(f"{site_folder}/manifest.json", "w", encoding="utf-8") as handle:
    json.dump(site_manifest, handle, indent=1, ensure_ascii=False)
with open(manifest_file, "w", encoding="utf-8") as handle:
    json.dump(manifest, handle, indent=1, ensure_ascii=False)
site_bytes = sum(os.path.getsize(path) for path in glob.glob(f"{site_folder}/*"))
print(json.dumps(manifest, indent=1, ensure_ascii=False))
print(f"website files: {len(glob.glob(site_folder + '/*'))}, {site_bytes:,} bytes in total, largest "
      f"{max(os.path.getsize(path) for path in glob.glob(site_folder + '/*')):,} bytes")
