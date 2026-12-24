"""Long-distance coaches on the day for Monday to Thursday, on a country's finished files.

  python3 -I prep/coach_days.py <built folder> <timetable.zip> <Monday> <Tuesday> <Wednesday> <Thursday> <operators, a regular expression> [<output folder>]
      [--land <outline of the country>] [--neighbours <country>=<built folder>[=<outline>],...]   (the outline only names the border in the table; <country>==<outline> without a file)

Why: one Wednesday stands for Monday to Thursday. Buses and trains run alike on these days, long-distance coaches do not: many skip Wednesday, the weakest day of
the week. In Germany 377 coach trips run on Wednesday 13 January 2027 and 471 on the average of the four days.
The rule:
1. The coaches of the real Wednesday stay, all of them and no others. Trips filled in from another month go.
2. A place without a coach on the Wednesday that has coaches on at least two of the four days (NEEDED) gets all coaches of one running day, the one nearest to the
   Wednesday (Thursday before Tuesday, both before Monday). Counted by place, whichever lines and stops they are. If a line of
   that day calls there in one direction only, its way back comes from the running day nearest to the Wednesday that has it.
3. No tour twice: a trip that starts within SAME_TOUR_SECONDS of a Wednesday trip of the same line and direction is that trip with other stops and is not added.
4. A place without a coach after this, and without one on any day of the Wednesday's month in the file, keeps the trips filled in from the other month.
Its weak side: places that have a coach on the Wednesday already get no more, so Germany gets 460 trips, 2% below an average day of the four. The way there
and the way back can come from different days.
5. With --land: over the border every connection counts, not only every place. A connection is a line from one town to another (its first and last stop, within
   SAME_TOWN_KM), with stops inside and outside the country. If it runs on at least CONNECTION_DAYS of the seven days of the week, one of them Monday to Thursday,
   and rules 1 to 4 have brought no trip of it, it gets those of its nearest running day (Thursday, Tuesday, Monday), at their own times and one per time of
   departure. Not if it is a tour that is there with other stops, or if the file of a neighbour (--neighbours) has the same coach on both sides of the
   border. The price: more coaches over the border than on any single day, because connections that skip each other's days all run at once.
6. With --land, inside the country: two towns (stops within SAME_TOWN_KM) that a coach links on at least CONNECTION_DAYS of the seven days, one of them Monday to
   Thursday, and that no coach of any line links after rules 1 to 5, get the trips of the nearest running day, one per time of departure. Not if the tour is
   there with other stops.
All trips of the operators are looked at, so the program can run again on its own result.

Without <output folder> only the counts are printed. The Deutschlandticket does not hold on coaches.
"""
import argparse
import collections
import datetime
import gzip
import math
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from built_trips import Built, Timetable, add_trips

NEEDED = 2
SAME_TOUR_SECONDS = 3 * 3600
CONNECTION_DAYS, SAME_TOWN_KM, SAME_STOP_KM, SAME_COACH_SECONDS = 3, 10, 1.5, 10 * 60
parser = argparse.ArgumentParser()
for argument in ("built_folder", "timetable_path", "monday", "tuesday", "wednesday", "thursday", "operators"):
    parser.add_argument(argument)
parser.add_argument("output", nargs="?")
parser.add_argument("--land")
parser.add_argument("--neighbours", default="")
arguments = parser.parse_args()
built_folder, timetable_path, monday, tuesday, wednesday, thursday, operators, output = (getattr(arguments, name) for name in (
    "built_folder", "timetable_path", "monday", "tuesday", "wednesday", "thursday", "operators", "output"))
days, nearest = [monday, tuesday, wednesday, thursday], [thursday, tuesday, monday]
friday, saturday, sunday = ((datetime.datetime.strptime(thursday, "%Y%m%d") + datetime.timedelta(step)).strftime("%Y%m%d") for step in (1, 2, 3))
month = [f"{wednesday[:6]}{number:02}" for number in range(1, 32)]
built = Built(built_folder)
timetable = Timetable(timetable_path, {date: date for date in dict.fromkeys(month[:28] + days + [friday, saturday, sunday])}, lambda line, operator, _: re.search(operators, operator) is not None)


