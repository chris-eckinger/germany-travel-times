"""Assemble the website in site/ from the page sources in web/ and the built data in data/.

Usage, from the repository folder:   python3 -I package_site.py [--site-folder site] [--without-prestored] [--prestored-views=VIEW,VIEW]

What it does:
  1. Copies the page sources from web/.
  2. Fetches the map library (MapLibre GL JS) and the hexagon library (h3-js) once from cdn.jsdelivr.net and puts them
     into site/vendor/, so that the site loads no code from other servers.
  3. Sums the residents of the census grid (Zensus 2022, 100 m cells) per tile and writes them as one more data file.
  4. Copies the engine, the four service days, the stations, the footpaths on real paths and the tile parts into
     site/data/ under names that carry a content hash, and writes site/manifest.json, which points to them.
  5. Copies the ready-made results of the prestored lists (data/prestored-mixed/, written by `node prestore_lists.mjs --tile-set mixed`) into
     site/data/ and names them in the manifest. Stops if they were built for other data than is being packaged, so that a
     new timetable never goes out with old results; --without-prestored leaves them out (the page then calculates).
Stops if any file of the site is above 25 MB, or if the ready-made results together are above 600 MB.

Needs Python 3 with numpy and h3, the outputs of prep/ (data/built/) and walking/ (data/walking/germany/), and
engine/engine.wasm. Downloads are kept in data/raw/ and reused.
"""
import glob
import hashlib
import io
import json
import os
import re
import shutil
import sys
import time
import urllib.request
import zipfile

REPOSITORY = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))

import h3
import numpy as np

from container import content_hash, read_container, write_container
from pack_tiles import pack_germany

LARGEST_SITE_FILE_BYTES = 25 * 1000 * 1000
LARGEST_PRESTORED_BYTES = 600 * 1000 * 1000      # all ready-made results together: the site is committed, and GitHub Pages holds about 1 GB (300 MB until the fine tiles came: the same 96 files are 2.3 times as large for three times the tiles)
CENSUS_ADDRESS = "https://www.destatis.de/static/DE/zensus/gitterdaten/Zensus2022_Bevoelkerungszahl.zip"
CENSUS_TABLE = "Zensus2022_Bevoelkerungszahl_100m-Gitter.csv"
VENDOR_FILES = {   # name in site/vendor/ -> address
    "maplibre-gl.js": "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.js",
    "maplibre-gl.css": "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.css",
    "h3-js.umd.js": "https://cdn.jsdelivr.net/npm/h3-js@4.5.0/dist/h3-js.umd.js",
    # The licence texts go out with the libraries: both licences ask for that when the code is passed on.
    "maplibre-gl.LICENSE.txt": "https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/LICENSE.txt",
    "h3-js.LICENSE.txt": "https://cdn.jsdelivr.net/npm/h3-js@4.5.0/LICENSE",
    "h3-js.NOTICE.txt": "https://cdn.jsdelivr.net/npm/h3-js@4.5.0/NOTICE",
}
VENDOR_LICENCES = {"maplibre-gl 5.24.2": "BSD 3-Clause, https://github.com/maplibre/maplibre-gl-js/blob/v5.24.2/LICENSE.txt",
                   "h3-js 4.5.0": "Apache 2.0, https://github.com/uber/h3-js/blob/master/LICENSE"}
KINDS_OF_DAY = ["weekday", "friday", "saturday", "sunday"]
# Which service-day table stands for yesterday, today and tomorrow (TECHNICAL-NOTES 3.4).
TABLES_OF_KIND = {"weekday": ["weekday", "weekday", "weekday"], "friday": ["weekday", "friday", "saturday"],
                  "saturday": ["friday", "saturday", "sunday"], "sunday": ["saturday", "sunday", "weekday"]}
TILE_RESOLUTION = 8


def download(address, path):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    print("downloading", address)
    request = urllib.request.Request(address, headers={"User-Agent": "site-packaging-script"})
    with urllib.request.urlopen(request, timeout=300) as response, open(path + ".part", "wb") as handle:
        shutil.copyfileobj(response, handle)
    os.replace(path + ".part", path)


