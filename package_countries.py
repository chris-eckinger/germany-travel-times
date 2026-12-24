"""Adds the countries next to Germany to the website in site/. Run after package_site.py, which knows nothing about them.

Usage, from the repository folder:   python3 -I package_countries.py [--site-folder site] <country> [<country> ...]

                                    python3 -I package_countries.py --on-published docs [--site-folder site] <country> ...

The second way needs no built data of Germany or the other countries: it takes the published site as it is, renews the page's own
code from web/, and adds or replaces only the countries named (a new one comes last). It needs Germany's outline
(data/walking/work/germany_land.geojson) for the change times. The stations files of the neighbours are written again where a
station of theirs lies in a country named; every other file stays byte for byte. A link to a country that is not named is held
against the service days whose content hashes the published file names carry. Links between countries that are not named, and
groups, stay as published; the links of a country named come from its own folder, or stay as published where they lie with the other.

Copies each country's files (data/<country>/built, data/<country>/tiles; country-data/<country> when the country was built elsewhere) and those of its links (data/<country>/link-<neighbour>)
into site/data/countries/ under names with a content hash, and writes site/countries.json. manifest.json stays as it is, so
Germany's results and ready-made lists stay valid whatever happens here. The page lists the countries by name. A country
without a link folder stands alone: the page says that it is not connected yet. The additional sets a country's entry in the
repository's countries.json names ("additional_sets": timetables under a licence that may not be mixed with the others,
TECHNICAL-NOTES.md 14.8) come from its folder set-<key>; taking a name out of that list and packaging again takes the set, and nothing else, off the site. Stops if a link was built for other German files than the ones in site/manifest.json.
"""
import datetime
import glob
import gzip
import hashlib
import json
import math
import os
import shutil
import subprocess
import sys

REPOSITORY = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))

import numpy as np
import shapely
import shapely.geometry

from container import content_hash, read_container, write_container
from country_settings import country_settings

KINDS = ["weekday", "friday", "saturday", "sunday"]
OUTLINE_TOLERANCE_DEGREES = 0.002           # doubled for an outline of more than MOST_OUTLINE_POINTS
MOST_OUTLINE_POINTS, MANY_PIECES, SMALLEST_PIECE_SQUARE_KILOMETRES = 10000, 1000, 1
ENGINE_TRIP_LIMIT = 8388608                 # engine/engine.c: TRIP_LIMIT; web/countries.js refuses a choice of countries beyond it
RESIDENTS_SOURCE = {"publisher": "Kontur Population", "url": "https://data.humdata.org/dataset/kontur-population-dataset", "licence": "CC BY 4.0", "licence_url": "https://creativecommons.org/licenses/by/4.0/"}
LONGEST_WALK_IN_FILES = 65535
SHORE_DEGREES = 0.02                        # a stop this near the coast, on a pier or a small island, still lies in the country
LARGEST_SITE_FILE_BYTES = 25 * 1000 * 1000


def version_of(described):
    """A short name for everything the files hold: their names carry content hashes."""
    return hashlib.sha256(json.dumps(described, sort_keys=True).encode()).hexdigest()[:8]


def published_hash(entry, kind):
    """The content hash of a service day in a published site: it is part of the file's name."""
    return entry["days"][kind]["file"]["file"].split(".")[-2]


def check_days(folder, built_for, kept=()):
    """Stops when a link or group was built for other service days of these countries than the ones being packaged."""
    for country, files in built_for.items():
        for kind in KINDS:
            if files["days"][kind] != (published_hash(kept[country], kind) if country in kept else content_hash(f"{folder_of(country)}/built/service-day-{kind}.bin")):
                sys.exit(f"STOPPED: {folder} was built for another {kind} of {country} than the one being packaged. Build it again.")


def folder_of(country):
    """A country built here lies in data/; one that was built elsewhere comes with the repository in country-data/. On a published
    site the delivered folder counts first: what lies in data/ may be an older trial build."""
    delivered = os.path.join(REPOSITORY, "country-data", country)
    if "--on-published" in sys.argv and os.path.exists(f"{delivered}/built/stations.bin"):
        return delivered
    built_here = os.path.join(REPOSITORY, "data", country)
    return built_here if os.path.exists(f"{built_here}/built/stations.bin") else delivered


