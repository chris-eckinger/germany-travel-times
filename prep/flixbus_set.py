"""The additional set "flixbus": FlixBus trips of the European file (ODbL) that no country's timetable has. Files of its own, never mixed with a country's.

  python3 -I prep/flixbus_set.py <unpacked European file> <country-data> <output folder> [<Monday> <Wednesday> <Friday> <Saturday> <Sunday>]

Run it again at every update of a country or of the file: what is missing is worked out anew. No country and no link is changed.
1. Days. For Monday to Thursday the real Wednesday counts, and a stop without a coach then that has some on at least two of the four days gets all coaches of the
   nearest running day (Thursday, Tuesday, Monday), with a way back; no tour twice. The rule of coach_days.py (DECISIONS.md, 23 December 2026).
2. Clock. The file is in UTC, our days are in German time. A trip that starts after midnight there belongs to the next day.
3. Only trips with a ride between two stops in countries of the site. They stay whole, abroad too.
4. Left out is a trip that one trip of a country's file has already at all its stops on the site: FlixBus or FlixTrain by operator or line, within SAME_METRES,
   the same minutes up to SAME_SECONDS. Left out too is one that a trip of the same line has at all these stops up to OTHER_SECONDS earlier or later: two versions of
   one tour. A trip held in part goes in whole. A trip may then stand twice; with the same minutes that makes no time wrong.
5. Waypoints ("Kornwestheim Pre Waypoint") are points of the route, no stops: nobody gets on or off, though the file allows it.
"""
import collections
import csv
import datetime
import glob
import gzip
import json
import os
import re
import sys

import numpy as np
import shapely
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from change_scheme import BUS, TRAIN, row_of
from container import read_container, write_container

KINDS = ["weekday", "friday", "saturday", "sunday"]
WEEK = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
SAME_METRES, SAME_SECONDS, OTHER_SECONDS, NEEDED, SAME_TOUR_SECONDS, DAY = 1000, 360, 1200, 2, 3 * 3600, 86400
OUTLINE_DEGREES = 0.005                                   # a stop on a quay or bridge just outside the simplified outline still belongs to the country
source, countries_folder, output = sys.argv[1:4]
monday, wednesday, friday, saturday, sunday = sys.argv[4:9] if len(sys.argv) > 4 else ("20270111", "20270113", "20270115", "20270116", "20270117")
as_date = lambda text: datetime.datetime.strptime(text, "%Y%m%d").date()
as_text = lambda date: date.strftime("%Y%m%d")
rows = lambda name: csv.DictReader(open(f"{source}/{name}.txt", encoding="utf-8-sig", newline=""))
clock = lambda text: sum(int(part) * unit for part, unit in zip(text.split(":"), (3600, 60, 1)))

# the file
assert {row["agency_timezone"] for row in rows("agency")} == {"UTC"}
assert all(int(date[4:6]) in (1, 2, 11, 12) for date in (monday, wednesday, friday, saturday, sunday)), "German summer time is two hours ahead of UTC"
routes = {row["route_id"]: row for row in rows("routes")}
stops = list(rows("stops"))
number_of = {row["stop_id"]: number for number, row in enumerate(stops)}
latitude, longitude = (np.array([float(row[name]) for row in stops]) for name in ("stop_lat", "stop_lon"))
calendar, exceptions = {row["service_id"]: row for row in rows("calendar")}, collections.defaultdict(dict)
for row in rows("calendar_dates"):
    exceptions[row["date"]][row["service_id"]] = row["exception_type"] == "1"
trips, calls = {row["trip_id"]: row for row in rows("trips")}, collections.defaultdict(list)
for row in rows("stop_times"):
    number = number_of[row["stop_id"]]
    is_stop = "waypoint" not in stops[number]["stop_name"].lower()
    calls[row["trip_id"]].append((int(row["stop_sequence"]), number, clock(row["arrival_time"]) + 3600, clock(row["departure_time"]) + 3600,
                                  is_stop and row["pickup_type"] != "1", is_stop and row["drop_off_type"] != "1"))
calls = {trip: [visit[1:] for visit in sorted(visits)] for trip, visits in calls.items()}


def on_date(date):
    """{(trip, seconds to add)}: what starts on this date by the German clock."""
    found = set()
    for back in (0, 1, 2):
        text = as_text(as_date(date) - datetime.timedelta(back)); weekday = WEEK[as_date(text).weekday()]
        for trip, row in trips.items():
            service = row["service_id"]; regular = calendar.get(service)
            runs = exceptions[text].get(service, regular is not None and regular[weekday] == "1" and regular["start_date"] <= text <= regular["end_date"])
            if runs and back * DAY <= calls[trip][0][2] < (back + 1) * DAY:
                found.add((trip, -back * DAY))
    return found


