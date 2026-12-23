"""Adds the countries next to Germany to the website in site/. Run after package_site.py, which knows nothing about them.

Usage, from the repository folder:   python3 -I package_countries.py [--site-folder site] <country> [<country> ...]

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


def check_days(folder, built_for):
    """Stops when a link or group was built for other service days of these countries than the ones being packaged."""
    for country, files in built_for.items():
        for kind in KINDS:
            if files["days"][kind] != content_hash(f"{folder_of(country)}/built/service-day-{kind}.bin"):
                sys.exit(f"STOPPED: {folder} was built for another {kind} of {country} than the one being packaged. Build it again.")


def folder_of(country):
    """A country built here lies in data/; one that was built elsewhere comes with the repository in country-data/."""
    built_here = os.path.join(REPOSITORY, "data", country)
    return built_here if os.path.exists(f"{built_here}/built/stations.bin") else os.path.join(REPOSITORY, "country-data", country)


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


def outline_of(folder):
    """The land and its simplified outline for the page. Each piece is simplified by itself: Finland has 86,000 islands, which
    takes minutes in one go. A country with many leaves out those smaller than a square kilometre: a place there still
    works once the country is on, only the page does not offer to switch it on."""
    area = land_of(folder)
    # German places wholly surrounded by the country (Büsingen in Switzerland): the outline from OpenStreetMap comes with such holes filled
    exclaves = [piece for piece in shapely.get_parts(shapely.geometry.shape(json.load(open(os.path.join(REPOSITORY, "data", "walking", "work", "germany_land.geojson")))["geometry"])) if area.contains(piece.representative_point())]
    if exclaves:
        area = area.difference(shapely.union_all(exclaves))
        print(f"{folder}: {len(exclaves)} German places inside the country are left out of its outline")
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


def package_set(folder, key, country, tile_counts, tile_hashes, station_hash, publish):
    """One additional set beside a country, as an entry of "sets" in site/countries.json. publish(path, name) copies a file into the site."""
    described = json.load(open(f"{folder}/set.json", encoding="utf-8"))
    if (described["key"], described["country"]) != (key, country):
        sys.exit(f"STOPPED: {folder} holds the set {described['key']} of {described['country']}, not {key} of {country}.")
    built_for = dict(described["built_for"])
    if built_for.pop("stations", station_hash) != station_hash:             # named by a set with walks of its own to the country's stations
        sys.exit(f"STOPPED: {folder} was built for other stations of {country} than the ones being packaged. Its walks have to be built again.")
    if built_for != tile_hashes:
        sys.exit(f"STOPPED: {folder} was built for other tiles of {country} than the ones being packaged. Its walks have to be built again.")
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
    days = sum(day["file"]["bytes"] for day in files["days"].values()) + files["stations"]["file"]["bytes"] + (files["footpaths"]["file"]["bytes"] if "footpaths" in files else 0)
    size = {"coarse": days + files["walks"]["coarse"]["bytes"], "fine": days + sum(file["bytes"] for file in files["walks"].values())}
    print(f"{key}, additional set of {country}: {size['fine'] / 1e6:.1f} MB with the fine tiles, {size['coarse'] / 1e6:.1f} MB with the coarse ones")
    return {"key": key, "country": country, "name": described["name"], "version": version_of(files), "sources": described["sources"], "walks_source": described["walks_source"], "notes": described["notes"], "download_bytes": size, **files}


def main():
    arguments = sys.argv[1:]
    site_folder = os.path.join(REPOSITORY, "site")
    if "--site-folder" in arguments:
        position = arguments.index("--site-folder")
        site_folder = os.path.abspath(arguments[position + 1])
        del arguments[position:position + 2]
    manifest = json.load(open(os.path.join(site_folder, "manifest.json")))
    target = os.path.join(site_folder, "data", "countries")
    shutil.rmtree(target, ignore_errors=True)
    os.makedirs(target)

    def publish(source, name, ending="bin"):
        assert os.path.getsize(source) <= LARGEST_SITE_FILE_BYTES, f"{source} is above 25 MB"
        hashed_name = f"{name}.{content_hash(source)}.{ending}"
        shutil.copyfile(source, os.path.join(target, hashed_name))
        return {"file": "data/countries/" + hashed_name, "bytes": os.path.getsize(source)}

    def bytes_in(described):
        if isinstance(described, dict):
            return described["bytes"] if "file" in described and "bytes" in described else sum(bytes_in(value) for value in described.values())
        return sum(bytes_in(value) for value in described) if isinstance(described, list) else 0

    countries, links, sets, all_stations = {}, [], [], stations_with_changes_of_their_country(arguments)
    for country in arguments:
        settings, folder = country_settings(country), folder_of(country)
        header, streams = all_stations[country]
        stations_path = os.path.join(target, "stations.tmp")
        write_container(stations_path, header["content"], streams, compressed=True, station_count=header["station_count"])
        files = {"stations": {"count": header["station_count"], "file": publish(stations_path, f"{country}-stations")},
                 "footpaths": {"file": publish(f"{folder}/tiles/footpaths.bin", f"{country}-footpaths")}, "days": {}, "tiles": {}}
        os.remove(stations_path)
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
                              "timetable": settings["timetable"], **shown_until(country, settings), "residents_source": settings.get("residents_source", RESIDENTS_SOURCE),
                              **({"residents_note": settings["residents_note"]} if "residents_note" in settings else {}), "notes": settings["notes"], **files}
        for key in settings.get("additional_sets", []):
            sets.append(package_set(f"{folder}/set-{key}", key, country, {size: files["tiles"][size]["tiles"] for size in ("coarse", "split")},
                                    {size: [content_hash(f"{folder}/tiles/{part['file']}") for part in tiles["groups"][size]["parts"]] for size in ("coarse", "split")}, content_hash(f"{folder}/built/stations.bin"), publish))
        for neighbour in settings["links"]:
            if neighbour != "germany" and neighbour not in arguments:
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
                check_days(link_folder, built_for)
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
    groups, group_folders = [], {tuple(json.load(open(f"{folder}group.json"))["countries"]): folder for folder in sorted(glob.glob(os.path.join(REPOSITORY, "data", "groups", "*", "")))}
    for folder in group_folders.values():
        described = json.load(open(f"{folder}group.json"))
        if not all(country == "germany" or country in countries for country in described["countries"]):
            continue
        name, built_for = os.path.basename(folder.rstrip("/")), described["built_for"]
        if "germany" in built_for and built_for["germany"] != {"stations": manifest["stations"]["identifier"], "days": {kind: manifest["days"][kind]["file"]["file"] for kind in KINDS}}:
            sys.exit(f"STOPPED: {folder} was built for other German files than the ones being packaged.")
        check_days(folder, {country: value for country, value in built_for.items() if country in countries})
        for source in (source for source in described["sources"] if isinstance(source, list)):      # a link (two countries) or a smaller group
            start = f"{folder_of(source[1])}/link-{source[0]}/link" if len(source) == 2 else f"{group_folders[tuple(source)]}group" if tuple(source) in group_folders else ""
            if not start or any(content_hash(f"{start}-{kind}.bin") != built_for["-".join(source)]["days"][kind] for kind in KINDS):
                sys.exit(f"STOPPED: {folder} was built for another {'link' if len(source) == 2 else 'group'} of {', '.join(source)} than the one being packaged.")
        days = {kind: {**publish(f"{folder}group-{kind}.bin", f"group-{name}-{kind}"), "trips": read_container(f"{folder}group-{kind}.bin")[0]["trip_count"]} for kind in KINDS}
        groups.append({"countries": described["countries"], "sources": described["sources"], "built_for": built_for.get("germany"), "version": version_of(days), "days": days})
    for kind in KINDS:
        trips = manifest["days"][kind]["trips"] + sum(country["days"][kind]["trips"] for country in countries.values()) + sum(joined["days"][kind]["trips"] for joined in links + groups + sets)
        print(f"{kind}: {trips:,} trips with every country on, {trips / ENGINE_TRIP_LIMIT:.1%} of what the engine holds" + (" - NOT ALL COUNTRIES CAN BE ON TOGETHER" if trips > ENGINE_TRIP_LIMIT else ""))
    with open(os.path.join(site_folder, "countries.json"), "w", encoding="utf-8") as handle:
        json.dump({"format": 1, "countries": countries, "links": links, "groups": groups, **({"sets": sets} if sets else {})}, handle, ensure_ascii=False, separators=(",", ":"))
    total = sum(os.path.getsize(path) for path in glob.glob(os.path.join(site_folder, "**"), recursive=True) if os.path.isfile(path))
    print(f"countries.json {os.path.getsize(os.path.join(site_folder, 'countries.json')):,} bytes; the site is now {total / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