def without_endless_walks(streams):
    """The streams of a tile file without the walks of 65,535 s: the file cannot hold a longer one, so that number means
    "18.2 hours or more", and the engine would take it as exactly that and show remote tiles as reachable."""
    keep = streams["access_seconds"] < LONGEST_WALK_IN_FILES
    if keep.all():
        return streams
    kept_before = np.concatenate([[0], np.cumsum(keep)])
    offsets = kept_before[streams["access_offsets"].astype(np.int64)].astype(streams["access_offsets"].dtype)
    return {**streams, "access_offsets": offsets, "access_stations": streams["access_stations"][keep], "access_seconds": streams["access_seconds"][keep]}


def land_of(folder):
    path = next(path for path in (f"{folder}/work/land.geojson", f"{folder}/built/land.geojson", f"{folder}/land.geojson", f"{folder}/land.geojson.gz") if os.path.exists(path))
    with (gzip.open(path) if path.endswith(".gz") else open(path)) as handle:
        area = shapely.geometry.shape(json.load(handle)["geometry"])
    # An outline can cross itself on the coast after rounding. Each piece is repaired by itself: Finland has 86,000, which takes many minutes in one go.
    pieces = [part for piece in shapely.get_parts(area) for part in ([piece] if piece.is_valid else shapely.get_parts(shapely.make_valid(piece)))]
    polygons = [polygon for piece in pieces for polygon in shapely.get_parts(piece) if polygon.geom_type == "Polygon"]
    return polygons[0] if len(polygons) == 1 else shapely.MultiPolygon(polygons)


def stations_with_changes_of_their_country(countries):
    """The change times of a station are those of the country it lies in, whichever countries are on. A country's file also
    names stations of its neighbours, with numbers that do not count there. Returns {country: (header, streams)} of the
    stations files with two corrections: such a station gets the row of the station its own country's file has for it (where a link
    says which one that is), and the stream at_home says which stations lie in the country itself. For a station that two
    countries know the page takes the row of the one at home (web/countries.js). Germany's own file stays as it is."""
    found = {country: read_container(f"{folder_of(country)}/built/stations.bin") for country in countries}
    places = {country: (streams["longitude_e7"] / 1e7, streams["latitude_e7"] / 1e7) for country, (_, streams) in found.items()}
    lies_in = {country: np.full(len(points[0]), "", dtype=object) for country, points in places.items()}
    german_land = os.path.join(REPOSITORY, "data", "walking", "work", "germany_land.geojson")
    areas = {"germany": shapely.geometry.shape(json.load(open(german_land))["geometry"]), **{country: land_of(folder_of(country)) for country in countries}}
    for area in areas.values():
        shapely.prepare(area)
    for country, points in places.items():
        for name, area in areas.items():
            lies_in[country][(lies_in[country] == "") & shapely.contains_xy(area, *points)] = name
        nowhere = np.flatnonzero(lies_in[country] == "")                # a pier, or a country that is not on the map
        lies_in[country][nowhere[shapely.dwithin(areas[country], shapely.points(points[0][nowhere], points[1][nowhere]), SHORE_DEGREES)]] = country
    german = read_container(os.path.join(REPOSITORY, "data", "built", "native", "stations.raw.bin"))[1]
    german_points = shapely.points(german["longitude_e7"] / 1e7, german["latitude_e7"] / 1e7)
    lies_in_germany = shapely.contains(areas["germany"], german_points)
    row_of = lambda streams, station: tuple(streams["change_rows"][4 * int(streams["change_row"][station]):][:4].tolist())
    result = {}
    for country, (header, streams) in found.items():
        rows = [row_of(streams, station) for station in range(header["station_count"])]
        given = {}                          # station of this file that lies in another country: the rows of that country's own stations
        for other in ("germany", *countries):
            for first, second in ((other, country), (country, other)):
                path = f"{folder_of(second)}/link-{first}/link-stations.bin"
                if second == "germany" or not os.path.exists(path):
                    continue
                table = read_container(path)[1]
                own, theirs = (table["same_second"], table["same_first"]) if second == country else (table["same_first"], table["same_second"])
                for station, partner in zip(own.tolist(), theirs.tolist()):
                    if other == "germany" and lies_in[country][station] == country and lies_in_germany[partner]:
                        lies_in[country][station] = "germany"           # a stop at the very border, on either side of it: Germany's numbers count, on and off
                    if lies_in[country][station] == other and (other == "germany" or lies_in[other][partner] == other):
                        given.setdefault(station, []).append(row_of(german if other == "germany" else found[other][1], partner))
        for station, choices in given.items():
            rows[station] = max(choices, key=lambda row: (row[2] + row[3], row))
        different = sorted(set(rows))
        number = {row: position for position, row in enumerate(different)}
        result[country] = (header, {**streams, "change_row": np.array([number[row] for row in rows], dtype="<u1"), "change_rows": np.array(different, dtype="<i4").reshape(-1),
                                    "at_home": (lies_in[country] == country).astype("<u1")})
        print(f"{country}: {sum(rows[station] != row_of(streams, station) for station in given):,} stations abroad take the change times of the country they lie in")
    return result


