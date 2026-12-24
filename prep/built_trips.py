"""Puts further trips into a country's finished days: reads a timetable file, finds the stations, corrects impossible times and writes the days anew.

Used by add_lines.py (lines missing in the country's file) and coach_days.py (coaches that do not run on our Wednesday). Trips and stations that were there
keep everything: every stop, time and permission, and the stations their numbers. New trips stand behind the others from the same first station, new stations
behind the last number. New stations need walks; links, groups and tickets go by trip numbers and have to be made again.
"""
import collections
import csv
import datetime
import gzip
import io
import os
import re
import unicodedata
import zipfile

import numpy as np
from scipy.spatial import cKDTree

from container import read_container, write_container
from wrong_places import Places, correct_trip

KINDS = ["weekday", "friday", "saturday", "sunday"]
WEEK = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
SAME_NAME_METRES, SAME_PLACE_METRES = 250, 40
RAIL = 2


def seconds(text):
    hours, minutes, rest = text.split(":")
    return int(hours) * 3600 + int(minutes) * 60 + int(rest)


def words(name):
    plain = unicodedata.normalize("NFKD", name.lower().replace("ß", "ss")).encode("ascii", "ignore").decode()
    plain = re.sub(r"str(\.|asse\b|\b)", "str ", plain)
    return frozenset(re.findall(r"[a-z0-9]+", re.sub(r"\bbhf\b|\bbf\b", "bahnhof", plain)))


class Built:
    """The finished files of a country: stations, days and the facts of every trip."""
    def __init__(self, folder, kinds=KINDS):
        self.folder = folder
        self.stations_header, self.stations = read_container(f"{folder}/stations.bin")
        names = f"{folder}/station-ids.txt"                             # some deliveries have none; only add_trips needs them
        self.station_ids = open(names, encoding="utf-8").read().split("\n")[:-1] if os.path.exists(names) else []
        text, offsets = self.stations["names_utf8"].tobytes(), self.stations["name_offsets"].tolist()
        self.names = [text[a:b].decode() for a, b in zip(offsets[:-1], offsets[1:])]
        self.latitude, self.longitude = self.stations["latitude_e7"] / 1e7, self.stations["longitude_e7"] / 1e7
        assert len(self.station_ids) in (0, len(self.names)) and len(self.names) == len(self.latitude)
        self.by_id = {station: number for number, station in enumerate(self.station_ids)}
        self.days, self.facts = {}, {}
        for kind in kinds:
            self.days[kind] = read_container(f"{folder}/service-day-{kind}.bin")
            with gzip.open(f"{folder}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
                self.heading, *self.facts[kind] = handle.read().rstrip("\n").split("\n")
            assert len(self.facts[kind]) == len(self.days[kind][1]["trip_hops"])

    def lines(self, kind):
        """Line and operator of every trip."""
        return ["/".join(fact.split("\t")[1:4:2]) for fact in self.facts[kind]]

    def times(self, kind):
        """Per trip the number of its first hop, per hop the trip and the arrival."""
        day = self.days[kind][1]
        hops_of = day["trip_hops"].astype(np.int64)
        begins = np.r_[0, np.cumsum(hops_of)[:-1]]
        ride, dwell = day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64)
        ride[day["long_ride_hop"]], dwell[day["long_dwell_hop"]] = day["long_ride_seconds"], day["long_dwell_seconds"]
        running = np.cumsum(ride + dwell)
        arrives = running - np.repeat(running[begins] - ride[begins] - dwell[begins], hops_of) + np.repeat(day["trip_start_time"], hops_of)
        return begins, np.repeat(np.arange(len(hops_of)), hops_of), arrives