# the countries of the site
points, where = shapely.points(longitude, latitude), np.full(len(stops), "", dtype=object)
countries = sorted(name for name in os.listdir(countries_folder) if os.path.exists(f"{countries_folder}/{name}/built/stations.bin"))
for near in (0, OUTLINE_DEGREES):
    for country in countries:
        path = glob.glob(f"{countries_folder}/{country}/land.geojson*")[0]
        outline = json.load(gzip.open(path, "rt") if path.endswith(".gz") else open(path))
        shape = shapely.union_all([shapely.from_geojson(json.dumps(part["geometry"])) for part in outline["features"]]) if "features" in outline else shapely.from_geojson(json.dumps(outline.get("geometry", outline)))
        shapely.prepare(shape)
        where[(shapely.dwithin(shape, points, near) if near else shapely.intersects(shape, points)) & (where == "")] = country


def on_site(trip):
    """Its stops on the site where one can get on or off, if a ride between two of them is possible."""
    on = [place for place, visit in enumerate(calls[trip]) if visit[3] and where[visit[0]]]
    off = [place for place, visit in enumerate(calls[trip]) if visit[4] and where[visit[0]]]
    return {calls[trip][place][0] for place in on + off} if on and off and on[0] < off[-1] else set()


useful = {trip: found for trip in calls if (found := on_site(trip))}
chosen = {kind: {one for one in on_date(date) if one[0] in useful} for kind, date in zip(KINDS, (wednesday, friday, saturday, sunday))}

# Monday to Thursday
week = [as_text(as_date(monday) + datetime.timedelta(number)) for number in range(4)]
assert week[2] == wednesday
running = {date: {one for one in on_date(date) if one[0] in useful} for date in week}
at = collections.defaultdict(lambda: collections.defaultdict(set))
for date in week:
    for one in running[date]:
        for stop in useful[one[0]]:
            at[stop][date].add(one)


def direction(a, b):
    order_a, order_b = ([visit[0] for visit in calls[one[0]]] for one in (a, b))
    common = [order_b.index(stop) for stop in order_a if stop in order_b]
    return 0 if trips[a[0]]["route_id"] != trips[b[0]]["route_id"] or len(common) < 2 else 1 if common[0] < common[-1] else -1


begins = lambda one: calls[one[0]][0][2] + one[1]
served = {stop for one in chosen["weekday"] for stop in useful[one[0]]}
without, added = [stop for stop in at if stop not in served and sum(bool(at[stop][date]) for date in week) >= NEEDED], set()
for stop in without:
    dates = [date for date in (week[3], week[1], week[0]) if at[stop][date]]
    found = set(at[stop][dates[0]])
    for one in sorted(found):
        if not any(direction(one, other) == -1 for other in found):
            found |= next((back for date in dates if (back := {other for other in at[stop][date] if direction(one, other) == -1})), set())
    added |= found
added = {one for one in added if not any(direction(one, other) == 1 and abs(begins(one) - begins(other)) <= SAME_TOUR_SECONDS for other in chosen["weekday"])}
print(f"Monday to Thursday: {len(chosen['weekday']):,} trips of the Wednesday, {len(added):,} added for {len(without)} stops without a coach that day; the four days: {[len(running[date]) for date in week]}")
chosen["weekday"] |= added

# what the countries have
flat = lambda north, east: np.c_[np.asarray(north) * 111195, np.asarray(east) * 111195 * np.cos(np.radians(np.asarray(north)))]
tree = cKDTree(flat(latitude, longitude))


bare = lambda line: re.sub("[^0-9A-Z]", "", line.upper().replace("FLIXBUS", "").replace("FLIXTRAIN", ""))