def stations_beside_published(site_folder, manifest, kept, links, countries):
    """The same as stations_with_changes_of_their_country for a site where only these countries are packaged again. Of the
    others (kept) there is the published file: at_home says where their stations lie, except that a station near the border may
    lie in a country that was not on the map then. Returns {country: (header, streams)} for the countries named and for every
    other one with a station that changes."""
    read = lambda described: read_container(os.path.join(site_folder, described["file"]))
    found = {country: read_container(f"{folder_of(country)}/built/stations.bin") for country in countries} | {country: read(entry["stations"]["file"]) for country, entry in kept.items()}
    german = read(manifest["stations"]["file"])[1]
    germany = shapely.geometry.shape(json.load(open(os.path.join(REPOSITORY, "data", "walking", "work", "germany_land.geojson")))["geometry"])
    lands = {country: land_of(folder_of(country)) for country in countries}
    for area in (germany, *lands.values()):
        shapely.prepare(area)
    points = lambda streams: (streams["longitude_e7"] / 1e7, streams["latitude_e7"] / 1e7)
    lies_in_germany = shapely.contains_xy(germany, *points(german))
    lies_in = {}
    for country, (_, streams) in found.items():
        place, where = points(streams), np.full(len(streams["latitude_e7"]), "", dtype=object)
        if country in kept:
            where[streams["at_home"] == 1] = country
        else:
            where[shapely.contains_xy(germany, *place)] = "germany"
        for name, area in lands.items():
            where[((where == "") | (where == country)) & shapely.contains_xy(area, *place)] = name
        if country not in kept:
            for name, entry in kept.items():                # simplified by up to some 200 m; the partner's own mark decides below
                rings = json.load(open(os.path.join(site_folder, entry["outline"]["file"])))
                outline = shapely.Polygon()
                for ring in rings:
                    outline = outline ^ shapely.make_valid(shapely.Polygon(ring)) if box_near(ring, lands[country].bounds) else outline
                if not outline.is_empty:
                    where[(where == "") & shapely.contains_xy(outline, *place)] = name
            nowhere = np.flatnonzero(where == "")
            where[nowhere[shapely.dwithin(lands[country], shapely.points(place[0][nowhere], place[1][nowhere]), SHORE_DEGREES)]] = country
        lies_in[country] = where
    row_of = lambda streams, station: tuple(streams["change_rows"][4 * int(streams["change_row"][station]):][:4].tolist())
    tables = {tuple(link["countries"]): read(link["stations"])[1] for link in links}
    for country in countries:
        for path in glob.glob(f"{folder_of(country)}/link-*/link-stations.bin"):
            tables[(os.path.basename(os.path.dirname(path)).removeprefix("link-"), country)] = read_container(path)[1]
    given = {country: {} for country in found}
    for (first, second), table in tables.items():
        if not {first, second} & set(countries) or any(name != "germany" and name not in found for name in (first, second)):
            continue
        pairs = list(zip(table["same_first"].tolist(), table["same_second"].tolist()))
        if first == "germany":
            for partner, station in pairs:
                if lies_in_germany[partner] and lies_in[second][station] == second:
                    lies_in[second][station] = "germany"
                if lies_in[second][station] == "germany":
                    given[second].setdefault(station, []).append(row_of(german, partner))
            continue
        for one, other in pairs:
            for name, station, there, partner in ((first, one, second, other), (second, other, first, one)):
                contained = name in countries and shapely.contains_xy(lands[name], *(axis[station] for axis in points(found[name][1])))
                if there in kept and lies_in[there][partner] == there and not contained:
                    lies_in[name][station] = there          # near the border the simplified outline is not certain
                if lies_in[name][station] == there and lies_in[there][partner] == there:
                    given[name].setdefault(station, []).append(row_of(found[there][1], partner))
    result = {}
    for country, (header, streams) in found.items():
        rows = [row_of(streams, station) for station in range(header["station_count"])]
        for station, choices in given[country].items():
            rows[station] = max(choices, key=lambda row: (row[2] + row[3], row))
        changed = sum(rows[station] != row_of(streams, station) for station in given[country])
        at_home = (lies_in[country] == country).astype("<u1")
        if country in kept and not changed and np.array_equal(at_home, streams["at_home"]):
            continue
        different = sorted(set(rows))
        number = {row: position for position, row in enumerate(different)}
        result[country] = (header, {**streams, "change_row": np.array([number[row] for row in rows], dtype="<u1"), "change_rows": np.array(different, dtype="<i4").reshape(-1), "at_home": at_home})
        print(f"{country}: {changed:,} stations abroad take the change times of the country they lie in" + (" (new, beside the published ones)" if country in kept else ""))
    return result


