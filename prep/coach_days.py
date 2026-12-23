"""Long-distance coaches on the day for Monday to Thursday, on a country's finished files.

  python3 -I prep/coach_days.py <built folder> <timetable.zip> <Monday> <Tuesday> <Wednesday> <Thursday> <operators, a regular expression> [<output folder>]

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
All trips of the operators are looked at, so the program can run again on its own result.

Without <output folder> only the counts are printed. The Deutschlandticket does not hold on coaches.
"""
import collections
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from built_trips import Built, Timetable, add_trips

NEEDED = 2
SAME_TOUR_SECONDS = 3 * 3600
built_folder, timetable_path, monday, tuesday, wednesday, thursday, operators = sys.argv[1:8]
output = sys.argv[8] if len(sys.argv) > 8 else None
days, nearest = [monday, tuesday, wednesday, thursday], [thursday, tuesday, monday]
month = [f"{wednesday[:6]}{number:02}" for number in range(1, 32)]
built = Built(built_folder)
timetable = Timetable(timetable_path, {date: date for date in dict.fromkeys(month[:28] + days)}, lambda line, operator, _: re.search(operators, operator) is not None)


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

print(f"coach trips in the file: {[len(running[date]) for date in days]}, average {sum(map(len, running.values())) / 4:.0f}")
print(f"our day before: {len(ours)}; now {len(final)}: {len(real)} of the Wednesday, {len(added)} added for {len(without_coach)} places without a coach, {len(kept)} filled in before and kept; {len(twice)} not added, the tour runs with other stops")
print(f"places with a coach: before {len(served(ours))}, now {len(served(final))}, on any of the four days {len(served(set().union(*running.values())))}")
print("still without, though served on two of the days:", "; ".join(sorted(name(station) for station in without_coach if station not in served(final))) or "none")
print("no coach in this month, the trips filled in stay:", "; ".join(sorted(name(station) for station in never)) or "none")
print("lose their coach:", "; ".join(sorted(name(station) for station in served(ours) - served(final))) or "none")
if output:
    add_trips(built, timetable, {trip: ["weekday"] for trip in final - set(ours)}, output, ticket=0, without={"weekday": sorted(number for trip, number in ours.items() if trip not in final)})