def place(stop):
    return built.by_id.get(timetable.parent[stop], timetable.parent[stop])


def name(station):
    return built.names[station] if isinstance(station, int) else station


# our own coaches: {trip: its number}, and the places of each
day = built.days["weekday"][1]
begins = built.times("weekday")[0].tolist()
ours, places = {}, {}
for number, fact in enumerate(built.facts["weekday"]):
    trip, _, _, operator, *_ = fact.split("\t")
    if re.search(operators, operator) and day["trip_mode"][number] == 0:
        ours[trip] = number
        places[trip] = [int(day["trip_first_station"][number]), *day["hop_arrival_station"][begins[number]:begins[number] + int(day["trip_hops"][number])].tolist()]
# the timetable's coaches: per place and date the trips
at = collections.defaultdict(lambda: collections.defaultdict(set))
for trip, visits in timetable.calls.items():
    places[trip] = list(dict.fromkeys(place(visit[0]) for visit in visits))
    for date in timetable.trips[trip][1]:
        for station in places[trip]:
            at[station][date].add(trip)
running = {date: {trip for trip in timetable.calls if date in timetable.trips[trip][1]} for date in days}


def served(trips):
    return {station for trip in trips for station in places[trip]}


def direction(a, b):
    """1 if two trips of a line call at common places in the same order, -1 in the opposite order, 0 if that cannot be said."""
    common = [places[b].index(station) for station in places[a] if station in places[b]]
    return 0 if timetable.line(a) != timetable.line(b) or len(common) < 2 else 1 if common[0] < common[-1] else -1


def same_tour(a, b):
    """Whether two trips are one tour with other stops: the same line and direction, a start close by."""
    return direction(a, b) == 1 and abs(timetable.calls[a][0][2] - timetable.calls[b][0][2]) <= SAME_TOUR_SECONDS


def coaches_for(station):
    """All coaches of the nearest running day, and for each of their lines the way back from the nearest day that has it."""
    dates = [date for date in nearest if at[station][date]]
    found = set(at[station][dates[0]])
    for trip in sorted(found):
        if not any(direction(trip, other) == -1 for other in found):
            found |= next((back for date in dates if (back := {other for other in at[station][date] if direction(trip, other) == -1})), set())
    return found


real = running[wednesday]
without_coach = [station for station in at if station not in served(real) and sum(bool(at[station][date]) for date in days) >= NEEDED]
added = {trip for station in without_coach for trip in coaches_for(station)}
twice = {trip for trip in added if any(same_tour(trip, other) for other in real)}
added -= twice
filled = set(ours) - real - added
gone_quiet = served(filled) - served(real | added)
never = {station for station in gone_quiet if not any(at[station][date] for date in month)}
kept = {trip for trip in filled if never & set(places[trip])}
final = real | added | kept


def kilometres(a, b):
    return 111.195 * math.hypot(a[0] - b[0], (a[1] - b[1]) * math.cos(math.radians(a[0])))


def spots(trip):
    return [timetable.stops[visit[0]][1:] for visit in timetable.calls[trip]]