def box_near(ring, bounds, degrees=1):
    """Whether a ring comes near these bounds: only such pieces of a neighbour matter."""
    longitudes, latitudes = [x for x, _ in ring], [y for _, y in ring]
    return min(longitudes) < bounds[2] + degrees and max(longitudes) > bounds[0] - degrees and min(latitudes) < bounds[3] + degrees and max(latitudes) > bounds[1] - degrees


def outline_of(folder):
    """The land and its simplified outline for the page. Each piece is simplified by itself: Finland has 86,000 islands, which
    takes minutes in one go. A country with many leaves out those smaller than a square kilometre: a place there still
    works once the country is on, only the page does not offer to switch it on."""
    area = land_of(folder)
    pieces = list(area.geoms) if area.geom_type == "MultiPolygon" else [area]
    if len(pieces) > MANY_PIECES:
        pieces = [piece for piece in pieces if piece.area * 111.3 ** 2 * math.cos(math.radians(piece.centroid.y)) >= SMALLEST_PIECE_SQUARE_KILOMETRES]
    for tolerance in (OUTLINE_TOLERANCE_DEGREES, 2 * OUTLINE_TOLERANCE_DEGREES):
        simplified = [piece.simplify(tolerance) for piece in pieces]
        outline = [[[round(x, 4), round(y, 4)] for x, y in ring.coords[:-1]] for piece in simplified for polygon in (piece.geoms if piece.geom_type == "MultiPolygon" else [piece])
                   for ring in (polygon.exterior, *polygon.interiors) if len(ring.coords) > 3]
        if sum(map(len, outline)) <= MOST_OUTLINE_POINTS:
            break
    return area, outline


