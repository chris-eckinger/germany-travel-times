"""Finds, trip by trip, what a country's finished days lack and another open timetable file has, and adds it. When unsure a trip stays out and is counted.

  python3 -I prep/missing_trips.py <country> <built folder> <settings.json> <timetable.zip> <list.tsv.gz> [<output folder>]      (from the repository folder)

add_lines.py judges whole lines of a few districts; this program is for files of whole states. It always writes the list: every trip that is missing, with its
line, kinds of day, first and last stop and start. With <output folder> it also writes the days (add_trips of built_trips.py: stations, places, times).

Not looked at: trains, buses that replace trains, coaches, ships. For every other trip of the dates, against our trips of the same kind of day:
 double   one trip of ours, or the trips of ours with its line number together (we may have it in two pieces), calls within METRES and SECONDS at SURE of its calls
 unsure   the same at HALF of its calls; or one trip of ours at SURE of its calls within LOOSE_SECONDS (another edition of it);
          or half of the line's trips are double or unsure (we have the line, the rest differs for a reason);
          or ours has the line number at the line's stops with at least half as many trips (another edition of the line);
          or ours drives the same way, with any number and at any time: trips of ours call at SURE of its stops, at least half as many as the line has on this way;
          or a call lies outside the country (the neighbour's file may have it), or the operator is named in "foreign_operators"
          or a ride of more than 3 km that no bus can make in its minutes (TOO_FAST_KMH)
 twice    a second trip of the file itself that is the same by these rules
 missing  all others
Settings: {"prefix": "nahsh", "dates": {"weekday": "20270113", ...}, "only_lines": [...], "only_operators": [...], "foreign_operators": [...], "only_box": [south, west, north, east], "licence": ..., "credit": ...}; only_lines are numbers.
Deutschlandticket: holds on all of them, as prep/ticket_coverage.py says for buses, trams and lines on demand.
"""
import array
import collections
import csv
import datetime
import gzip
import io
import json
import os
import re
import sys
import zipfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np
import shapely
from scipy.spatial import cKDTree

from built_trips import KINDS, WEEK, Built, add_trips, seconds

METRES, SECONDS, LOOSE_SECONDS, SURE, HALF = 350, 60, 600, 0.8, 0.5
TOO_FAST_KMH = 105                                                       # in a straight line, with a minute to spare
CHUNK = 4000                                                             # trips compared at a time
country, built_folder, settings_path, zip_path, list_path = sys.argv[1:6]
output = sys.argv[6] if len(sys.argv) > 6 else None
settings = json.load(open(settings_path, encoding="utf-8"))
dates = settings["dates"]
archive = zipfile.ZipFile(zip_path)


def table(name):
    if name in archive.namelist():
        yield from csv.DictReader(io.TextIOWrapper(archive.open(name), "utf-8-sig", newline=""))


def plain_type(number):
    """The basic route type, or None for what is not looked at."""
    if number in (0, 1, 3, 5, 6, 7, 11):
        return number
    if 400 <= number < 500:
        return 1
    if 900 <= number < 1000:
        return 0
    if number == 1400:
        return 7
    return 3 if number == 800 or 700 <= number < 800 and number != 714 or 1500 <= number < 1600 else None


def number_of_line(name):
    """"Bus 0420a (VDR 501)" -> "420": the first figures alone, for one file writes RNV 20, 7623A or R 35 where the other writes 20, 7623 or 35."""
    found = re.search(r"\d+", re.sub(r"\(.*?\)", "", name))
    return found.group().lstrip("0") if found else " ".join(name.upper().split())