def over_the_border():
    """Rule 5: {trip: country behind the border} for the trips to add, and the figures per border."""
    from country_outlines import mark_countries
    outlines = {"home": arguments.land, **{entry.split("=")[0]: entry.split("=")[2] for entry in arguments.neighbours.split(",") if entry.count("=") == 2 and not entry.endswith("=")}}
    stops = sorted({visit[0] for visits in timetable.calls.values() for visit in visits})
    country = dict(zip(stops, mark_countries(",".join(f"{name}={path}" for name, path in outlines.items()), *([timetable.stops[stop][axis] for stop in stops] for axis in (1, 2)))))
    crossing = {}                                                       # {trip: the first country behind the border}
    for trip, visits in timetable.calls.items():
        lands = [country[visit[0]] for visit in visits]
        behind = [b if a == "home" else a for a, b in zip(lands, lands[1:]) if (a == "home") != (b == "home")]
        if behind:
            crossing[trip] = behind[0] or "others"
    connections = collections.defaultdict(list)                        # {line: [(first spot, last spot, trips)]}
    for trip in sorted(crossing):
        first, *_, last = spots(trip) if len(spots(trip)) > 1 else spots(trip) * 2
        same = next((entry for entry in connections[timetable.line(trip)] if kilometres(first, entry[0]) <= SAME_TOWN_KM and kilometres(last, entry[1]) <= SAME_TOWN_KM), None)
        if same:
            same[2].append(trip)
        else:
            connections[timetable.line(trip)].append((first, last, [trip]))
    abroad = []                                                         # the neighbours' coaches: [{(place): times}] by a grid of about a kilometre
    for entry in arguments.neighbours.split(","):
        if entry and entry.split("=")[1]:                               # no folder: a country without a file, for its name in the table
            with gzip.open(f"{entry.split('=')[1]}/trip-facts-weekday.tsv.gz", "rt", encoding="utf-8") as handle:
                if not any(re.search(operators, line.split("\t")[3]) for line in handle):
                    continue                                            # none of these coaches: spares loading the whole country
            other = Built(entry.split("=")[1], ["weekday"])
            begin, _, arrives = other.times("weekday")
            table = other.days["weekday"][1]
            near = collections.defaultdict(list)
            for number, fact in enumerate(other.facts["weekday"]):
                if re.search(operators, fact.split("\t")[3]) and table["trip_mode"][number] == 0:
                    calls = [(int(table["trip_first_station"][number]), int(table["trip_start_time"][number]))]
                    calls += [(int(table["hop_arrival_station"][hop]), int(arrives[hop])) for hop in range(begin[number], begin[number] + int(table["trip_hops"][number]))]
                    for station, time in calls:
                        near[round(other.latitude[station] * 50), round(other.longitude[station] * 50)].append((number, other.latitude[station], other.longitude[station], time))
            abroad.append((entry.split("=")[0], near))

    def theirs(trip):
        """The neighbour whose file has this coach on both sides of the border."""
        for name, near in abroad:
            found = collections.defaultdict(set)
            for visit in timetable.calls[trip]:
                _, latitude, longitude = timetable.stops[visit[0]]
                for y in (-1, 0, 1):
                    for x in (-1, 0, 1):
                        for number, there_y, there_x, time in near.get((round(latitude * 50) + y, round(longitude * 50) + x), ()):
                            if kilometres((latitude, longitude), (there_y, there_x)) <= SAME_STOP_KM and min(abs(visit[1] - time), abs(visit[2] - time)) <= SAME_COACH_SECONDS:
                                found[number].add(country[visit[0]] == "home")
            if any(len(sides) == 2 for sides in found.values()):
                return name

    week, new, counted = days + [friday, saturday, sunday], {}, collections.Counter()
    for entries in connections.values():
        for _, _, trips in entries:
            runs = {date: [trip for trip in trips if date in timetable.trips[trip][1]] for date in week}
            if sum(map(bool, runs.values())) < CONNECTION_DAYS or not any(runs[date] for date in days):
                continue
            counted["connections"] += 1
            if final & set(trips):
                counted["there already"] += 1
                continue
            chosen = {timetable.calls[trip][0][2]: trip for trip in runs[next(date for date in nearest if runs[date])]}
            for trip in chosen.values():
                neighbour = theirs(trip)
                if any(same_tour(trip, other) for other in (final & set(timetable.calls)) | set(new)):
                    counted["trips not added, the tour is there with other stops"] += 1
                elif neighbour:
                    counted[f"trips not added, in the file of {neighbour}"] += 1
                else:
                    new[trip] = crossing[trip]
    print("connections over the border:", dict(counted), "| trips added:", len(new))
    print(f"{'border':<16}{'Mon to Thu in the file':>24}{'Fri to Sun':>16}{'before':>8}{'now':>6}")
    for name in sorted(set(crossing.values())):
        there = {trip for trip, behind in crossing.items() if behind == name}
        real_days = [sum(date in timetable.trips[trip][1] for trip in there) for date in week]
        now = len(there & (final | set(new)))
        print(f"{name:<16}{str(real_days[:4]):>24}{str(real_days[4:]):>16}{len(there & final):>8}{now:>6}" + ("   MORE THAN HALF ABOVE THE BUSIEST DAY" if now > 1.5 * max(real_days) else "   above every day" if now > max(real_days) else ""))
    return new, country


