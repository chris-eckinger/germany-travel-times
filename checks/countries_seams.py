"""Looks at every trip put together from two countries' trips, and at every pair of stations taken for one, without using
the code that joined them.

  python3 -I checks/countries_seams.py <first country> <second country> [<data folder>]

From the link files only the finished trips and the lists of replaced trips are read. Which replaced trip a stretch comes
from is worked out again here, by station and arrival time in hops-<kind>.bin. Where one trip hands over to the next:
  direction   the way from a stop at least 2 km before to one at least 2 km after must not turn by more than 90 degrees
  kind        the letters of the line (RB, ICE, S ...) must agree
  line        where both feeds give a number they must agree; for buses the whole name
  stand       at most two minutes between arrival and departure
All pairs are listed by the place where they meet, failures again at the end; the exit code is 1 if there are any. A failure is a case to
look at: a train may really turn round in a station. The German feed has no train numbers, so those cannot be compared.
Stations taken for one more than 150 m apart are listed too; they do not count as failures.
"""
import collections
import gzip
import json
import math
import os
import re
import sys

REPOSITORY = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(REPOSITORY, "prep"))
import duckdb
import numpy as np

from container import read_container

FAR_ENOUGH_METRES, LARGEST_TURN_DEGREES, LONGEST_STAND_SECONDS, STATION_METRES = 2000, 90, 120, 150
countries, data = sys.argv[1:3], sys.argv[3] if len(sys.argv) > 3 else f"{REPOSITORY}/data"
numbers_across = countries[0] in json.load(open(f"{REPOSITORY}/countries.json", encoding="utf-8"))["neighbours"][countries[1]].get("same_number_across", [])
link_folder = f"{data}/{countries[1]}/link-{countries[0]}"
built = [f"{data}/built/native" if country == "germany" else f"{data}/{country}/built" for country in countries]
databases = [f"{data}/work/feed.duckdb" if country == "germany" else f"{data}/{country}/work/feed.duckdb" for country in countries]
stations = [read_container(f"{folder}/stations.raw.bin")[1] for folder in built]
same = read_container(f"{link_folder}/link-stations.bin")[1]
one_of_first = dict(zip(same["same_second"].tolist(), same["same_first"].tolist()))
clock = lambda seconds: f"{seconds // 3600}:{seconds % 3600 // 60:02d}"


def place(code):
    side, station = (0, code) if code >= 0 else (1, -code - 1)
    return stations[side]["latitude_e7"][station] / 1e7, stations[side]["longitude_e7"][station] / 1e7


def name(code):
    side, station = (0, code) if code >= 0 else (1, -code - 1)
    offsets = stations[side]["name_offsets"]
    return stations[side]["names_utf8"][offsets[station]:offsets[station + 1]].tobytes().decode()


def way(a, b):
    """East and north in metres from a to b."""
    (latitude, longitude), (to_latitude, to_longitude) = place(a), place(b)
    return (to_longitude - longitude) * 111195 * math.cos(math.radians(latitude)), (to_latitude - latitude) * 111195