class Timetable:
    """A GTFS file: the trips of some dates, {name of the date: date}. wanted(line, operator, route type) says which lines are read. Trains are not."""
    def __init__(self, path, dates, wanted=lambda *_: True):
        self.archive = zipfile.ZipFile(path)
        active = {name: set() for name in dates}
        for row in self.table("calendar.txt"):
            for name, date in dates.items():
                if row["start_date"] <= date <= row["end_date"] and row[WEEK[datetime.datetime.strptime(date, "%Y%m%d").weekday()]] == "1":
                    active[name].add(row["service_id"])
        for row in self.table("calendar_dates.txt"):
            for name, date in dates.items():
                if row["date"] == date:
                    (active[name].add if row["exception_type"] == "1" else active[name].discard)(row["service_id"])
        assert not any(True for _ in self.table("frequencies.txt")), "trips given by their headway are not read here"
        agencies = {row.get("agency_id", ""): " ".join(row["agency_name"].split()) for row in self.table("agency.txt")}
        self.routes, self.trips, self.stops, self.parent = {}, {}, {}, {}      # trips: {trip: (route, [names of its dates])}
        for row in self.table("routes.txt"):
            route = (row["route_short_name"] or row.get("route_long_name", ""), agencies.get(row.get("agency_id", ""), next(iter(agencies.values()))), int(row["route_type"]))
            if route[2] != RAIL and not 100 <= route[2] < 200 and route[2] != 1100 and wanted(*route):
                self.routes[row["route_id"]] = route
        for row in self.table("trips.txt"):
            if row["route_id"] in self.routes:
                days = [name for name in dates if row["service_id"] in active[name]]
                if days:
                    self.trips[row["trip_id"]] = (row["route_id"], days)
        for row in self.table("stops.txt"):
            if row["stop_lat"] and row["stop_lon"]:
                self.stops[row["stop_id"]] = (" ".join(row["stop_name"].split()), float(row["stop_lat"]), float(row["stop_lon"]))
            self.parent[row["stop_id"]] = row.get("parent_station") or ":".join(row["stop_id"].split(":")[:3])
        found = collections.defaultdict(list)
        for row in self.table("stop_times.txt"):
            if row["trip_id"] in self.trips:
                found[row["trip_id"]].append((int(row["stop_sequence"]), row["stop_id"], row["arrival_time"] or row["departure_time"], row["departure_time"] or row["arrival_time"],
                                              (row.get("pickup_type") or "0") != "1", (row.get("drop_off_type") or "0") != "1"))
        self.calls = {trip: [(stop, seconds(arrives), seconds(leaves), on, off) for _, stop, arrives, leaves, on, off in sorted(visits)] for trip, visits in found.items() if len(visits) > 1}

    def table(self, name):
        if name in self.archive.namelist():
            yield from csv.DictReader(io.TextIOWrapper(self.archive.open(name), "utf-8-sig", newline=""))

    def line(self, trip):
        return "/".join(self.routes[self.trips[trip][0]][:2])