def between_towns(country):
    """Rule 6: the trips to add for pairs of towns inside the country that no coach of our day links."""
    from scipy.cluster.hierarchy import fcluster, linkage
    stops = sorted(stop for stop, land in country.items() if land == "home")
    middle = sum(timetable.stops[stop][1] for stop in stops) / len(stops)
    ground = [(timetable.stops[stop][1] * 111.195, timetable.stops[stop][2] * 111.195 * math.cos(math.radians(middle))) for stop in stops]
    town = dict(zip(stops, fcluster(linkage(ground, "complete"), SAME_TOWN_KM, "distance").tolist()))
    rides = collections.defaultdict(set)                                # {(town, town): trips that can be taken from one to the other}
    for trip, visits in timetable.calls.items():
        inside = [(town[visit[0]], visit[3], visit[4]) for visit in visits if visit[0] in town]
        for number, (start, may_board, _) in enumerate(inside):
            for end, _, may_alight in inside[number + 1:] if may_board else ():
                if may_alight and end != start:
                    rides[start, end].add(trip)
    week, new, frequent, missing, tours, still = days + [friday, saturday, sunday], set(), 0, 0, set(), 0
    for pair, trips in sorted(rides.items()):
        runs = {date: sorted(trip for trip in trips if date in timetable.trips[trip][1]) for date in week}
        if sum(map(bool, runs.values())) < CONNECTION_DAYS or not any(runs[date] for date in days):
            continue
        frequent += 1
        if final & trips:
            continue
        missing += 1
        chosen = {timetable.calls[trip][0][2]: trip for trip in runs[next(date for date in nearest if runs[date])]}
        there = {trip for trip in chosen.values() if any(same_tour(trip, other) for other in final & set(timetable.calls))}
        tours |= there
        new |= set(chosen.values()) - there
        still += there == set(chosen.values())
    print(f"pairs of towns inside the country with a coach on {CONNECTION_DAYS} days of the week: {frequent}; without one on our day {missing}, of these {still} only by {len(tours)} tours that are there with other stops; trips added: {len(new)}")
    for trip in sorted(new):
        start = timetable.calls[trip][0][2]
        print(f"  {timetable.line(trip)} {start // 3600:02}:{start % 3600 // 60:02} {timetable.stops[timetable.calls[trip][0][0]][0]} - {timetable.stops[timetable.calls[trip][-1][0]][0]}")
    return new


if arguments.land:
    border, country = over_the_border()
    added |= set(border)
    final |= set(border)
    linked = between_towns(country)
    added |= linked
    final |= linked

print(f"coach trips in the file: {[len(running[date]) for date in days]}, average {sum(map(len, running.values())) / 4:.0f}")
print(f"our day before: {len(ours)}; now {len(final)}: {len(real)} of the Wednesday, {len(added)} added for {len(without_coach)} places without a coach, {len(kept)} filled in before and kept; {len(twice)} not added, the tour runs with other stops")
print(f"places with a coach: before {len(served(ours))}, now {len(served(final))}, on any of the four days {len(served(set().union(*running.values())))}")
print("still without, though served on two of the days:", "; ".join(sorted(name(station) for station in without_coach if station not in served(final))) or "none")
print("no coach in this month, the trips filled in stay:", "; ".join(sorted(name(station) for station in never)) or "none")
print("lose their coach:", "; ".join(sorted(name(station) for station in served(ours) - served(final))) or "none")
if output:
    add_trips(built, timetable, {trip: ["weekday"] for trip in final - set(ours)}, output, ticket=0, without={"weekday": sorted(number for trip, number in ours.items() if trip not in final)})