def package_set(folder, key, country, tile_counts, built_for, publish, country_stops=None):
    """One additional set beside a country, as an entry of "sets" in site/countries.json. publish(path, name) copies a file into the site."""
    described = json.load(open(f"{folder}/set.json", encoding="utf-8"))
    if (described["key"], described["country"]) != (key, country):
        sys.exit(f"STOPPED: {folder} holds the set {described['key']} of {described['country']}, not {key} of {country}.")
    between = f"{folder}/walks-{country}.bin"               # real walks between its stops and those of the country, by number; without it the page estimates them
    if os.path.exists(between) and "stations" not in described["built_for"]:
        sys.exit(f"STOPPED: {folder}/set.json does not say which stops of {country} its walks to them were built for.")
    if any(described["built_for"].get(name) != built_for[name] for name in ("coarse", "split", *described["built_for"])):
        sys.exit(f"STOPPED: {folder} was built for other tiles or stops of {country} than the ones being packaged. Its walks have to be built again.")
    for source in described["sources"]:
        if any(not source.get(field) for field in ("publisher", "url", "licence", "licence_url", "notice")):
            sys.exit(f"STOPPED: a source of {folder} lacks its publisher, address, licence or notice.")
    stop_count = read_container(f"{folder}/stations.bin")[0]["station_count"]
    files = {"stations": {"count": stop_count, "file": publish(f"{folder}/stations.bin", f"set-{key}-stations")}, "days": {}, "walks": {}}
    for kind in KINDS:
        path = f"{folder}/service-day-{kind}.bin"
        day, streams = read_container(path)
        marks = np.bincount(streams["trip_source"], minlength=len(described["sources"]))
        if len(streams["trip_source"]) != day["trip_count"] or len(marks) != len(described["sources"]) or day["station_count"] != stop_count:
            sys.exit(f"STOPPED: {path} does not fit the sources or stops of its set.")
        print(f"{key}, {kind}: " + ", ".join(f"{count:,} trips of {source['publisher']}" for count, source in zip(marks, described["sources"])))
        files["days"][kind] = {"date": day["service_date"], "trips": day["trip_count"], "hops": day["hop_count"], "file": publish(path, f"set-{key}-{kind}")}
    for size, count in tile_counts.items():
        _, streams = read_container(f"{folder}/walks-{size}.bin")
        tiles, offsets, stops, seconds = (streams[name] for name in ("tiles", "access_offsets", "access_stations", "access_seconds"))
        if len(offsets) != len(tiles) + 1 or offsets[-1] != len(stops) or len(stops) != len(seconds) or (len(tiles) and (tiles[-1] >= count or (np.diff(tiles.astype(np.int64)) <= 0).any())) or (len(stops) and (stops.min() < 0 or stops.max() >= stop_count or seconds.max() >= LONGEST_WALK_IN_FILES)):
            sys.exit(f"STOPPED: {folder}/walks-{size}.bin does not fit the tiles or stops.")
        files["walks"][size] = publish(f"{folder}/walks-{size}.bin", f"set-{key}-walks-{size}")
    if os.path.exists(f"{folder}/footpaths.bin"):
        files["footpaths"] = {"file": publish(f"{folder}/footpaths.bin", f"set-{key}-footpaths")}
    if os.path.exists(between):
        _, streams = read_container(between)
        offsets, targets, seconds = (streams[name] for name in ("footpath_offsets", "footpath_targets", "footpath_seconds"))
        if len(offsets) != stop_count + 1 or offsets[-1] != len(targets) or len(targets) != len(seconds) or (len(targets) and (targets.min() < 0 or targets.max() >= country_stops)):
            sys.exit(f"STOPPED: {between} does not fit the stops.")
        files["between"] = {"file": publish(between, f"set-{key}-walks-{country}")}
        print(f"{key}: {len(targets):,} real walks to stops of {country}")
    days = sum(day["file"]["bytes"] for day in files["days"].values()) + files["stations"]["file"]["bytes"] + sum(files[name]["file"]["bytes"] for name in ("footpaths", "between") if name in files)
    size = {"coarse": days + files["walks"]["coarse"]["bytes"], "fine": days + sum(file["bytes"] for file in files["walks"].values())}
    print(f"{key}, additional set of {country}: {size['fine'] / 1e6:.1f} MB with the fine tiles, {size['coarse'] / 1e6:.1f} MB with the coarse ones")
    return {"key": key, "country": country, "name": described["name"], "version": version_of(files), "sources": described["sources"], "walks_source": described["walks_source"], "notes": described["notes"], "download_bytes": size, **files}


def shown_until(country, settings):
    """The last day (German time) the page may show the country, where countries.json names one: "shown_until": "2027-03-31".
    Not part of the version: another date changes no result."""
    if "shown_until" not in settings:
        return {}
    last = datetime.date.fromisoformat(settings["shown_until"])
    if last.isoformat() != settings["shown_until"]:
        sys.exit(f"STOPPED: shown_until of {country} must look like 2027-03-31")
    if last < datetime.date.today():
        sys.exit(f"STOPPED: {country} may only be shown until {last}. Leave it out or give it a new timetable.")
    print(f"{country}: the page stops showing it after {last}")
    return {"shown_until": settings["shown_until"]}


def start_from_published(published_folder, site_folder):
    """Copies a published site, with the page's own code from web/, and returns its countries.json."""
    sys.path.append(REPOSITORY)
    from package_site import copy_page
    if os.path.realpath(published_folder) == os.path.realpath(site_folder):
        sys.exit("STOPPED: the site folder is the published folder itself.")
    shutil.rmtree(site_folder, ignore_errors=True)
    shutil.copytree(published_folder, site_folder)
    copy_page(site_folder)
    return json.load(open(os.path.join(site_folder, "countries.json"), encoding="utf-8"))


