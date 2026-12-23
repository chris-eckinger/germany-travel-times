"""Packs the timetables of a packaged site as running patterns (engine/PATTERN-FILE.md): one file for Germany, one for every other
country, one for every link and every group of countries, each with all four kinds of day.

Usage: python3 prep/package_patterns.py SITE_FOLDER OUTPUT_FOLDER [COUNTRY ...]

Reads manifest.json, countries.json and the service-day files of the site; changes nothing there. Writes the pattern files and
patterns.json, which names them. With COUNTRY: only Germany and these, with the links and groups among them.

A country's file is a pattern file as it is. The file of a link or group is a container (prep/README.md) with these streams:
  patterns                                   the pattern file of the joined trips; its stations are positions in the next two streams
  station_country, station_number            the stations: position in "countries" (patterns.json), number within that country
  closed_source, closed_trip, closed_kinds   trips that the joined ones replace: position in "sources", trip number in that source's
                                             pattern file, kinds of day (one bit each)
  uncovered_trip, uncovered_kinds, uncovered_ride    rides of the first country's own trips, abroad, that the ticket does not cover"""
import json
import os
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor

import numpy as np

from container import content_hash, read_container, write_container
from patterns import KINDS, pack, patterns_of


def bits_together(columns, kinds):
    """Equal rows of the columns once, with the bits of all their kinds of day."""
    if len(kinds) == 0:
        return [np.empty(0, np.int64) for _ in columns], np.empty(0, "<u1")
    rows, number = np.unique(np.stack(columns, axis=1), axis=0, return_inverse=True)
    mask = np.zeros(len(rows), np.int64)
    np.bitwise_or.at(mask, number.reshape(-1), 1 << kinds)
    return list(rows.T), mask.astype("<u1")


def finish(source, name, output):
    named = f"{name}.{content_hash(source)}.bin"
    os.replace(source, os.path.join(output, named))
    return {"file": named, "bytes": os.path.getsize(os.path.join(output, named))}


def package_country(site, output, key, station_count, files):
    days = [read_container(os.path.join(site, files[kind])) for kind in KINDS]
    patterns, new_trips = patterns_of([streams for _, streams in days])
    path = os.path.join(output, key + ".part")
    pack(patterns, station_count, [date for header, _ in days for date in (header["service_date"], header["fill_date"])], path)
    return key, finish(path, "patterns-" + key, output), new_trips