def add_trips(built, timetable, chosen, output, prefix="", by_hand={}, ticket=1, without={}):
    """Writes the finished files anew with the trips chosen = {trip: [kinds of day]}. An empty prefix: the file is the country's own, stations and trips keep its ids.
    ticket: whether the Deutschlandticket holds on these trips, or a function that says it for a trip. without: {kind of day: [numbers of trips of ours that go]}; a station that loses its last call stays,
    with fewer served_days."""
    holds = ticket if callable(ticket) else lambda _: ticket
    fresh = {trip: timetable.calls[trip] for trip, kinds in chosen.items() if kinds}
    stops, parent, count = timetable.stops, timetable.parent, len(built.names)
    # stations: one per stop of the timetable file
    members = collections.defaultdict(set)
    for visits in fresh.values():
        for visit in visits:
            members[parent[visit[0]]].add(visit[0])
    metres = np.array([111195.0, 111195.0 * np.cos(np.radians(np.median(built.latitude)))])
    ground = np.c_[built.latitude, built.longitude] * metres
    tree = cKDTree(ground)
    number_of, new, joined = {}, [], collections.Counter()
    far = []
    for group in sorted(members):
        name, *middle = stops[group] if group in stops else (stops[min(members[group])][0], *np.mean([stops[stop][1:] for stop in members[group]], axis=0))
        middle = np.mean([stops[stop][1:] for stop in members[group]], axis=0)
        own = words(name)
        close = sorted((float(np.hypot(*(ground[other] - middle * metres))), other) for other in tree.query_ball_point(middle * metres, SAME_NAME_METRES))
        same = [(way, other) for way, other in close if own and (own <= words(built.names[other]) or (words(built.names[other]) <= own and len(words(built.names[other])) > 1))]
        place = [(way, other) for way, other in close if way <= SAME_PLACE_METRES]
        if group in by_hand:
            number, how = built.by_id[by_hand[group]], "by hand"
        elif not prefix and group in built.by_id:
            number, how = built.by_id[group], "same number"
        elif prefix and same:
            number, how = same[0][1], "same name"
        elif prefix and place:
            number, how = place[0][1], "same place"
            far.append(f"{name} = {built.names[number]} ({place[0][0]:.0f} m)")
        else:
            number, how = count + len(new), "new"
            new.append((f"{prefix}:{group}" if prefix else group, name, *middle))
        joined[how] += 1
        for stop in members[group]:
            number_of[stop] = number
    print("stations:", dict(joined), "| joined by place only:", "; ".join(far[:40]))
    all_names = built.names + [entry[1] for entry in new]
    all_latitude, all_longitude = np.r_[built.latitude, [entry[2] for entry in new]], np.r_[built.longitude, [entry[3] for entry in new]]
    places = Places({number: (all_names[number], float(all_latitude[number]), float(all_longitude[number])) for number in set(number_of.values())})

    # trips: runs of calls at one station become one call, lists get times that can be driven
    pieces, report = {}, collections.Counter()
    for trip, visits in fresh.items():
        rows = []
        for stop, arrive, leave_at, on, off in visits:
            station = number_of[stop]
            if rows and rows[-1][0] == station:
                rows[-1][2], rows[-1][3] = leave_at, on or rows[-1][3]
                rows[-1][4] = rows[-1][4] or off
            else:
                rows.append([station, arrive, leave_at, on, off])
        if len(rows) < 2:
            report["trips with one station only, left out"] += 1
            continue
        if any(b[1] < a[2] or a[2] < a[1] for a, b in zip(rows, rows[1:])):
            report["trips whose times run backwards, left out"] += 1
            continue
        written = [[number, row[0], row[1], row[2], "", 0] for number, row in enumerate(rows)]
        corrected, done = correct_trip(places, written, False, {number: (row[3], row[4]) for number, row in enumerate(rows)})
        parts = collections.defaultdict(list)
        for sequence, station, arrive, leave_at, _, piece, *narrower in corrected:
            parts[piece].append([station, arrive, leave_at, *(narrower[0] if narrower else rows[sequence][3:5])])
        pieces[trip] = [part for _, part in sorted(parts.items()) if len(part) > 1]
        for what in {entry[0] for entry in done}:
            report[f"corrected, {what}"] += 1
        for part in pieces[trip]:
            for a, b in zip(part, part[1:]):
                way = places.distance(a[0], b[0])
                if way > 3 and way * 3600 / max(b[1] - a[2] + 60, 1) > 90:
                    report[f"FAST: {timetable.line(trip)} {all_names[a[0]]} - {all_names[b[0]]} {way:.1f} km in {b[1] - a[2]} s"] += 1
    print("trips:", dict(report))

    os.makedirs(output, exist_ok=True)
    served = np.r_[built.stations["served_days"], np.zeros(len(new), dtype=np.uint8)]
    for bit, kind in enumerate(KINDS):
        header, day = built.days[kind]
        rows = [(trip, piece, part) for trip in pieces if kind in chosen[trip] for piece, part in enumerate(pieces[trip])]
        rows.sort(key=lambda row: (row[2][0][0], len(row[2]), [call[0] for call in row[2]], row[2][0][2], row[0], row[1]))
        hops = [(a, b) for _, _, part in rows for a, b in zip(part, part[1:])]
        lengths = np.r_[day["trip_hops"].astype(np.int64), [len(part) - 1 for _, _, part in rows]].astype(np.int64)
        begins = np.r_[0, np.cumsum(lengths)[:-1]]
        first = np.r_[day["trip_first_station"].astype(np.int64), [part[0][0] for _, _, part in rows]].astype(np.int64)
        order = np.argsort(first, kind="stable")
        order = order[~np.isin(order, without.get(kind, []))]
        row_of = np.repeat(begins[order] - np.r_[0, np.cumsum(lengths[order])[:-1]], lengths[order]) + np.arange(lengths[order].sum())
        waits = [0 if number == 0 else a[2] - a[1] for _, _, part in rows for number, a in enumerate(part[:-1])]
        more = {"hop_arrival_station": [b[0] for _, b in hops], "hop_ride": [b[1] - a[2] for a, b in hops], "hop_dwell": waits, "hop_flags": [int(a[3]) + 2 * int(b[4]) for a, b in hops], "hop_deutschlandticket": [holds(trip) for trip, _, part in rows for _ in part[1:]]}
        assert max(more["hop_ride"] + more["hop_dwell"], default=0) < 65535
        moved_to = np.full(lengths.sum(), -1)                      # the few hops listed apart keep their values under their new number
        moved_to[row_of] = np.arange(len(row_of))
        apart = {}
        for name, value in (("mismatch_hop", "mismatch_station"), ("long_ride_hop", "long_ride_seconds"), ("long_dwell_hop", "long_dwell_seconds")):
            places_now = moved_to[day[name].astype(np.int64)]
            still = np.argsort(places_now)[(places_now < 0).sum():]
            apart[name], apart[value] = places_now[still].astype(day[name].dtype), day[value][still]
        more_trips = {"trip_first_station": [part[0][0] for _, _, part in rows], "trip_start_time": [part[0][2] for _, _, part in rows], "trip_hops": [len(part) - 1 for _, _, part in rows],
                      "trip_mode": [1 if timetable.routes[timetable.trips[trip][0]][2] in (1, 109) or 400 <= timetable.routes[timetable.trips[trip][0]][2] < 700 else 0 for trip, _, _ in rows], "trip_deutschlandticket": [holds(trip) for trip, _, _ in rows]}
        assert set(day) <= set(more) | set(more_trips) | {"mismatch_hop", "mismatch_station", "long_ride_hop", "long_ride_seconds", "long_dwell_hop", "long_dwell_seconds"}, "a stream this program does not know"
        streams = {name: apart[name] if name in apart else np.r_[values, np.array(more[name], dtype=values.dtype)][row_of] if name in more else np.r_[values, np.array(more_trips[name], dtype=values.dtype)][order] if name in more_trips else values
                   for name, values in day.items()}
        keep = {name: value for name, value in header.items() if name not in ("content", "compression", "trip_count", "hop_count", "station_count")}
        write_container(f"{output}/service-day-{kind}.bin", "service-day", streams, True, **keep, station_count=count + len(new), trip_count=len(order), hop_count=len(row_of))
        lines = built.facts[kind] + ["\t".join([(f"{prefix}:{trip}" if prefix else trip) + (f"#{piece + 1}" if piece else ""), timetable.routes[timetable.trips[trip][0]][0], "", timetable.routes[timetable.trips[trip][0]][1], str(timetable.routes[timetable.trips[trip][0]][2]), str(timetable.routes[timetable.trips[trip][0]][2])]) for trip, piece, _ in rows]
        assert len(lines) == len(lengths)
        with open(f"{output}/trip-facts-{kind}.tsv.gz", "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", filename="", mtime=0) as handle:
            handle.write("\n".join([built.heading, *(lines[position] for position in order), ""]).encode())
        called = np.zeros(len(served), dtype=bool)
        called[streams["trip_first_station"]] = called[streams["hop_arrival_station"]] = called[streams["mismatch_station"]] = True
        served = np.where(called, served | 1 << bit, served & (255 - (1 << bit))).astype(np.uint8)
        print(f"{kind}: {len(rows):,} trips and {len(hops):,} hops more" + (f", {len(without[kind])} trips gone" if kind in without else ""))
    encoded = [entry[1].encode() for entry in new]
    streams = dict(built.stations)
    streams.update(latitude_e7=np.round(all_latitude * 1e7).astype("<i4"), longitude_e7=np.round(all_longitude * 1e7).astype("<i4"), train_station=np.r_[built.stations["train_station"], np.zeros(len(new), "u1")].astype("u1"),
                   served_days=served.astype("u1"), name_offsets=np.r_[built.stations["name_offsets"], built.stations["name_offsets"][-1] + np.cumsum([len(name) for name in encoded])].astype("<u4") if new else built.stations["name_offsets"],
                   names_utf8=np.r_[built.stations["names_utf8"], np.frombuffer(b"".join(encoded), "u1")].astype("u1"), change_row=np.r_[built.stations["change_row"], np.zeros(len(new), "u1")].astype("u1"))
    keep = {name: value for name, value in built.stations_header.items() if name not in ("content", "compression", "station_count")}
    write_container(f"{output}/stations.bin", "stations", streams, True, **keep, station_count=count + len(new))
    with open(f"{output}/station-ids.txt", "w", encoding="utf-8") as handle:
        handle.write("\n".join([*built.station_ids, *(entry[0] for entry in new), ""]))
    gaps_to_ours = [float(tree.query(np.array(entry[2:]) * metres)[0]) for entry in new]
    print("new stations within 60 m of one of ours:", "; ".join(f"{entry[1]} / {built.names[tree.query(np.array(entry[2:]) * metres)[1]]} {gap:.0f} m" for entry, gap in zip(new, gaps_to_ours) if gap < 60))
    print(f"{len(new)} new stations behind number {count - 1}")