class Source:
    """The trips of the dates as arrays: owner, stop and arrival of every call. Has what add_trips needs once choose() was called."""
    def __init__(self):
        active = {kind: set() for kind in dates}
        for row in table("calendar.txt"):
            for kind, date in dates.items():
                if row["start_date"] <= date <= row["end_date"] and row[WEEK[datetime.datetime.strptime(date, "%Y%m%d").weekday()]] == "1":
                    active[kind].add(row["service_id"])
        for row in table("calendar_dates.txt"):
            for kind, date in dates.items():
                if row["date"] == date:
                    (active[kind].add if row["exception_type"] == "1" else active[kind].discard)(row["service_id"])
        assert not any(True for _ in table("frequencies.txt")), "trips given by their headway are not read here"
        operators = {row.get("agency_id", ""): " ".join(row["agency_name"].split()) for row in table("agency.txt")}
        rail = {row["agency_id"] for row in table("routes.txt") if int(row["route_type"]) == 2 or 100 <= int(row["route_type"]) < 200}
        buses = collections.Counter(row["agency_id"] for row in table("routes.txt") if plain_type(int(row["route_type"])) == 3)
        railways = {agency for agency in rail if re.search(r"bahn|\bDB Regio AG|enno|erixx|metronom|cantus|\bDB AG|vlexx|\bStart\b", operators[agency]) and buses[agency] <= 20 and not re.search(r"Verkehrs", operators[agency])}
        only, self.routes, self.trips, self.left = set(settings.get("only_lines", [])), {}, {}, collections.Counter()
        for row in table("routes.txt"):
            kind, line = plain_type(int(row["route_type"])), row["route_short_name"] or row.get("route_long_name", "")
            if only and line not in only or settings.get("only_operators") and operators.get(row.get("agency_id", ""), "") not in settings["only_operators"]:
                continue
            replaces = row["route_type"] == "714" or kind == 3 and re.search(r"\bSEV\b|Schienenersatz|^(S|RB|RE) ?\d+E$", line) or kind == 3 and row["agency_id"] in railways
            coach = re.search(r"flix|blablacar", operators.get(row["agency_id"], "").lower())
            why = "buses instead of trains" if replaces else "coaches" if coach else None if kind is not None else "ships" if row["route_type"] in ("4", "1000", "1200") else "trains, coaches and others"
            self.routes[row["route_id"]] = (line, operators.get(row.get("agency_id", ""), ""), kind if why is None else why)
        for row in table("trips.txt"):
            if row["route_id"] in self.routes:
                kinds = [kind for kind in dates if row["service_id"] in active[kind]]
                if kinds:
                    if isinstance(self.routes[row["route_id"]][2], str):
                        self.left[self.routes[row["route_id"]][2]] += len(kinds)
                    else:
                        self.trips[row["trip_id"]] = (row["route_id"], kinds)
        self.stops, self.parent = {}, {}
        for row in table("stops.txt"):
            if row["stop_lat"] and row["stop_lon"]:
                self.stops[row["stop_id"]] = (" ".join(row["stop_name"].split()), float(row["stop_lat"]), float(row["stop_lon"]))
            self.parent[row["stop_id"]] = row.get("parent_station") or ":".join(row["stop_id"].split(":")[:3])
        self.stop_ids = list(self.stops)
        position = {stop: number for number, stop in enumerate(self.stop_ids)}
        self.trip_ids = list(self.trips)
        order = {trip: number for number, trip in enumerate(self.trip_ids)}
        columns = [array.array("i") for _ in range(5)]
        for row in self.rows():
            trip = order.get(row[self.at["trip_id"]])
            if trip is not None:
                came, went = row[self.at["arrival_time"]] or row[self.at["departure_time"]], row[self.at["departure_time"]] or row[self.at["arrival_time"]]
                for column, value in zip(columns, (trip, int(row[self.at["stop_sequence"]]), position[row[self.at["stop_id"]]], seconds(came), seconds(went))):
                    column.append(value)
        owner, sequence, stop, came, went = (np.frombuffer(column, dtype="i4") for column in columns)
        sort = np.lexsort((sequence, owner))
        self.owner, self.stop, self.moment = owner[sort], stop[sort], came[sort]
        first = np.r_[True, self.owner[1:] != self.owner[:-1]]
        self.moment = np.where(first, went[sort], self.moment)           # as in our days: the start, then the arrivals
        self.count = np.bincount(self.owner, minlength=len(self.trip_ids))

    def rows(self):
        reader = csv.reader(io.TextIOWrapper(archive.open("stop_times.txt"), "utf-8-sig", newline=""))
        self.at = {name: number for number, name in enumerate(next(reader))}
        yield from reader

    def line(self, trip):
        return "/".join(self.routes[self.trips[trip][0]][:2])

    def choose(self, wanted):
        """Reads the calls of these trips in full, as add_trips wants them."""
        found = collections.defaultdict(list)
        for row in self.rows():
            if row[self.at["trip_id"]] in wanted:
                value = lambda name: row[self.at[name]] if name in self.at else ""
                found[value("trip_id")].append((int(value("stop_sequence")), value("stop_id"), value("arrival_time") or value("departure_time"), value("departure_time") or value("arrival_time"),
                                                (value("pickup_type") or "0") != "1", (value("drop_off_type") or "0") != "1"))
        self.calls = {trip: [(stop, seconds(came), seconds(went), on, off) for _, stop, came, went, on, off in sorted(visits)] for trip, visits in found.items()}