def package_joined(site, output, name, countries, sources, files, trips_of_source):
    """countries: their keys; sources: names of what the closed trips belong to; trips_of_source: per source and kind the new numbers."""
    days, closed, uncovered = [], [], []
    for kind, day_name in enumerate(KINDS):
        header, streams = read_container(os.path.join(site, files[day_name]))
        streams = dict(streams)
        # Stations become 64-bit numbers for now: position of the country << 32 | number.
        for stream, country in (("trip_first_station", "trip_first_country"), ("hop_arrival_station", "hop_arrival_country"), ("mismatch_station", "mismatch_country")):
            if stream not in streams:
                continue
            values = streams[stream].astype(np.int64)
            streams[stream] = (streams[country].astype(np.int64) << 32 | values) if country in streams else np.where(values >= 0, values, (1 << 32) + (-values - 1))
        days.append((header, streams))
        if "closed_source" in streams:
            closed.append((streams["closed_source"].astype(np.int64), streams["closed_trip"].astype(np.int64), kind))
        else:
            for source, stream in enumerate(("replaced_first", "replaced_second")):
                closed.append((np.full(len(streams[stream]), source), streams[stream].astype(np.int64), kind))
            uncovered.append((streams["uncovered_first_trip"].astype(np.int64), streams["uncovered_first_hop"].astype(np.int64), kind))
    stations = np.unique(np.concatenate([streams[name] for _, streams in days for name in ("trip_first_station", "hop_arrival_station", "mismatch_station") if name in streams]))
    for _, streams in days:
        for stream in ("trip_first_station", "hop_arrival_station", "mismatch_station"):
            if stream in streams:
                streams[stream] = np.searchsorted(stations, streams[stream])
    patterns, new_trips = patterns_of([streams for _, streams in days])
    with tempfile.TemporaryDirectory(dir=output) as folder:
        path = os.path.join(folder, "joined")
        pack(patterns, len(stations), [date for header, _ in days for date in (header["service_date"], header["fill_date"])], path)
        blob = np.fromfile(path, "<u1")
        source_of, trip_of, kind_of = [], [], []
        for source, trips, kind in closed:
            numbers = np.empty(len(trips), np.int64)
            for one in np.unique(source):
                here = source == one
                numbers[here] = trips_of_source[sources[one]][kind][trips[here]]
            source_of.append(source); trip_of.append(numbers); kind_of.append(np.full(len(trips), kind))
        (closed_source, closed_trip), closed_kinds = bits_together([np.concatenate(source_of), np.concatenate(trip_of)], np.concatenate(kind_of))
        if uncovered:
            columns = [np.concatenate([trips_of_source[sources[0]][kind][trips] for trips, _, kind in uncovered]), np.concatenate([hops for _, hops, _ in uncovered])]
            (trip, ride), kinds = bits_together(columns, np.concatenate([np.full(len(trips), kind) for trips, _, kind in uncovered]))
        else:
            trip, ride, kinds = np.empty(0, np.int64), np.empty(0, np.int64), np.empty(0, "<u1")
        write_container(path, "patterns", {
            "patterns": blob, "station_country": (stations >> 32).astype("<u1"), "station_number": (stations & 0xFFFFFFFF).astype("<i4"),
            "closed_source": closed_source.astype("<u1"), "closed_trip": closed_trip.astype("<i4"), "closed_kinds": closed_kinds,
            "uncovered_trip": trip.astype("<i4"), "uncovered_kinds": kinds, "uncovered_ride": ride.astype("<i4")},
            compressed=True, station_count=len(stations), trip_count=len(patterns["trips"]), hop_count=len(patterns["ride_from"]))
        return finish(path, "patterns-" + name, output), new_trips


def main():
    site, output, only = sys.argv[1], sys.argv[2], sys.argv[3:]
    os.makedirs(output, exist_ok=True)
    manifest, index = (json.load(open(os.path.join(site, name))) for name in ("manifest.json", "countries.json"))
    kept = lambda key: not only or key == "germany" or key in only
    jobs = [("germany", manifest["stations"]["count"], {kind: manifest["days"][kind]["file"]["file"] for kind in KINDS})]
    jobs += [(key, country["stations"]["count"], {kind: country["days"][kind]["file"]["file"] for kind in KINDS}) for key, country in index["countries"].items() if kept(key)]
    result, trips = {"countries": {}, "links": [], "groups": []}, {}
    with ProcessPoolExecutor(min(4, os.cpu_count())) as pool:
        for key, file, new_trips in pool.map(package_country, *zip(*[(site, output, *job) for job in jobs])):
            result["countries"][key], trips[(key,)] = {"file": file}, new_trips
    joined = [("links", link, [(key,) for key in link["countries"]]) for link in index["links"]]
    joined += [("groups", group, [tuple(source) if isinstance(source, list) else (source,) for source in group["sources"]]) for group in sorted(index.get("groups", []), key=lambda group: len(group["countries"]))]
    for part, described, sources in joined:
        countries = described["countries"]
        if not all(map(kept, countries)):
            continue
        file, trips[tuple(countries)] = package_joined(site, output, "-".join(countries), countries, sources, {kind: described["days"][kind]["file"] for kind in KINDS}, trips)
        result[part].append({"countries": countries, "sources": [list(source) for source in sources], "file": file})
    with open(os.path.join(output, "patterns.json"), "w", encoding="utf-8") as handle:
        json.dump(result, handle, indent=1)
    for part in ("countries", "links", "groups"):
        entries = result[part].values() if part == "countries" else result[part]
        print(f"{part}: {len(entries)} files, {sum(entry['file']['bytes'] for entry in entries):,} bytes")


if __name__ == "__main__":
    main()