def census_to_latitude_longitude(easting, northing):
    """ETRS89 / LAEA Europe (EPSG:3035) to geographic degrees. Inverse Lambert azimuthal equal-area projection on the
    GRS80 ellipsoid (Snyder, Map Projections: A Working Manual, pages 187-190)."""
    semi_major, flattening = 6378137.0, 1 / 298.257222101
    eccentricity_squared = flattening * (2 - flattening)
    eccentricity = np.sqrt(eccentricity_squared)
    latitude_origin, longitude_origin = np.radians(52.0), np.radians(10.0)
    false_easting, false_northing = 4321000.0, 3210000.0

    def authalic_q(sine):
        return (1 - eccentricity_squared) * (sine / (1 - eccentricity_squared * sine * sine)
                                             - np.log((1 - eccentricity * sine) / (1 + eccentricity * sine)) / (2 * eccentricity))

    q_pole, q_origin = authalic_q(1.0), authalic_q(np.sin(latitude_origin))
    authalic_origin = np.arcsin(q_origin / q_pole)
    authalic_radius = semi_major * np.sqrt(q_pole / 2)
    scale = semi_major * np.cos(latitude_origin) / (np.sqrt(1 - eccentricity_squared * np.sin(latitude_origin) ** 2)
                                                    * authalic_radius * np.cos(authalic_origin))
    x, y = easting - false_easting, northing - false_northing
    rho = np.sqrt((x / scale) ** 2 + (scale * y) ** 2)
    rho = np.where(rho == 0, 1e-12, rho)
    angle = 2 * np.arcsin(rho / (2 * authalic_radius))
    authalic = np.arcsin(np.cos(angle) * np.sin(authalic_origin) + scale * y * np.sin(angle) * np.cos(authalic_origin) / rho)
    e2, e4, e6 = eccentricity_squared, eccentricity_squared ** 2, eccentricity_squared ** 3
    latitude = (authalic + (e2 / 3 + 31 * e4 / 180 + 517 * e6 / 5040) * np.sin(2 * authalic)
                + (23 * e4 / 360 + 251 * e6 / 3780) * np.sin(4 * authalic) + (761 * e6 / 45360) * np.sin(6 * authalic))
    longitude = longitude_origin + np.arctan2(x * np.sin(angle), scale * rho * np.cos(authalic_origin) * np.cos(angle)
                                              - scale * scale * y * np.sin(authalic_origin) * np.sin(angle))
    return np.degrees(latitude), np.degrees(longitude)


def read_tiles(containers_folder, walking_manifest):
    """Returns the H3 ids of all tiles in the order of the tile parts."""
    identifiers = []
    for part in walking_manifest["tile_parts"]:
        _, streams = read_container(os.path.join(os.path.dirname(containers_folder), part["site"]["file"]))
        identifiers.append(streams["h3_high"].astype(np.uint64) << np.uint64(32) | streams["h3_low"].astype(np.uint64))
        assert len(identifiers[-1]) == part["tiles"]
    return np.concatenate(identifiers)


def tile_population(census_zip, tile_identifiers):
    """Residents per tile, in tile order, and what the census holds in total."""
    started = time.time()
    with zipfile.ZipFile(census_zip) as archive, archive.open(CENSUS_TABLE) as handle:
        header = handle.readline().decode().strip()
        assert header == "GITTER_ID_100m;x_mp_100m;y_mp_100m;Einwohner", header
        rows = np.loadtxt(io.TextIOWrapper(handle, encoding="utf-8"), delimiter=";", usecols=(1, 2, 3), dtype=np.float64)
    latitude, longitude = census_to_latitude_longitude(rows[:, 0], rows[:, 1])
    residents = rows[:, 2]
    index_of_tile = {int(identifier): index for index, identifier in enumerate(tile_identifiers.tolist())}
    population = np.zeros(len(tile_identifiers), dtype=np.float64)
    outside_tiles = {}
    populated_cells = set()
    for cell_latitude, cell_longitude, people in zip(latitude.tolist(), longitude.tolist(), residents.tolist()):
        cell = h3.str_to_int(h3.latlng_to_cell(cell_latitude, cell_longitude, TILE_RESOLUTION))
        populated_cells.add(cell)
        index = index_of_tile.get(cell)
        if index is None:
            outside_tiles[cell] = outside_tiles.get(cell, 0.0) + people
        else:
            population[index] += people
    summary = {
        "source": CENSUS_ADDRESS, "table": CENSUS_TABLE,
        "census_cells": int(len(rows)), "census_residents": int(residents.sum()),
        "populated_resolution_8_cells": len(populated_cells),
        "populated_tiles": int((population > 0).sum()), "residents_in_tiles": int(population.sum()),
        "residents_outside_all_tiles": int(sum(outside_tiles.values())), "cells_outside_all_tiles": len(outside_tiles),
        "largest_tile_residents": int(population.max()),
    }
    print(f"population: {summary} ({time.time() - started:.0f} s)")
    return population.astype(np.uint32), summary