def held(kind, wanted):
    """{trip: "whole", "other" (the same tour at other minutes) or "part"}"""
    visits_at, result = collections.defaultdict(list), {}
    for one in wanted:
        for stop, arrives, leaves, *_ in calls[one[0]]:
            visits_at[stop].append((one, arrives + one[1], leaves + one[1]))
    for country in countries:
        folder = f"{countries_folder}/{country}/built"
        heading, *facts = gzip.open(f"{folder}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8").read().rstrip("\n").split("\n")
        line, operator = (heading.split("\t").index(name) for name in ("line", "operator"))
        ours = [number for number, fact in enumerate(facts) if re.search("flix", " ".join(fact.split("\t")[column] for column in (line, operator)), re.I)]
        if not ours:
            continue
        day, stations = read_container(f"{folder}/service-day-{kind}.bin")[1], read_container(f"{folder}/stations.bin")[1]
        near = {}
        places = flat(stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7)
        first = np.r_[0, np.cumsum(day["trip_hops"].astype(np.int64))]
        ride, dwell = day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64)
        ride[day["long_ride_hop"]], dwell[day["long_dwell_hop"]] = day["long_ride_seconds"], day["long_dwell_seconds"]
        for number in ours:
            time, met, close = int(day["trip_start_time"][number]), collections.defaultdict(set), collections.defaultdict(set)
            its_line = bare(facts[number].split("\t")[line])
            visits = [(int(day["trip_first_station"][number]), time)]
            for hop in range(first[number], first[number + 1]):
                time += int(dwell[hop] + ride[hop]); visits.append((int(day["hop_arrival_station"][hop]), time))
            for station, time in visits:
                if station not in near:
                    near[station] = tree.query_ball_point(places[station], SAME_METRES)
                for stop in near[station]:
                    for one, arrives, leaves in visits_at[stop]:
                        if arrives - SAME_SECONDS <= time <= leaves + SAME_SECONDS:
                            met[one].add(stop)
                        if arrives - OTHER_SECONDS <= time <= leaves + OTHER_SECONDS and bare(routes[trips[one[0]]["route_id"]]["route_short_name"]) == its_line:
                            close[one].add(stop)
            for one, there in met.items():
                there &= useful[one[0]]
                if there == useful[one[0]]: result[one] = "whole"
                elif len(there) >= 2: result.setdefault(one, "part")
            for one, there in close.items():
                if there >= useful[one[0]] and result.get(one) != "whole": result[one] = "other"
    return result


days = {}
for kind in KINDS:
    state = held(kind, chosen[kind])
    days[kind] = sorted(one for one in chosen[kind] if state.get(one) not in ("whole", "other"))
    crossing = sum(len({where[stop] for stop in useful[one[0]]}) > 1 for one in days[kind])
    print(f"{kind}: {len(chosen[kind]):,} trips with a ride on the site, {sum(value == 'whole' for value in state.values()):,} whole in a country's file, {sum(value == 'other' for value in state.values())} there at other minutes, {len(days[kind]):,} go into the set "
          f"({sum(value == 'part' for value in state.values()):,} of them held in part, {crossing:,} across a border)")