def main():
    arguments = sys.argv[1:]
    site_folder = os.path.join(REPOSITORY, "site")
    if "--site-folder" in arguments:
        position = arguments.index("--site-folder")
        site_folder = os.path.abspath(arguments[position + 1])
        del arguments[position:position + 2]
    published = None
    if "--on-published" in arguments:
        position = arguments.index("--on-published")
        published_folder = os.path.abspath(arguments[position + 1])
        del arguments[position:position + 2]
        published = start_from_published(published_folder, site_folder)
    manifest = json.load(open(os.path.join(site_folder, "manifest.json")))
    target = os.path.join(site_folder, "data", "countries")
    if published is None:
        shutil.rmtree(target, ignore_errors=True)
    os.makedirs(target, exist_ok=True)

    def publish(source, name, ending="bin"):
        assert os.path.getsize(source) <= LARGEST_SITE_FILE_BYTES, f"{source} is above 25 MB"
        hashed_name = f"{name}.{content_hash(source)}.{ending}"
        shutil.copyfile(source, os.path.join(target, hashed_name))
        return {"file": "data/countries/" + hashed_name, "bytes": os.path.getsize(source)}

    def bytes_in(described):
        if isinstance(described, dict):
            return described["bytes"] if "file" in described and "bytes" in described else sum(bytes_in(value) for value in described.values())
        return sum(bytes_in(value) for value in described) if isinstance(described, list) else 0

    def publish_stations(country, header, streams):
        stations_path = os.path.join(target, "stations.tmp")
        write_container(stations_path, header["content"], streams, compressed=True, station_count=header["station_count"])
        described = {"count": header["station_count"], "file": publish(stations_path, f"{country}-stations")}
        os.remove(stations_path)
        return described

    countries, links, sets, groups, kept = {}, [], [], [], {}
    if published is None:
        all_stations = stations_with_changes_of_their_country(arguments)
    else:
        # A country that is named again keeps its place in the order; what lies with its neighbours (links, groups) stays as published.
        own_link = lambda link: link["countries"][1] in arguments and os.path.isdir(f"{folder_of(link['countries'][1])}/link-{link['countries'][0]}")
        countries, groups = dict(published["countries"]), published["groups"]
        links, sets = [link for link in published["links"] if not own_link(link)], [entry for entry in published.get("sets", []) if entry["country"] not in arguments]
        kept = {key: entry for key, entry in countries.items() if key not in arguments}
        for link in links:
            again = [key for key in link["countries"] if key in arguments]
            if again:
                check_days("the published link of " + " and ".join(link["countries"]), {key: link["built_for"][key] for key in again})
        for described in groups:
            for key in set(described["countries"]) & set(arguments):
                if any(published_hash(countries[key], kind) != content_hash(f"{folder_of(key)}/built/service-day-{kind}.bin") for kind in KINDS):
                    sys.exit(f"STOPPED: the published group of {', '.join(described['countries'])} was built for other days of {key}.")
        all_stations = stations_beside_published(site_folder, manifest, kept, links, arguments)
        for country in set(all_stations) & set(kept):
            entry, before = countries[country], countries[country]["stations"]["file"]["bytes"]
            entry["stations"] = publish_stations(country, *all_stations[country])
            entry["version"] = version_of({name: entry[name] for name in ("stations", "footpaths", "days", "tiles")})
            for size in entry["download_bytes"]:
                entry["download_bytes"][size] += entry["stations"]["file"]["bytes"] - before
    kept_groups = [described["countries"] for described in groups]
    for country in arguments:
        settings, folder = country_settings(country), folder_of(country)
        files = {"stations": publish_stations(country, *all_stations[country]),
                 "footpaths": {"file": publish(f"{folder}/tiles/footpaths.bin", f"{country}-footpaths")}, "days": {}, "tiles": {}}
        for kind in KINDS:
            path = f"{folder}/built/service-day-{kind}.bin"
            day, _ = read_container(path)
            files["days"][kind] = {"date": day["service_date"], "fill_date": day["fill_date"], "trips": day["trip_count"], "hops": day["hop_count"], "file": publish(path, f"{country}-{kind}")}
        tiles = json.load(open(f"{folder}/tiles/tiles.json"))
        files["tiles"]["least_residents"] = tiles["least_residents"]
        for group, described in tiles["groups"].items():
            parts = []
            for part in described["parts"]:
                path, name = f"{folder}/tiles/{part['file']}", f"{country}-{part['file'].removesuffix('.bin')}"
                header, streams = read_container(path)
                shorter = without_endless_walks(streams)
                if shorter is not streams:
                    path = os.path.join(target, "shorter.tmp")
                    write_container(path, header["content"], shorter, compressed=True, station_count=header["station_count"])
                parts.append({"tiles": part["tiles"], "access_entries": len(shorter["access_seconds"]), "file": publish(path, name)})
                if shorter is not streams:
                    os.remove(path)
                    print(f"{country}, {part['file']}: {part['access_entries'] - len(shorter['access_seconds']):,} walks of 18.2 hours or more left out, {int((np.diff(shorter['access_offsets'].astype(np.int64)) == 0).sum()):,} tiles without any walk")
            files["tiles"][group] = {"tiles": described["tiles"], "access_entries": sum(part["access_entries"] for part in parts), "parts": parts}
        area, outline = outline_of(folder)
        outline_path = os.path.join(target, "outline.tmp")
        with open(outline_path, "w", encoding="utf-8") as handle:
            json.dump(outline, handle, separators=(",", ":"))
        outline_file = publish(outline_path, f"{country}-outline", "json")
        os.remove(outline_path)
        countries[country] = {"name": settings["name"], "version": version_of(files), "time_zone": settings["time_zone"], "search_code": settings["search_code"],
                              "bounds": [round(value, 3) for value in area.bounds], "outline": outline_file, "residents": tiles["counts"]["residents"],
                              "timetable": settings["timetable"], **shown_until(country, settings), "residents_source": settings.get("residents_source", RESIDENTS_SOURCE), "notes": settings["notes"], **files}
        for key in settings.get("additional_sets", []):
            sets.append(package_set(f"{folder}/set-{key}", key, country, {size: files["tiles"][size]["tiles"] for size in ("coarse", "split")},
                                    {size: [content_hash(f"{folder}/tiles/{part['file']}") for part in tiles["groups"][size]["parts"]] for size in ("coarse", "split")} | {"stations": content_hash(f"{folder}/built/stations.bin")}, publish, files["stations"]["count"]))
        for neighbour in settings["links"]:
            if neighbour != "germany" and neighbour not in arguments and neighbour not in kept:
                continue
            link_folder = f"{folder}/link-{neighbour}"
            if not os.path.isdir(link_folder):
                # each link lies with one of its two countries; countries.json names it at both
                if neighbour == "germany" or not os.path.isdir(f"{folder_of(neighbour)}/link-{country}"):
                    print(f"NOTE: no link between {neighbour} and {country}; they are joined only through others, if at all")
                continue
            built_for = json.load(open(f"{link_folder}/built-for.json"))
            if neighbour == "germany":
                current = {"stations": manifest["stations"]["identifier"], "days": {kind: manifest["days"][kind]["file"]["file"] for kind in KINDS}}
                if built_for != current:
                    sys.exit(f"STOPPED: {link_folder} was built for other German files than the ones being packaged. Run prep/link_countries.py and walking/link_walking.py again.")
            else:
                check_days(link_folder, built_for, kept)
            described = {"stations": publish(f"{link_folder}/link-stations.bin", f"{neighbour}-{country}-stations"), "tiles": publish(f"{link_folder}/link-tiles.bin", f"{neighbour}-{country}-tiles"),
                         "footpaths": publish(f"{link_folder}/link-footpaths.bin", f"{neighbour}-{country}-footpaths"),
                         **({"ticket": {size: publish(f"{link_folder}/link-ticket-{size}.bin", f"{neighbour}-{country}-ticket-{size}") for size in ("coarse", "fine")}} if os.path.exists(f"{link_folder}/link-ticket-coarse.bin") else {}),
                         "days": {kind: {**publish(f"{link_folder}/link-{kind}.bin", f"{neighbour}-{country}-{kind}"), "trips": read_container(f"{link_folder}/link-{kind}.bin")[0]["trip_count"]} for kind in KINDS}}
            links.append({"countries": [neighbour, country], "built_for": built_for, "version": version_of(described), **described})
        own = countries[country]
        # the ticket lists are only loaded for "D-Ticket only", so they are not part of the size named beside the country
        links_bytes = sum(bytes_in({name: value for name, value in link.items() if name != "ticket"}) for link in links if link["countries"][1] == country)
        days = bytes_in(own["days"]) + bytes_in(own["stations"]) + bytes_in(own["footpaths"]) + links_bytes
        own["download_bytes"] = {"coarse": days + bytes_in(own["tiles"]["coarse"]), "fine": days + bytes_in(own["tiles"])}
        print(f"{country}: {own['download_bytes']['fine'] / 1e6:.1f} MB with the fine tiles, {own['download_bytes']['coarse'] / 1e6:.1f} MB with the coarse ones")
    # Groups: the trips that run through three countries or more (TECHNICAL-NOTES.md 14.3). Packaged when all their countries are.
    group_folders = {tuple(json.load(open(f"{folder}group.json"))["countries"]): folder for folder in sorted(glob.glob(os.path.join(REPOSITORY, "data", "groups", "*", "")))}
    for folder in group_folders.values():
        described = json.load(open(f"{folder}group.json"))
        if described["countries"] in kept_groups or not all(country == "germany" or country in countries for country in described["countries"]):
            continue
        name, built_for = os.path.basename(folder.rstrip("/")), described["built_for"]
        if "germany" in built_for and built_for["germany"] != {"stations": manifest["stations"]["identifier"], "days": {kind: manifest["days"][kind]["file"]["file"] for kind in KINDS}}:
            sys.exit(f"STOPPED: {folder} was built for other German files than the ones being packaged.")
        check_days(folder, {country: value for country, value in built_for.items() if country in countries}, kept)
        for source in (source for source in described["sources"] if isinstance(source, list)):      # a link (two countries) or a smaller group
            start = f"{folder_of(source[1])}/link-{source[0]}/link" if len(source) == 2 else f"{group_folders[tuple(source)]}group" if tuple(source) in group_folders else ""
            if not start or any(content_hash(f"{start}-{kind}.bin") != built_for["-".join(source)]["days"][kind] for kind in KINDS):
                sys.exit(f"STOPPED: {folder} was built for another {'link' if len(source) == 2 else 'group'} of {', '.join(source)} than the one being packaged.")
        days = {kind: {**publish(f"{folder}group-{kind}.bin", f"group-{name}-{kind}"), "trips": read_container(f"{folder}group-{kind}.bin")[0]["trip_count"]} for kind in KINDS}
        groups.append({"countries": described["countries"], "sources": described["sources"], "built_for": built_for.get("germany"), "version": version_of(days), "days": days})
    for kind in KINDS:
        trips = manifest["days"][kind]["trips"] + sum(country["days"][kind]["trips"] for country in countries.values()) + sum(joined["days"][kind]["trips"] for joined in links + groups + sets)
        print(f"{kind}: {trips:,} trips with every country on, {trips / ENGINE_TRIP_LIMIT:.1%} of what the engine holds" + (" - NOT ALL COUNTRIES CAN BE ON TOGETHER" if trips > ENGINE_TRIP_LIMIT else ""))
    # The page brings along the countries on a shortest chain to Germany and takes the first of equal ones: Finland by way of Sweden, not of Estonia.
    # So the few coaches between Germany and the Baltic states stand last ("links_named_last" in countries.json).
    all_settings = json.load(open("countries.json", encoding="utf-8"))["neighbours"]
    links.sort(key=lambda link: link["countries"][0] in all_settings[link["countries"][1]].get("links_named_last", []))
    with open(os.path.join(site_folder, "countries.json"), "w", encoding="utf-8") as handle:
        json.dump({"format": 1, "countries": countries, "links": links, "groups": groups, **({"sets": sets} if sets else {})}, handle, ensure_ascii=False, separators=(",", ":"))
    if published is not None:
        named = open(os.path.join(site_folder, "countries.json"), encoding="utf-8").read()
        for path in glob.glob(os.path.join(target, "*")):
            if os.path.basename(path) not in named:
                os.remove(path)
    total = sum(os.path.getsize(path) for path in glob.glob(os.path.join(site_folder, "**"), recursive=True) if os.path.isfile(path))
    print(f"countries.json {os.path.getsize(os.path.join(site_folder, 'countries.json')):,} bytes; the site is now {total / 1e6:.1f} MB")
    # The countries' tile files come with Kontur's residents; the census puts them into the right tiles, for all countries together (residents/README.md).
    subprocess.run([sys.executable, "-I", os.path.join(REPOSITORY, "residents", "replace_residents.py"), site_folder], check=True)


if __name__ == "__main__":
    main()