def spread(starts, ends):
    """All numbers from starts to ends, and which row each belongs to."""
    length = np.maximum(ends - starts, 0)
    row = np.repeat(np.arange(len(length)), length)
    return row, np.arange(length.sum()) - np.repeat(np.cumsum(length) - length, length) + np.repeat(starts, length)


class Calls:
    """The calls of one side, sorted by place and time, to be asked who calls near a place at a time."""
    def __init__(self, place, moment, owner):
        self.key = place.astype(np.int64) * 1_000_000 + moment
        order = np.argsort(self.key, kind="stable")
        self.key, self.owner = self.key[order], owner[order]

    def near(self, call, place, moment, window):
        """(call, owner) pairs, each once."""
        key = place.astype(np.int64) * 1_000_000 + moment
        row, found = spread(np.searchsorted(self.key, key - window), np.searchsorted(self.key, key + window, side="right"))
        return np.unique(np.c_[call[row], self.owner[found]], axis=0)


def shares(pairs, trip_of_call, count):
    """Per (trip, owner): how many calls of the trip the owner meets."""
    both, met = np.unique(np.c_[trip_of_call[pairs[:, 0]], pairs[:, 1]], axis=0, return_counts=True)
    return both, met / count[both[:, 0]]


source = Source()
built = Built(built_folder)
print(f"{zip_path.split('/')[-1]}: {len(source.trip_ids):,} trips looked at, {len(source.owner):,} calls; not looked at, trips x days: {dict(source.left)}")
points = np.array([source.stops[stop][1:] for stop in source.stop_ids])
outline = shapely.geometry.shape(json.load(gzip.open(f"country-data/{country}/land.geojson.gz", "rt"))["geometry"]).buffer(0.003)
shapely.prepare(outline)
abroad = ~shapely.contains_xy(outline, points[:, 1], points[:, 0])
outside = np.zeros(len(source.trip_ids), dtype=bool)
outside[source.owner[abroad[source.stop]]] = True
outside |= np.array([source.routes[source.trips[trip][0]][1] in settings.get("foreign_operators", []) for trip in source.trip_ids])
between = np.hypot(*((points[source.stop[1:]] - points[source.stop[:-1]]) * [1, np.cos(np.radians(points[:, 0].mean()))] * 111.195).T)
fast = (source.owner[1:] == source.owner[:-1]) & (between > 3) & (between * 3600 > np.maximum(np.diff(source.moment) + 60, 1) * TOO_FAST_KMH)
hurried = np.zeros(len(source.trip_ids), dtype=bool)
hurried[source.owner[1:][fast]] = True
if "only_box" in settings:
    south, west, north, east = settings["only_box"]
    beside = np.bincount(source.owner, ((points[:, 0] < south) | (points[:, 0] > north) | (points[:, 1] < west) | (points[:, 1] > east))[source.stop], minlength=len(source.trip_ids)) * 2 > source.count
else:
    beside = np.zeros(len(source.trip_ids), dtype=bool)
middle = np.cos(np.radians(points[:, 0].mean()))
scaled = lambda latitude, longitude: np.c_[latitude, longitude * middle] * 111195.0
stations, theirs = cKDTree(scaled(built.latitude, built.longitude)), scaled(points[:, 0], points[:, 1])


def neighbours(tree):
    lists = tree.query_ball_point(theirs, METRES)
    return np.r_[0, np.cumsum([len(entry) for entry in lists])].astype(np.int64), np.fromiter((other for entry in lists for other in entry), dtype=np.int64)