# stops and days
used = sorted({visit[0] for kind in KINDS for one in days[kind] for visit in calls[one[0]]})
new_number = {stop: number for number, stop in enumerate(used)}
names = [stops[stop]["stop_name"].encode() for stop in used]
served_days = np.zeros(len(used), dtype=np.uint8)
os.makedirs(output, exist_ok=True)
fast, train_stops = collections.Counter(), set()
for bit, kind in enumerate(KINDS):
    first, start, hops, arrive, rides, dwells, flags, facts, trains = [], [], [], [], [], [], [], [], []
    for one in days[kind]:
        trip, shift = one
        visits, route = calls[trip], routes[trips[trip]["route_id"]]
        assert len(visits) > 1 and all(a[2] <= b[1] for a, b in zip(visits, visits[1:])) and all(visit[1] <= visit[2] for visit in visits), trip
        first.append(new_number[visits[0][0]]); start.append(visits[0][2] + shift); hops.append(len(visits) - 1); trains.append(route["route_type"] == "2")
        for number, (a, b) in enumerate(zip(visits, visits[1:])):
            arrive.append(new_number[b[0]]); rides.append(b[1] - a[2]); dwells.append(a[2] - a[1] if number else 0); flags.append(a[3] | b[4] << 1)
            metres = float(np.linalg.norm(tree.data[a[0]] - tree.data[b[0]]))
            if route["route_type"] != "2" and metres > 5000 and metres / max(b[1] - a[2], 1) > 100 / 3.6: fast[(stops[a[0]]["stop_name"], stops[b[0]]["stop_name"], round(metres / 1000), (b[1] - a[2]) // 60)] += 1
        for visit in visits: served_days[new_number[visit[0]]] |= 1 << bit
        facts.append("\t".join([trip, route["route_short_name"], "", "FlixTrain" if trains[-1] else "FlixBus", route["route_type"], route["route_type"]]))
    for one, train in zip(days[kind], trains):
        train_stops.update(new_number[visit[0]] for visit in calls[one[0]] if train)
    if any(trains): print(f"{kind}: {sum(trains)} FlixTrains:", "; ".join(f"{routes[trips[one[0]]['route_id']]['route_short_name']} {stops[calls[one[0]][0][0]]['stop_name']} {begins(one) // 3600}:{begins(one) // 60 % 60:02}" for one, train in zip(days[kind], trains) if train))
    assert max(rides) < 65535 and max(dwells) < 65535
    empty = np.zeros(0, dtype="<i4")
    write_container(f"{output}/service-day-{kind}.bin", "service-day", {
        "trip_first_station": np.array(first, "<i4"), "trip_start_time": np.array(start, "<i4"), "trip_hops": np.array(hops, "<u2"), "hop_arrival_station": np.array(arrive, "<i4"),
        "hop_ride": np.array(rides, "<u2"), "hop_dwell": np.array(dwells, "<u2"), "hop_flags": np.array(flags, "u1"), "trip_deutschlandticket": np.zeros(len(first), "u1"),
        "trip_mode": np.where(trains, TRAIN, BUS).astype("u1"), "mismatch_hop": empty, "mismatch_station": empty, "long_ride_hop": empty, "long_ride_seconds": empty, "long_dwell_hop": empty,
        "long_dwell_seconds": empty, "hop_deutschlandticket": np.zeros(len(arrive), "u1"), "trip_source": np.zeros(len(first), "u1")}, True,
        service_date=int(dict(zip(KINDS, (wednesday, friday, saturday, sunday)))[kind]), fill_date=0, train_date=0, station_count=len(used), trip_count=len(first), hop_count=len(arrive))
    with open(f"{output}/trip-facts-{kind}.tsv.gz", "wb") as target, gzip.GzipFile(fileobj=target, mode="wb", mtime=0, filename="") as handle:
        handle.write(("\n".join(["trip_id\tline\ttrain_number\toperator\troute_type_basic\troute_type_original", *facts]) + "\n").encode())
# a stop with trains takes the change time of the country's station there
rows_used, row_of_stop, spots = [row_of(0, 0)], np.zeros(len(used), dtype="u1"), tree.data[used]
for country in countries if train_stops else []:
    stations = read_container(f"{countries_folder}/{country}/built/stations.bin")[1]
    trains_there = np.flatnonzero(stations["train_station"])
    if not len(trains_there): continue
    distance, nearest = cKDTree(flat(stations["latitude_e7"][trains_there] / 1e7, stations["longitude_e7"][trains_there] / 1e7)).query(spots)
    for stop in train_stops:
        if where[used[stop]] == country and distance[stop] <= SAME_METRES / 2:
            row = tuple(stations["change_rows"].reshape(-1, 4)[stations["change_row"][trains_there[nearest[stop]]]].tolist())
            if row not in rows_used: rows_used.append(row)
            row_of_stop[stop] = rows_used.index(row)
print(f"stops with trains: {len(train_stops)}, change times: {[(rows_used[row], int((row_of_stop == row).sum())) for row in range(len(rows_used))]}")
write_container(f"{output}/stations.bin", "stations", {
    "latitude_e7": np.rint(latitude[used] * 1e7).astype("<i4"), "longitude_e7": np.rint(longitude[used] * 1e7).astype("<i4"), "train_station": np.isin(np.arange(len(used)), list(train_stops)).astype("u1"), "served_days": served_days,
    "name_offsets": np.r_[0, np.cumsum([len(name) for name in names])].astype("<u4"), "names_utf8": np.frombuffer(b"".join(names), "u1"), "change_row": row_of_stop,
    "change_rows": np.array(rows_used, "<i4").ravel()}, True, station_count=len(used))
feed = next(rows("feed_info"), {}) if os.path.exists(f"{source}/feed_info.txt") else {}
json.dump({
    "key": "flixbus", "countries": [name for name in countries if (where[used] == name).any()], "name": "FlixBus and FlixTrain",
    "sources": [{"publisher": "Flixbus France (FlixMobility Tech GmbH)", "database": "Horaires théoriques du réseau européen FlixBus et FlixTrain",
                 "url": "https://transport.data.gouv.fr/datasets/flixbus-horaires-theoriques-du-reseau-europeen-1", "licence": "ODbL 1.0", "licence_url": "https://opendatacommons.org/licenses/odbl/1-0/",
                 "version": feed.get("feed_version", ""), "valid": [feed.get("feed_start_date", ""), feed.get("feed_end_date", "")],
                 "notice": "Contains information from the European timetable of FlixBus and FlixTrain, which is made available here under the Open Database License (ODbL) 1.0."}],
    "notes": ["Changed: only trips that no country's timetable has already, times in German time, points of the route that are no stops without boarding. These files are under the ODbL 1.0 too. The script is public: prep/flixbus_set.py."],
    "stops_by_country": {name or "elsewhere": int((where[used] == name).sum()) for name in ["", *countries] if (where[used] == name).any()}}, open(f"{output}/set.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(f"{len(used):,} stops, {int((where[used] != '').sum()):,} of them in countries of the site")
print("faster than 100 km/h in a straight line over more than 5 km:", fast.most_common(12) or "none")