def replaced_trips(side, kind, numbers):
    """(station, arrival time) -> trips that arrive there then, and the line of every trip."""
    hops = np.memmap(f"{built[side]}/hops-{kind}.bin", dtype="<i4", mode="r", offset=32).reshape(-1, 6)
    trips = hops[:, 4]
    arrivals = collections.defaultdict(set)
    for number in numbers.tolist():
        for row in hops[np.searchsorted(trips, number):np.searchsorted(trips, number, "right")].tolist():
            code = row[1] if side == 0 else one_of_first.get(row[1], -row[1] - 1)
            arrivals[code, row[3]].add((side, number))
    wanted, ids = set(numbers.tolist()), {}
    facts = f"{built[side]}/trip-facts-{kind}.tsv.gz"
    if os.path.exists(facts):                               # a country delivered finished has no database
        with gzip.open(facts, "rt", encoding="utf-8") as lines:
            next(lines)
            rows = [text.rstrip("\n").split("\t") for text in lines]
        return arrivals, {(side, number): (rows[number][1], int(rows[number][4]), rows[number][2]) for number in wanted}
    with open(f"{built[side]}/trip-ids-{kind}.txt", encoding="utf-8") as lines:
        next(lines)
        for number, text in enumerate(lines):
            if number in wanted:
                ids[number] = text.rstrip("\n").rsplit(",", 3)[0]
    if not os.path.exists(databases[side]):        # a country delivered finished: its trip facts say the same
        with gzip.open(f"{built[side]}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as facts:
            next(facts)
            rows = {number: text.rstrip("\n").split("\t") for number, text in enumerate(facts) if number in wanted}
        return arrivals, {(side, number): (row[1], int(row[4])) for number, row in rows.items()}
    connection = duckdb.connect(databases[side], read_only=True)
    connection.execute("PRAGMA threads=1")
    found = connection.execute("SELECT trip_id, coalesce(route_short_name, ''), route_type::INTEGER FROM trips JOIN routes USING (route_id) WHERE trip_id IN (SELECT unnest(?))",
                               [list(ids.values())]).fetchall()
    routes = {row[0]: row[1:] for row in found}
    return arrivals, {(side, number): routes[identifier] for number, identifier in ids.items()}


def faults(events, index, before, after):
    """events: (station, arrival, departure); the trip changes hands at events[index]."""
    result = []
    station, arrival, departure = events[index]
    earlier = next((event[0] for event in reversed(events[:index]) if math.hypot(*way(event[0], station)) >= FAR_ENOUGH_METRES), events[0][0])
    later = next((event[0] for event in events[index + 1:] if math.hypot(*way(station, event[0])) >= FAR_ENOUGH_METRES), events[-1][0])
    (east, north), (on_east, on_north) = way(earlier, station), way(station, later)
    lengths = math.hypot(east, north) * math.hypot(on_east, on_north)
    turn = math.degrees(math.acos(max(-1, min(1, (east * on_east + north * on_north) / lengths)))) if lengths else 180
    if turn > LARGEST_TURN_DEGREES:
        result.append(f"turns by {turn:.0f} degrees")
    (line, mode, *number), (next_line, next_mode, *next_number) = before, after
    # Slovenia calls a train by its number, Croatia by its line; the same number on both sides says more than the names
    plain_number = lambda named, text: re.sub(r"^\D*0*", "", (named[0] if named else "") or text) if mode == next_mode == 2 else ""
    same_number = numbers_across and plain_number(number, line).isdigit() and plain_number(number, line) == plain_number(next_number, next_line)
    plain = [re.sub(r"\s", "", text).upper() for text in (line, next_line)]
    letters, numbers = [re.match(r"[^0-9]*", text)[0] for text in plain], [re.sub(r"[^0-9]", "", text) for text in plain]
    if mode != next_mode or letters[0] != letters[1] and not same_number:
        result.append("other kind")
    if numbers[0] != numbers[1] and not same_number and (all(numbers) or mode != 2):
        result.append("other line")
    if departure - arrival > LONGEST_STAND_SECONDS:
        result.append(f"stands {departure - arrival} s")
    return result


failed = []
for kind in ("weekday", "friday", "saturday", "sunday"):
    streams = read_container(f"{link_folder}/link-{kind}.bin")[1]
    arrivals, lines = zip(*(replaced_trips(side, kind, streams[stream]) for side, stream in ((0, "replaced_first"), (1, "replaced_second"))))
    source_of = lambda code, time: arrivals[0].get((code, time), set()) | arrivals[1].get((code, time), set())
    line_of = {**lines[0], **lines[1]}
    pairs, hop, without_source = collections.defaultdict(list), 0, 0
    for trip, count in enumerate(streams["trip_hops"].tolist()):
        events, time = [(int(streams["trip_first_station"][trip]), None, int(streams["trip_start_time"][trip]))], int(streams["trip_start_time"][trip])
        candidates, previous = None, None
        handovers = []
        if numbers_across:              # the first stop beyond the border has the time of departure there: another train that arrives in that minute is not its source
            first_hop, moment, known = hop, events[0][2], []
            for step in range(count):
                moment += (int(streams["hop_dwell"][first_hop + step]) if step else 0) + int(streams["hop_ride"][first_hop + step])
                known.append(source_of(int(streams["hop_arrival_station"][first_hop + step]), moment))
            chance = {step for step in range(1, count - 1) if known[step] and known[step - 1] and known[step + 1] and not known[step] & (known[step - 1] | known[step + 1])}
        for step in range(count):
            time += int(streams["hop_dwell"][hop]) if step else 0
            events[-1] = (events[-1][0], events[-1][1], time)
            time += int(streams["hop_ride"][hop])
            events.append((int(streams["hop_arrival_station"][hop]), time, None))
            sources = source_of(events[-1][0], time) if not numbers_across or step not in chance else set()
            hop += 1
            if not sources:
                without_source += 1
                continue
            if candidates and not candidates & sources:
                handovers.append((step, candidates, sources))
                candidates = sources
            else:
                candidates = candidates & sources if candidates else sources
        for index, before, after in handovers:
            # several trips may fit a short stretch: the case is good if one combination of them is
            verdicts = sorted(((faults(events, index, line_of[a], line_of[b]), a, b) for a in before for b in after), key=lambda verdict: (len(verdict[0]), verdict[1:]))
            found, a, b = verdicts[0]
            text = (f"{line_of[a][0]} {name(events[0][0])} {clock(events[0][2])} > {name(events[index][0])} {clock(events[index][1])}"
                    f" | {clock(events[index][2])} {line_of[b][0]} > {name(events[-1][0])} {clock(events[-1][1])}")
            pairs[name(events[index][0])].append((text, found))
            if found:
                failed.append(f"{kind}: {', '.join(found)}: {text}")
        if not handovers:
            pairs["(no change of trip found)"].append((f"{name(events[0][0])} {clock(events[0][2])} > {name(events[-1][0])} {clock(events[-1][1])}", []))
    print(f"\n== {kind}: {len(streams['trip_hops'])} trips put together; {without_source} stops not found in any replaced trip")
    for where in sorted(pairs):
        print(f"  {where}: {len(pairs[where])}")
        for text, found in pairs[where]:
            print(f"    {'! ' if found else ''}{text}")

print(f"\n== stations taken for one more than {STATION_METRES} m apart")
apart = sorted(((math.hypot(*way(int(a), -int(b) - 1)), int(a), int(b)) for a, b in zip(same["same_first"], same["same_second"])), reverse=True)
for metres, a, b in apart:
    if metres > STATION_METRES:
        print(f"  {metres:.0f} m  {name(a)} = {name(-b - 1)}  (train station: {'yes' if stations[0]['train_station'][a] else 'no'}, {'yes' if stations[1]['train_station'][b] else 'no'})")
print(f"\n{len(failed)} failures")
for text in failed:
    print("  " + text)
sys.exit(1 if failed else 0)
