"""Adds the countries next to Germany to the website in site/. Run after package_site.py, which knows nothing about them.

Usage, from the repository folder:   python3 -I package_countries.py [--site-folder site] <country> [<country> ...]

Copies each country's files (data/<country>/built, data/<country>/tiles) and those of its links (data/<country>/link-<neighbour>)
into site/data/countries/ under names with a content hash, and writes site/countries.json. manifest.json stays as it is, so
Germany's results and ready-made lists stay valid whatever happens here. The order of the countries on the command line is
the order in the page. Stops if a link was built for other German files than the ones in site/manifest.json.
"""
import glob
import hashlib
import json
import os
import shutil
import sys

REPOSITORY = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))

import shapely
import shapely.geometry

from container import content_hash, read_container
from country_settings import country_settings

KINDS = ["weekday", "friday", "saturday", "sunday"]
OUTLINE_TOLERANCE_DEGREES = 0.002
ENGINE_TRIP_LIMIT = 8388608                 # engine/engine.c: TRIP_LIMIT; web/countries.js refuses a choice of countries beyond it
RESIDENTS_SOURCE = {"publisher": "Kontur Population", "url": "https://data.humdata.org/dataset/kontur-population-dataset", "licence": "CC BY 4.0", "licence_url": "https://creativecommons.org/licenses/by/4.0/"}
LARGEST_SITE_FILE_BYTES = 25 * 1000 * 1000


def version_of(described):
    """A short name for everything the files hold: their names carry content hashes."""
    return hashlib.sha256(json.dumps(described, sort_keys=True).encode()).hexdigest()[:8]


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

    def publish(source, name):
        assert os.path.getsize(source) <= LARGEST_SITE_FILE_BYTES, f"{source} is above 25 MB"
        hashed_name = f"{name}.{content_hash(source)}.bin"
        shutil.copyfile(source, os.path.join(target, hashed_name))
        return {"file": "data/countries/" + hashed_name, "bytes": os.path.getsize(source)}

    def bytes_in(described):
        if isinstance(described, dict):
            return described["bytes"] if "file" in described and "bytes" in described else sum(bytes_in(value) for value in described.values())
        return sum(bytes_in(value) for value in described) if isinstance(described, list) else 0

    countries, links = {}, []
    for country in arguments:
        settings, folder = country_settings(country), os.path.join(REPOSITORY, "data", country)
        header, _ = read_container(f"{folder}/built/stations.bin")
        files = {"stations": {"count": header["station_count"], "file": publish(f"{folder}/built/stations.bin", f"{country}-stations")},
                 "footpaths": {"file": publish(f"{folder}/tiles/footpaths.bin", f"{country}-footpaths")}, "days": {}, "tiles": {}}
        for kind in KINDS:
            path = f"{folder}/built/service-day-{kind}.bin"
            day, _ = read_container(path)
            files["days"][kind] = {"date": day["service_date"], "fill_date": day["fill_date"], "trips": day["trip_count"], "hops": day["hop_count"], "file": publish(path, f"{country}-{kind}")}
        tiles = json.load(open(f"{folder}/tiles/tiles.json"))
        files["tiles"]["least_residents"] = tiles["least_residents"]
        for group, described in tiles["groups"].items():
            files["tiles"][group] = {"tiles": described["tiles"], "access_entries": described["access_entries"], "parts": [
                {"tiles": part["tiles"], "access_entries": part["access_entries"], "file": publish(f"{folder}/tiles/{part['file']}", f"{country}-{part['file'].removesuffix('.bin')}")} for part in described["parts"]]}
        area = shapely.geometry.shape(json.load(open(f"{folder}/work/land.geojson"))["geometry"]).simplify(OUTLINE_TOLERANCE_DEGREES)
        polygons = list(area.geoms) if area.geom_type == "MultiPolygon" else [area]
        outline = [[[round(x, 4), round(y, 4)] for x, y in ring.coords[:-1]] for polygon in polygons for ring in (polygon.exterior, *polygon.interiors) if len(ring.coords) > 3]
        countries[country] = {"name": settings["name"], "version": version_of(files), "time_zone": settings["time_zone"], "search_code": settings["search_code"],
                              "bounds": [round(value, 3) for value in area.bounds], "outline": outline, "residents": tiles["counts"]["residents"],
                              "timetable": settings["timetable"], "residents_source": RESIDENTS_SOURCE, "notes": settings["notes"], **files}
        for neighbour in settings["links"]:
            if neighbour != "germany" and neighbour not in arguments:
                continue
            link_folder = f"{folder}/link-{neighbour}"
            built_for = json.load(open(f"{link_folder}/built-for.json"))
            if neighbour == "germany":
                current = {"stations": manifest["stations"]["identifier"], "days": {kind: manifest["days"][kind]["file"]["file"] for kind in KINDS}}
                if built_for != current:
                    sys.exit(f"STOPPED: {link_folder} was built for other German files than the ones being packaged. Run prep/link_countries.py and walking/link_walking.py again.")
            described = {"stations": publish(f"{link_folder}/link-stations.bin", f"{neighbour}-{country}-stations"), "tiles": publish(f"{link_folder}/link-tiles.bin", f"{neighbour}-{country}-tiles"),
                         "footpaths": publish(f"{link_folder}/link-footpaths.bin", f"{neighbour}-{country}-footpaths"),
                         "ticket": {size: publish(f"{link_folder}/link-ticket-{size}.bin", f"{neighbour}-{country}-ticket-{size}") for size in ("coarse", "fine")},
                         "days": {kind: {**publish(f"{link_folder}/link-{kind}.bin", f"{neighbour}-{country}-{kind}"), "trips": read_container(f"{link_folder}/link-{kind}.bin")[0]["trip_count"]} for kind in KINDS}}
            links.append({"countries": [neighbour, country], "built_for": built_for, "version": version_of(described), **described})
        own = countries[country]
        # the ticket lists are only loaded for "D-Ticket only", so they are not part of the size named beside the country
        links_bytes = sum(bytes_in({name: value for name, value in link.items() if name != "ticket"}) for link in links if link["countries"][1] == country)
        days = bytes_in(own["days"]) + bytes_in(own["stations"]) + bytes_in(own["footpaths"]) + links_bytes
        own["download_bytes"] = {"coarse": days + bytes_in(own["tiles"]["coarse"]), "fine": days + bytes_in(own["tiles"])}
        print(f"{country}: {own['download_bytes']['fine'] / 1e6:.1f} MB with the fine tiles, {own['download_bytes']['coarse'] / 1e6:.1f} MB with the coarse ones")
    for kind in KINDS:
        trips = manifest["days"][kind]["trips"] + sum(country["days"][kind]["trips"] for country in countries.values()) + sum(link["days"][kind]["trips"] for link in links)
        print(f"{kind}: {trips:,} trips with every country on, {trips / ENGINE_TRIP_LIMIT:.1%} of what the engine holds" + (" - NOT ALL COUNTRIES CAN BE ON TOGETHER" if trips > ENGINE_TRIP_LIMIT else ""))
    with open(os.path.join(site_folder, "countries.json"), "w", encoding="utf-8") as handle:
        json.dump({"format": 1, "countries": countries, "links": links}, handle, ensure_ascii=False, separators=(",", ":"))
    total = sum(os.path.getsize(path) for path in glob.glob(os.path.join(site_folder, "**"), recursive=True) if os.path.isfile(path))
    print(f"countries.json {os.path.getsize(os.path.join(site_folder, 'countries.json')):,} bytes; the site is now {total / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