ours_near, their_near = neighbours(stations), neighbours(cKDTree(theirs))
line_of = np.array([source.line(trip) for trip in source.trip_ids])
lines, line_number = np.unique(line_of, return_inverse=True)
plain_of = np.array([number_of_line(source.routes[source.trips[trip][0]][0]) for trip in source.trip_ids])
words = {}
word = lambda name: words.setdefault(name, len(words))
plain_number = np.array([word(name) for name in plain_of])
begins = np.r_[0, np.cumsum(source.count)]
editions = np.array([], dtype=np.int64)                                  # lines that are another edition of ours on Monday to Thursday: on the other days too
verdicts, chosen, table_of_lines = {}, collections.defaultdict(list), collections.defaultdict(collections.Counter)


def compare(trips, side, near, windows):
    """For the trips the best shares per window: (one owner alone), and the pairs of the first window."""
    row, call = spread(begins[trips], begins[trips + 1])
    at, place = spread(near[0][source.stop[call]], near[0][source.stop[call] + 1])
    return [side.near(call[at], near[1][place], source.moment[call[at]], window) for window in windows]


for kind in KINDS:
    if kind not in dates:
        continue
    here = np.array([number for number, trip in enumerate(source.trip_ids) if kind in source.trips[trip][1] and not beside[number] and source.count[number] > 1], dtype=np.int64)
    day = built.days[kind][1]
    first_hop, trip_of, arrives = built.times(kind)
    mine = Calls(np.r_[day["hop_arrival_station"], day["trip_first_station"]], np.r_[arrives, day["trip_start_time"]], np.r_[trip_of, np.arange(len(first_hop))])
    del trip_of, arrives, first_hop
    numbers = np.array([word(number_of_line(line.split("/")[0])) for line in built.lines(kind)])
    state = np.full(len(source.trip_ids), "", dtype="U40")
    for start in range(0, len(here), CHUNK):
        part = here[start:start + CHUNK]
        strict, loose = compare(part, mine, ours_near, (SECONDS, LOOSE_SECONDS))
        both, share = shares(strict, source.owner, source.count)
        alone = np.zeros(len(source.trip_ids))
        np.maximum.at(alone, both[:, 0], share)
        same = strict[numbers[strict[:, 1]] == plain_number[source.owner[strict[:, 0]]]]
        together = np.bincount(source.owner[np.unique(same[:, 0])], minlength=len(alone)) / np.maximum(source.count, 1)
        near, near_share = shares(loose, source.owner, source.count)
        edition = np.zeros(len(alone))
        np.maximum.at(edition, near[:, 0], near_share)
        best = np.maximum(alone, together)[part]
        state[part] = np.select([best >= SURE, best >= HALF, edition[part] >= SURE], ["double", "unsure: half of it is ours", "unsure: ours within ten minutes"], "missing")
    # whole lines: do we have the line, or another edition of it?
    total, twin = np.bincount(line_number[here], minlength=len(lines)), np.bincount(line_number[here], state[here] != "missing", minlength=len(lines))
    rest = (2 * twin >= total)[line_number] & (state == "missing")
    state[rest] = "unsure: rest of a line of ours"
    stations_of_ours = np.r_[day["hop_arrival_station"], day["trip_first_station"]].astype(np.int64)
    owners_of_ours = np.r_[np.repeat(np.arange(len(numbers)), day["trip_hops"]), np.arange(len(numbers))]
    by_number = np.argsort(numbers, kind="stable")
    for line in np.unique(line_number[state == "missing"]):
        own = np.flatnonzero((line_number == line) & (state == "missing"))
        number = plain_number[own[0]]
        rivals = by_number[np.searchsorted(numbers[by_number], number):np.searchsorted(numbers[by_number], number, side="right")]
        if not len(rivals):
            continue
        calls = np.unique(np.concatenate([source.stop[begins[trip]:begins[trip + 1]] for trip in own]))
        _, place = spread(ours_near[0][calls], ours_near[0][calls + 1])
        among = np.isin(owners_of_ours, rivals)
        met = np.isin(stations_of_ours[among], np.unique(ours_near[1][place]))
        shared = np.bincount(owners_of_ours[among], met, minlength=len(numbers))[rivals] / (day["trip_hops"][rivals] + 1)
        if 2 * (shared >= HALF).sum() >= len(own):
            state[own] = "unsure: another edition of our line"
    if kind == "weekday":
        editions = np.unique(line_number[state == "unsure: another edition of our line"])
    state[(state == "missing") & np.isin(line_number, editions)] = "unsure: another edition of our line"
    ways = collections.defaultdict(list)
    for trip in np.flatnonzero(state == "missing").tolist():
        ways[line_number[trip], tuple(np.unique(source.stop[begins[trip]:begins[trip + 1]]).tolist())].append(trip)
    by_station = np.argsort(stations_of_ours, kind="stable")
    sorted_stations = stations_of_ours[by_station]
    for (_, way), own in ways.items():
        way, own = np.array(way), np.array(own)
        at, place = spread(ours_near[0][way], ours_near[0][way + 1])
        place = ours_near[1][place]
        row, found = spread(np.searchsorted(sorted_stations, place), np.searchsorted(sorted_stations, place, side="right"))
        met = np.unique(at[row] * len(numbers) + owners_of_ours[by_station[found]]) % len(numbers)
        if 2 * (np.unique(met, return_counts=True)[1] >= SURE * len(way)).sum() >= len(own):
            state[own] = "unsure: ours drives the same way"
    state[(state == "missing") & outside] = "unsure: calls abroad"
    state[(state == "missing") & hurried] = "unsure: a ride no bus can make"
    # the same trip twice in the file
    left = np.flatnonzero(state == "missing")
    if len(left):
        row, call = spread(begins[left], begins[left + 1])
        itself = Calls(source.stop[call], source.moment[call], source.owner[call])
        both, share = shares(compare(left, itself, their_near, (SECONDS,))[0], source.owner, source.count)
        keep = both[:, 0] != both[:, 1]
        worse = collections.defaultdict(list)
        for (one, other), part in zip(both[keep].tolist(), share[keep].tolist()):
            if part >= SURE or part >= HALF and plain_number[one] == plain_number[other]:
                worse[one].append(other)
        gone = set()
        for trip in sorted(worse, key=lambda number: (source.count[number], source.trip_ids[number])):      # the shorter one goes
            if any(other not in gone for other in worse[trip]):
                gone.add(trip)
                state[trip] = "twice in the file"
    for trip in here.tolist():
        table_of_lines[str(line_of[trip])][str(state[trip])] += 1
        if state[trip] == "missing":
            chosen[source.trip_ids[trip]].append(kind)
    verdicts[kind] = collections.Counter(state[here].tolist())
    print(f"{kind}: {dict(verdicts[kind].most_common())}", flush=True)
    unsure_lines = collections.Counter(line_of[here][state[here] == "unsure: another edition of our line"].tolist())
    print("  other editions:", dict(unsure_lines.most_common(12)))
    del mine, stations_of_ours, owners_of_ours

source.choose(set(chosen))
with gzip.open(list_path, "wt", encoding="utf-8") as handle:
    handle.write("trip\tline\toperator\tkinds\tcalls\tfirst stop\tstart\tlast stop\n")
    for trip in sorted(chosen, key=lambda trip: (source.line(trip), source.calls[trip][0][2], trip)):
        visits = source.calls[trip]
        line, operator, _ = source.routes[source.trips[trip][0]]
        handle.write("\t".join([trip, line, operator, ",".join(chosen[trip]), str(len(visits)), source.stops[visits[0][0]][0], f"{visits[0][2] // 3600:02}:{visits[0][2] % 3600 // 60:02}", source.stops[visits[-1][0]][0]]) + "\n")
added = {line: count for line, count in table_of_lines.items() if count["missing"]}
print(f"{len(chosen):,} trips of {len(added)} lines are missing; the largest lines, trips x days:")
for line, count in sorted(added.items(), key=lambda entry: -entry[1]["missing"])[:60]:
    print(f"  {line}: {dict(count.most_common())}")
if output:
    add_trips(built, source, chosen, output, settings["prefix"], settings.get("stations", {}), 1)