def sha256_of(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def copy_page(site_folder):
    """The page's own code and style from web/ into the site; nothing else there is touched."""
    shutil.copytree(os.path.join(REPOSITORY, "web"), site_folder, ignore=shutil.ignore_patterns("*.md", "__pycache__"), dirs_exist_ok=True)
    # The page's own code and style get one version stamp, built from their contents, in every reference to them.
    # Without it a browser can mix a kept old file with a new one for up to ten minutes after a publish.
    own_files = sorted(name for name in os.listdir(site_folder) if name.endswith((".js", ".css", ".html")))
    stamp = hashlib.sha256(b"".join(open(os.path.join(site_folder, name), "rb").read() for name in own_files)).hexdigest()[:10]
    for name in own_files:
        path = os.path.join(site_folder, name)
        text = open(path, encoding="utf-8").read()
        text = re.sub(r'(from\s+"\./[A-Za-z-]+\.js)"', r'\1?v=' + stamp + '"', text)
        text = re.sub(r'(new URL\("(?:worker|storageworker)\.js)"', r'\1?v=' + stamp + '"', text)
        text = re.sub(r'((?:src|href)="(?:main\.js|style\.css|notice\.css))"', r'\1?v=' + stamp + '"', text)
        open(path, "w", encoding="utf-8").write(text)


def main():
    site_folder = os.path.join(REPOSITORY, "site")
    if "--site-folder" in sys.argv:
        site_folder = os.path.abspath(sys.argv[sys.argv.index("--site-folder") + 1])
    data_folder, vendor_folder = os.path.join(site_folder, "data"), os.path.join(site_folder, "vendor")
    raw_folder = os.path.join(REPOSITORY, "data", "raw")
    timetable_folder = os.path.join(REPOSITORY, "data", "built", "site")
    walking_folder = os.path.join(REPOSITORY, "data", "walking", "germany")
    timetable_manifest = json.load(open(os.path.join(timetable_folder, "manifest.json")))
    walking_manifest = json.load(open(os.path.join(walking_folder, "manifest.json")))
    assert walking_manifest["footpaths"]["real_paths"], "the footpaths in data/walking/germany are not on real paths"

    # The walking tables must have been built for the stations of this timetable build.
    stations_raw = os.path.join(REPOSITORY, "data", "built", "native", "stations.raw.bin")
    assert os.path.exists(stations_raw), "data/built/native/stations.raw.bin is missing; run the commands of prep/README.md"
    stations_identifier = sha256_of(stations_raw)
    walking_stations_identifier = walking_manifest["stations_file"]["sha256"]
    if stations_identifier != walking_stations_identifier or walking_manifest["stations_file"]["stations"] != timetable_manifest["stations"]["count"]:
        sys.exit("STOPPED: data/walking/germany was built for other stations than data/built. The engine does not check station "
                 "numbers, so these files must not be published together. Rebuild the walking tables (walking/README.md, steps 2 to 5).")

    # 1. page sources
    os.makedirs(site_folder, exist_ok=True)
    for entry in os.listdir(site_folder):          # empty the folder but keep it, so that a local web server on it keeps working
        path = os.path.join(site_folder, entry)
        shutil.rmtree(path) if os.path.isdir(path) else os.remove(path)
    copy_page(site_folder)
    os.makedirs(data_folder)
    os.makedirs(vendor_folder)
    open(os.path.join(site_folder, ".nojekyll"), "w").close()   # GitHub Pages: serve the files as they are

    # 2. libraries
    for name, address in VENDOR_FILES.items():
        kept = os.path.join(raw_folder, "vendor", address.split("/npm/")[1].replace("/", "_"))
        download(address, kept)
        shutil.copyfile(kept, os.path.join(vendor_folder, name))

    def publish(source, name, extension):
        hashed_name = f"{name}.{content_hash(source)}.{extension}"
        shutil.copyfile(source, os.path.join(data_folder, hashed_name))
        return {"file": "data/" + hashed_name, "bytes": os.path.getsize(source)}

    # 3. population per tile
    tile_identifiers = read_tiles(os.path.join(walking_folder, "containers"), walking_manifest)
    assert np.all(np.diff(tile_identifiers.astype(np.int64)) > 0), "the tiles are not sorted by H3 id"
    census_zip = os.path.join(raw_folder, "census", "Zensus2022_Bevoelkerungszahl.zip")
    download(CENSUS_ADDRESS, census_zip)
    population, population_summary = tile_population(census_zip, tile_identifiers)
    population_file = os.path.join(REPOSITORY, "data", "work", "tile-population.bin")
    os.makedirs(os.path.dirname(population_file), exist_ok=True)
    write_container(population_file, "tile-population", {"population": population}, compressed=True)

    # 4. data files and manifest
    days = {}
    for kind in KINDS_OF_DAY:
        described = timetable_manifest["days"][kind]
        days[kind] = {key: described[key] for key in ("stands_for", "date", "fill_date", "train_date", "trips", "hops", "trips_from_fill_date",
                                                       "trips_not_covered_by_deutschlandticket", "hops_not_covered_by_deutschlandticket")}
        days[kind]["tables"] = dict(zip(["yesterday", "today", "tomorrow"], TABLES_OF_KIND[kind]))
        days[kind]["file"] = publish(os.path.join(timetable_folder, described["site"]["file"]), f"service-day-{kind}", "bin")
    tile_parts = []
    for number, part in enumerate(walking_manifest["tile_parts"]):
        tile_parts.append({"first_tile": part["first_tile"], "tiles": part["tiles"], "access_entries": part["access_entries"],
                           "file": publish(os.path.join(walking_folder, part["site"]["file"]), f"tiles-{number:03d}", "bin")})
    manifest = {
        "format": "containers GTTDATA1, see prep/README.md and walking/README.md",
        "packaged": time.strftime("%Y-%m-%d"),
        "feed": {key: timetable_manifest["feed"][key] for key in ("source", "version", "publisher", "calendar_first_date", "calendar_last_date")},
        "school_holidays_covered": False,
        "days": days,
        "engine": publish(os.path.join(REPOSITORY, "engine", "engine.wasm"), "engine", "wasm"),
        "stations": {"count": timetable_manifest["stations"]["count"], "identifier": stations_identifier,
                     "file": publish(os.path.join(timetable_folder, timetable_manifest["stations"]["site"]["file"]), "stations", "bin")},
        "footpaths": {"stations_identifier": walking_stations_identifier, "method": "real paths (OpenStreetMap), within 500 m", "directed_pairs": walking_manifest["counts"]["footpath_directed_pairs"],
                      "file": publish(os.path.join(walking_folder, walking_manifest["footpaths"]["site"]["file"]), "footpaths", "bin")},
        "tiles": {"count": walking_manifest["counts"]["tiles"], "stations_identifier": walking_stations_identifier, "resolution": TILE_RESOLUTION,
                  "access_entries": walking_manifest["counts"]["access_entries"],
                  "on_straight_line_stand_in": walking_manifest["counts"]["tiles_straight_line"],
                  "outline": walking_manifest["tiles_outline"], "parts": tile_parts,
                  "population": dict(population_summary, file=publish(population_file, "tile-population", "bin"))},
        "walking": {"source": walking_manifest["walking_paths"]["source"], "kilometres_per_hour": 4.8,
                    "direct_walk_detour_factor": 1.33},
        "libraries": VENDOR_LICENCES,
    }
    # The files of the fine tiles (walking/make_trial_tiles.py; the file names still say "trial"): the group "split", the
    # children of the tiles where people live, which with the coarse tiles make the page's own mixed tile set. The group
    # "rest" (the children of all other tiles) is built too but not published: nothing uses it.
    trial_folder = os.path.join(REPOSITORY, "data", "walking", "germany-fine", "trial")
    if os.path.exists(os.path.join(trial_folder, "summary.json")):
        trial = json.load(open(os.path.join(trial_folder, "summary.json")))
        assert trial["stations_identifier"] == stations_identifier, "data/walking/germany-fine was built for other stations than data/built"
        groups, trial_bytes = {}, 0
        for name, group in trial["groups"].items():
            if name != "split":
                continue
            parts = [{"tiles": part["tiles"], "access_entries": part["access_entries"],
                      "file": publish(os.path.join(trial_folder, part["file"]), "trial-tiles-" + part["file"].removesuffix(".bin"), "bin")} for part in group["parts"]]
            groups[name] = {"tiles": group["tiles"], "access_entries": group["access_entries"], "parts": parts}
            trial_bytes += group["bytes"]
        manifest["finer_tiles"] = {"resolution": trial["resolution"], "least_residents": trial["least_residents"], "bytes": trial_bytes, "groups": groups}
        pack_germany(site_folder, manifest, lambda source, name: publish(source, name, "bin"))
        trial_bytes = manifest["finer_tiles"]["bytes"]
        print(f"finer tiles: {sum(len(group['parts']) for group in groups.values())} files, {trial_bytes / 1e6:.1f} MB")

    # 5. ready-made results of the prestored lists
    if "--without-prestored" not in sys.argv:
        # They are made for the mixed tile set (walking/make_mixed_tiles.py writes it for the native tools from the same
        # tables the site's tile files come from; checks/site/site_check.js compares the page's tiles with it).
        prestored_folder = os.path.join(REPOSITORY, "data", "prestored-mixed")
        if not os.path.exists(os.path.join(prestored_folder, "manifest.json")):
            sys.exit("STOPPED: data/prestored-mixed is missing. Run `node prestore_lists.mjs --tile-set mixed`, or pass --without-prestored.")
        mixed_tiles = json.load(open(os.path.join(REPOSITORY, "data", "walking", "germany-mixed", "summary.json")))
        assert "finer_tiles" in manifest and mixed_tiles["least_residents"] == manifest["finer_tiles"]["least_residents"] and mixed_tiles["tiles"] == manifest["tiles"]["count"] + manifest["finer_tiles"]["groups"]["split"]["tiles"] // 7 * 6, \
            "data/walking/germany-mixed does not fit the tile files being packaged"
        prestored = json.load(open(os.path.join(prestored_folder, "manifest.json")))
        built_for = {"engine_source_sha256": sha256_of(os.path.join(REPOSITORY, "engine", "engine.c")), "lists_sha256": sha256_of(os.path.join(REPOSITORY, "web", "lists.json")),
                     "stations_sha256": walking_stations_identifier, "footpaths_sha256": walking_manifest["footpaths"]["native"]["sha256"],
                     "tile_parts_sha256": [part["sha256"] for part in mixed_tiles["parts"]], "list_reader_sha256": sha256_of(os.path.join(REPOSITORY, "engine", "list_file.wasm")),
                     "service_days": {kind: timetable_manifest["days"][kind]["site"]["file"] for kind in KINDS_OF_DAY}}
        if prestored["built_for"] != built_for:
            sys.exit("STOPPED: data/prestored-mixed was built for another timetable, engine, walking tables or lists.json than the ones being "
                     "packaged. Run `node prestore_lists.mjs --tile-set mixed` again, or pass --without-prestored.")
        # --prestored-views "from|weekday|all,to|weekday|all": only these views go out for now (a publish does not wait for
        # the ready-made results; the page calculates what is missing and says so). A set that is still being made goes out
        # with what it has (prestore_lists.mjs names a file in its manifest once it is complete).
        only_views = next((argument.split("=", 1)[1].split(",") for argument in sys.argv if argument.startswith("--prestored-views=")), None)
        prestored_lists, prestored_bytes = {}, 0
        for described in prestored["lists"]:
            files = {}
            for view, file in described["files"].items():
                if only_views is not None and view not in only_views:
                    continue
                files[view] = publish(os.path.join(prestored_folder, file["file"]), "prestored-" + described["key"] + "-" + view.replace("|", "-"), "bin")
                prestored_bytes += files[view]["bytes"]
            prestored_lists[described["key"]] = {"name": described["name"], "files": files}
        assert prestored_bytes <= LARGEST_PRESTORED_BYTES, f"the ready-made results take {prestored_bytes / 1e6:.0f} MB, above 600 MB"
        manifest["prestored"] = {"reader": publish(os.path.join(REPOSITORY, "engine", "list_file.wasm"), "list-reader", "wasm"), "bytes": prestored_bytes, "lists": prestored_lists}
        print(f"ready-made results: {sum(len(entry['files']) for entry in prestored_lists.values())} files, {prestored_bytes / 1e6:.1f} MB")
    with open(os.path.join(site_folder, "manifest.json"), "w") as handle:
        json.dump(manifest, handle, indent=1)

    # 6. file rules
    total, largest = 0, (0, "")
    for path in glob.glob(os.path.join(site_folder, "**"), recursive=True):
        if os.path.isfile(path):
            size = os.path.getsize(path)
            total += size
            largest = max(largest, (size, os.path.relpath(path, site_folder)))
            assert size <= LARGEST_SITE_FILE_BYTES, f"{path} is above 25 MB"
    print(f"site written to {site_folder}: {total / 1e6:.1f} MB in total, largest file {largest[1]} with {largest[0] / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
