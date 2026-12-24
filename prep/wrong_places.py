"""Finds stops that a timetable puts in a wrong place or at a wrong time, and corrects them. Used by select_service_days.py, for every country.

A feed can hang a stop on a parent station in another town ("Rheinfelden (CH) Bahnhof SBB" on "Stein am Rhein Bahnhof", 81 km away),
give a stop wrong coordinates, name a stop of the same name elsewhere, or give two distant stops the same minute. A bus then covers 80 km in
a minute, and whole regions look too fast. The rules, in this order:

1. Wrong parent: a stop PARENT_LIMIT_KM or more from its parent station counts as the nearest other station within NEAR_KM,
   or as a station of its own if there is none.
2. A jump is a way of more than JUMP_KM, faster than the limits below even with SPARE_SECONDS added, because times are full minutes.
3. Wrong place: a jump on one side of a visit and more than USUAL_KMH on the other (any speed where most vehicles reach or leave the station by a jump), both gone without it, and most of the way there and back is a
   detour; or a jump above AREA_KM to the first or last visit. Lists (rule 4) are only checked for detours above AREA_KM. The visit moves to the station of the same name on the way (every word of the shorter name occurs in the longer
   one; the stop's own name counts as well as its station's: "Lautlingen Kirche" hangs on "Bad Waldsee, Freibad"), or, if at least half of all visits to
   its station are reached or left by a jump and the detour is above DETOUR_KM, or the detour is above AREA_KM, is left out: nobody gets on or off there. Otherwise the place is right and the time wrong.
4. On demand: a trip lists a whole area and is no journey anybody could make as written, if more than half of its rides (at least three) take no
   time (NO_TIME seconds at most: some lists count on by a second), one minute covers more than JUMP_KM, and the way through all stops would need more than LISTED_KMH. The same holds
   if CROWD stops in a row have one and the same second and lie CROWD_KM or more apart (from LARGE_CROWD stops on: LARGE_CROWD_KM), and, only with
   EVEN_PACE=yes in the environment (France; elsewhere it meets ordinary buses too), if EVEN_SHARE of its rides (at least EVEN_RIDES) take the same
   one or two minutes and the way needs more than LISTED_KMH. It keeps its first departure
   and drives through its stops at LISTED_DRIVES_KMH, never earlier than written: slightly too long is better than too short, and no place loses its bus.
   Where that takes more than LISTED_LONGEST, the trip is split at the minutes of the timetable: the groups of stops with one minute follow each other
   as long as they fit; the next group starts a trip of its own, at its own minute, and the trip before still drives to its first stop, so that every
   stop can be reached and left. A group that is too long by itself (often the town itself) is cut into parts of at most LISTED_PART: for each two parts,
   in the order of the file, with a lost one among them or between them, a trip of its own drives from the one to the other directly. There
   people get on only in the first part and off only in the second; rides inside a lost part have a trip too. So each call has one departure.
   A trip with CROWD stops at one second is an ordinary bus with a time at some stops only if no way above JUMP_KM
   between two stated times asks for more than STATED_KMH: it keeps
   them all, and the stops between get their share of the minutes by distance.
5. Wrong time: every other jump, also from one stop to a later one than the next, gets the time that other trips of the day take between the two stops
   (their median), or, if none goes there, the time the way takes at USUAL_KMH. What follows is late until the timetable has caught up; before the
   first ride the start is earlier instead. Nothing ever gets faster by this. Where that would shift a trip by more than LONGEST_SHIFT, the
   shorter side of the jump is left out.

correct(connection) needs stops, stop_times, stop_station and service_day_trips. It corrects stop_station and creates
visit_corrections(kind, trip_id, stop_sequence, station_id, arrival_seconds, departure_seconds, new_trip_id, can_board, can_alight): the values that hold instead for every
visit that changes (several rows where a listed trip is split); station_id NULL for a visit that is left out; new_trip_id for a visit that now belongs to a trip of its own (added to trips
and service_day_trips, named <trip_id>#<number>); can_board and can_alight only where they are narrower than in the file.
"""
import collections
import math
import os
import re

from spread_times import spread_between

PARENT_LIMIT_KM, NEAR_KM = 5, 0.1
JUMP_KM, DETOUR_KM, AREA_KM, SAME_NAME_KM, SPARE_SECONDS, LONGEST_SHIFT, RAIL = 3, 6, 20, 10, 60, 20 * 60, 2
FASTEST_KMH, FASTEST_TRAIN_KMH, LISTED_KMH = 150, 400, 60
NO_TIME, LISTED_DRIVES_KMH, LISTED_LONGEST, LISTED_PART = 10, 40, 90 * 60, 30 * 60
EVEN_RIDES, EVEN_SHARE = 4, 0.8
CROWD, CROWD_KM, LARGE_CROWD, LARGE_CROWD_KM = 8, 5, 15, 1
STATED_KMH = 80                                              # in straight lines, on average between two stated times
USUAL_KMH, USUAL_TRAIN_KMH = 100, 250
KM = "111.195 * sqrt(pow({0}.latitude - {1}.latitude, 2) + pow(({0}.longitude - {1}.longitude) * cos(radians({0}.latitude)), 2))"
SEQUENCE, STATION, ARRIVES, LEAVES, NAME, PIECE, MAY = range(7)          # MAY, (get on, get off), only for the parts of rule 4


def words(name):
    """The words of a stop's name, without the direction some feeds add ("Wirtheim Sportplatz / nOrb")."""
    return frozenset(re.findall(r"[^\W\d_]{3,}", name.split(" / ")[0].lower()))


class Places:
    def __init__(self, stations):
        self.stations = stations                                        # {station: (name, latitude, longitude)}
        self.named, self.same_name = collections.defaultdict(set), {}
        self.doubtful = set()                                           # stations that most vehicles reach or leave by a jump
        self.even_pace = os.environ.get("EVEN_PACE") == "yes"            # rule 4, second form: only where a country asks for it
        self.usual_seconds = {}                                         # {(station, next station): what other trips take}
        for station, (name, _, _) in stations.items():
            for word in words(name):
                self.named[word].add(station)

    def distance(self, a, b):
        (_, y, x), (_, v, u) = self.stations[a], self.stations[b]
        return 111.195 * math.hypot(y - v, (x - u) * math.cos(math.radians(y)))

    def called(self, own):
        """The stations with that name, whichever of the two names is longer."""
        if own not in self.same_name:
            near = set().union(*(self.named[word] for word in own)) if own else ()
            self.same_name[own] = [station for station in near for other in (words(self.stations[station][0]),) if len(own & other) >= 2 and (own <= other or other <= own)]
        return self.same_name[own]


def even_pace(rides, visits):
    """Rule 4, second form: the stops count on by the same one or two minutes however far they are apart, faster than LISTED_KMH in straight lines."""
    if len(rides) < EVEN_RIDES or sum(km for _, km in rides) * 3600 <= (visits[-1][ARRIVES] - visits[0][LEAVES]) * LISTED_KMH:
        return False
    return any(sum(ride == step for ride, _ in rides) >= EVEN_SHARE * len(rides) for step in (60, 120))


def crowded(places, visits):
    """Rule 4, third form: CROWD stops or more in a row have one and the same second and lie too far apart for one place."""
    start = 0
    for end in range(1, len(visits) + 1):
        if end == len(visits) or visits[end][ARRIVES] != visits[start][LEAVES]:
            group = visits[start:end]
            if len(group) >= CROWD and max(places.distance(a[STATION], b[STATION]) for a in group for b in group) >= (CROWD_KM if len(group) < LARGE_CROWD else LARGE_CROWD_KM):
                return True
            start = end
    return False


def listed(places, visits):
    """Rule 4: whether the trip is a list of stops and no journey."""
    rides = [(b[ARRIVES] - a[LEAVES], places.distance(a[STATION], b[STATION])) for a, b in zip(visits, visits[1:]) if a[STATION] != b[STATION]]
    if places.even_pace and even_pace(rides, visits) or crowded(places, visits):
        return True
    if len(rides) < 3 or 2 * sum(ride <= NO_TIME for ride, _ in rides) <= len(rides) or sum(km for _, km in rides) * 3600 <= (visits[-1][ARRIVES] - visits[0][LEAVES]) * LISTED_KMH:
        return False
    minutes = collections.defaultdict(set)
    for visit in visits:
        minutes[visit[ARRIVES] // 60].add(visit[STATION])
    return any(places.distance(a, b) > JUMP_KM for stations in minutes.values() for a in stations for b in stations)


def blamed(jumps, all_visits):
    """The stations whose place is doubtful: at least half of their visits are reached or left by a jump. jumps is {(station, station): [visits of the first,
    visits of the second]}. The station with the most neighbours it cannot be reached from comes first and takes its jumps with it, so that
    one wrong station does not bring its neighbours into doubt."""
    around, doubtful = collections.defaultdict(dict), set()
    for (a, b), (of_a, of_b) in jumps.items():
        around[a].setdefault(b, set()).update(of_a)
        around[b].setdefault(a, set()).update(of_b)
    while around:
        worst = max(around, key=lambda station: (len(around[station]), len(set().union(*around[station].values())) / all_visits[station], station))
        neighbours = around.pop(worst)
        if 2 * len(set().union(*neighbours.values())) >= all_visits[worst]:
            doubtful.add(worst)
            for other in neighbours:
                if other in around:
                    around[other].pop(worst, None)
                    if not around[other]:
                        del around[other]
    return doubtful


def parts_of_lost(places, visits, lost, may):
    """Rule 4: the trips that serve the visits a split list has lost, each as [(visit, may get on, may get off)]."""
    def way(part):
        return sum(places.distance(a[STATION], b[STATION]) for a, b in zip(part, part[1:])) / LISTED_DRIVES_KMH * 3600

    parts = []                                                          # [visits, whether they are lost]
    for number, visit in enumerate(visits):
        gone, before = visit[SEQUENCE] in lost, visits[number - 1] if number else None
        new_minute = not before or visit[ARRIVES] // 60 != before[ARRIVES] // 60
        fits = parts and parts[-1][1] == gone and way(parts[-1][0] + [visit]) <= LISTED_PART
        if fits and (not gone if new_minute else may[visit[SEQUENCE]] == may[before[SEQUENCE]]):
            parts[-1][0].append(visit)
        else:
            parts.append([[visit], gone])
    gaps, trips = [number for number, (_, gone) in enumerate(parts) if gone], []
    for i, (first, first_gone) in enumerate(parts):
        for j in range(i + 1, len(parts)):
            second, second_gone = parts[j]
            if ((first_gone or second_gone or any(i < gap < j for gap in gaps))
                    and any(may[visit[SEQUENCE]][0] for visit in first) and any(may[visit[SEQUENCE]][1] for visit in second)):
                trips.append([(visit, may[visit[SEQUENCE]][0], False) for visit in first] + [(visit, False, may[visit[SEQUENCE]][1]) for visit in second])
    for part, gone in parts:
        if gone and any(may[a[SEQUENCE]][0] and may[b[SEQUENCE]][1] for number, a in enumerate(part) for b in part[number + 1:]):
            trips.append([(visit, *may[visit[SEQUENCE]]) for visit in part])
    return trips


def drive_through(places, visits, may=None):
    """A listed trip as one or more trips that can be driven: rule 4. An ordinary bus with a time at some stops only is no list: if it can keep its
    stated times, it does, and the stops between get their share. may is {sequence: (may get on, may get off)}, without it both hold everywhere."""
    if crowded(places, visits):
        arrives, leaves, fastest, after = spread_between([visit[ARRIVES] for visit in visits], [visit[LEAVES] for visit in visits], [places.distance(a[STATION], b[STATION]) for a, b in zip(visits, visits[1:])], JUMP_KM)
        if fastest <= STATED_KMH and after <= NEAR_KM:
            return [[*visit[:ARRIVES], arrive, leave, visit[NAME], 0] for visit, arrive, leave in zip(visits, arrives, leaves)], [("listed: spread between the stated times", visits[0], visits[-1])]
    def driven(piece, number):
        now, way, result = piece[0][LEAVES], 0, []
        for before, visit in zip([None, *piece], piece):
            ride = places.distance(before[STATION], visit[STATION]) / LISTED_DRIVES_KMH * 3600 if before else 0
            way, now = way + ride, max(now + ride, visit[ARRIVES])
            arrives = visit[ARRIVES] if not before else math.ceil(now / 60 - 1e-6) * 60 if now > visit[ARRIVES] else visit[ARRIVES]
            leaves = max(arrives, visit[LEAVES])
            now = max(now, visit[LEAVES])
            result.append([visit[SEQUENCE], visit[STATION], arrives, leaves, visit[NAME], number])
        return way, result

    if driven(visits, 0)[0] <= LISTED_LONGEST:
        return driven(visits, 0)[1], [("listed: kept with times that can be driven", visits[0], visits[-1])]
    groups, pieces = [[visits[0]]], []
    for before, visit in zip(visits, visits[1:]):
        if visit[ARRIVES] // 60 == before[ARRIVES] // 60:
            groups[-1].append(visit)
        else:
            groups.append([visit])
    for group in groups:                                                # [stops, whether the next piece follows without a gap]
        if driven(group, 0)[0] > LISTED_LONGEST:                        # too long by itself
            pieces.append([[], False])
        elif pieces and pieces[-1][0] and driven(pieces[-1][0] + group, 0)[0] <= LISTED_LONGEST:
            pieces[-1][0] += group
        else:
            pieces.append([list(group), False])
            if len(pieces) > 1 and pieces[-2][0]:
                pieces[-2][1] = True
    shared = [piece + pieces[number + 1][0][:1] if follows else piece for number, (piece, follows) in enumerate(pieces)]
    result = [visit for number, piece in enumerate(piece for piece in shared if len(piece) > 1) for visit in driven(piece, number)[1]]
    lost = {visit[SEQUENCE] for visit in visits} - {visit[SEQUENCE] for visit in result}
    number = max((visit[PIECE] for visit in result), default=-1) + 1
    for part in parts_of_lost(places, visits, lost, may or {visit[SEQUENCE]: (True, True) for visit in visits}) if lost else []:
        result += [[*visit, (get_on, get_off)] for visit, (_, get_on, get_off) in zip(driven([visit for visit, _, _ in part], number)[1], part)]
        number += 1
    back = lost & {visit[SEQUENCE] for visit in result}
    what = "listed: left out" if not result else "listed: split" if not lost else "listed: split, long groups in parts" if back == lost else "listed: split, some stops left out"
    return result, [(what, visits[0], visits[-1])]


def correct_trip(places, visits, train, may=None):
    """Corrects the visits [sequence, station, arrives, leaves, name of the stop, 0] of one trip. Returns the visits that remain and
    what was done: [("moved", visit, station), ("left out", visit, None), ("time", visit, later visit), ("listed: ...", first visit,
    last visit)]. The last value of a visit is the number of the piece it belongs to, if the trip was split."""
    fastest, usual, done = (FASTEST_TRAIN_KMH, USUAL_TRAIN_KMH, []) if train else (FASTEST_KMH, USUAL_KMH, [])

    def jump(a, b):
        km = places.distance(a[STATION], b[STATION])
        return km > JUMP_KM and km * 3600 > (b[ARRIVES] - a[LEAVES] + SPARE_SECONDS) * fastest

    def fast(a, b):
        km = places.distance(a[STATION], b[STATION])
        return km > JUMP_KM and km * 3600 > (b[ARRIVES] - a[LEAVES] + SPARE_SECONDS) * usual

    is_list = not train and listed(places, visits)
    right = set()                                                       # visits whose place is right after all
    while len(visits) > 1:
        jumps = [i for i in range(len(visits) - 1) if jump(visits[i], visits[i + 1])]
        best = None
        for i in sorted({i + side for i in jumps for side in (0, 1)} - {i for i, visit in enumerate(visits) if visit[SEQUENCE] in right}):
            before, after = visits[i - 1] if i else None, visits[i + 1] if i + 1 < len(visits) else None
            if before and after:
                there, back, direct = (places.distance(*pair) for pair in ((before[STATION], visits[i][STATION]), (visits[i][STATION], after[STATION]), (before[STATION], after[STATION])))
                if (visits[i][STATION] in places.doubtful and not is_list or fast(before, visits[i]) and fast(visits[i], after)) and not jump(before, after) and 2 * direct < there + back:
                    best = max(best or (0,), (there + back - direct, i))
            elif len(visits) > 2:
                far = places.distance(visits[i][STATION], (before or after)[STATION])
                if far > AREA_KM or visits[i][STATION] in places.doubtful and not is_list:
                    best = max(best or (0,), (far, i))
        if best is None:
            break
        i = best[1]
        before, after = visits[i - 1] if i else None, visits[i + 1] if i + 1 < len(visits) else None
        found = []
        for station in {station for own in (visits[i][NAME], places.stations[visits[i][STATION]][0]) for station in places.called(words(own))} - {visits[i][STATION]}:
            moved = [visits[i][SEQUENCE], station, *visits[i][ARRIVES:]]
            sides = [places.distance(neighbour[STATION], station) for neighbour in (before, after) if neighbour]
            if max(sides) <= SAME_NAME_KM and not (before and jump(before, moved)) and not (after and jump(moved, after)):
                found.append((sum(sides), station))
        if found:
            done.append(("moved", visits[i], min(found)[1]))
            visits[i] = [visits[i][SEQUENCE], min(found)[1], *visits[i][ARRIVES:]]
        elif visits[i][STATION] in places.doubtful and not is_list and best[0] > DETOUR_KM or best[0] > AREA_KM:
            done.append(("left out", visits.pop(i), None))
        else:
            right.add(visits[i][SEQUENCE])

    def first_jump():
        """(i, j): the first visit j that is reached too fast, and the nearest earlier visit i from which it is."""
        for j in range(1, len(visits)):
            for i in range(j - 1, -1, -1):
                if visits[j][ARRIVES] - visits[i][LEAVES] > 600 and j - i > 1:
                    break
                if jump(visits[i], visits[j]):
                    return i, j

    if is_list:
        return drive_through(places, visits, may) if len(visits) > 1 else ([], [("listed: left out", *visits * 2)])

    # wrong times
    while pair := first_jump():
        i, late_from = pair
        known = places.usual_seconds.get((visits[i][STATION], visits[late_from][STATION])) if i + 1 == late_from else None
        needed = known or math.ceil(places.distance(visits[i][STATION], visits[late_from][STATION]) / usual * 60) * 60
        late = needed - (visits[late_from][ARRIVES] - visits[i][LEAVES])
        if late > LONGEST_SHIFT:
            side = range(late_from) if late_from <= len(visits) - late_from else range(late_from, len(visits))
            done += [("left out", visits[j], None) for j in side]
            visits = [visit for j, visit in enumerate(visits) if j not in side]
            continue
        done.append(("time", visits[i], visits[late_from]))
        if late_from == 1 and visits[0][LEAVES] >= late:
            visits[0] = [*visits[0][:ARRIVES], min(visits[0][ARRIVES], visits[0][LEAVES] - late), visits[0][LEAVES] - late, *visits[0][NAME:]]
            continue
        old_ride = 0
        for j in range(late_from, len(visits)):                             # late from here on, until a longer stop or a slow ride makes up for it
            sequence, station, arrives, leaves, *rest = visits[j]
            if j > late_from:                                             # a ride keeps its length, unless it was slower than usual anyway
                usual_ride = math.ceil(places.distance(visits[j - 1][STATION], station) / usual * 60 + 1) * 60
                late = max(0, visits[j - 1][LEAVES] + min(old_ride, usual_ride) - arrives)
            if not late:
                break
            old_ride = visits[j + 1][ARRIVES] - leaves if j + 1 < len(visits) else 0
            visits[j] = [sequence, station, arrives + late, max(leaves, arrives + late), *rest]
    return visits, done


def correct(connection):
    connection.execute("""CREATE OR REPLACE TEMP TABLE places AS SELECT stop_id, coalesce(stop_name, '') AS name, stop_lat::DOUBLE AS latitude, stop_lon::DOUBLE AS longitude,
                          coalesce(parent_station, '') AS parent FROM stops""")
    connection.execute("""CREATE OR REPLACE TEMP TABLE visited AS SELECT DISTINCT stop_id FROM stop_times JOIN (SELECT DISTINCT trip_id FROM service_day_trips) USING(trip_id)""")

    far = connection.execute(f"""SELECT s.stop_id, s.name, s.latitude, s.longitude, p.name, {KM.format('s', 'p')} AS km
                                 FROM places s JOIN places p ON p.stop_id = s.parent JOIN visited v ON v.stop_id = s.stop_id WHERE km >= {PARENT_LIMIT_KM} ORDER BY km DESC, s.stop_id""").fetchall()
    for stop, name, latitude, longitude, parent, km in far:
        near = connection.execute(f"""WITH here AS (SELECT {latitude!r}::DOUBLE AS latitude, {longitude!r}::DOUBLE AS longitude)
            SELECT q.stop_id, q.name, {KM.format('here', 'q')} AS away FROM here, places q
            WHERE q.stop_id IN (SELECT station_id FROM stop_station JOIN visited USING(stop_id)) AND away <= {NEAR_KM} ORDER BY away, q.stop_id LIMIT 1""").fetchone()
        connection.execute("UPDATE stop_station SET station_id = ? WHERE stop_id = ?", [near[0] if near else stop, stop])
        print(f"wrong parent: {name} ({stop}) lies {km:.1f} km from {parent}; it counts as {near[1] + ' (' + near[0] + ')' if near else 'a station of its own'}")

    places = Places({row[0]: row[1:] for row in connection.execute(
        "SELECT stop_id, name, latitude, longitude FROM places WHERE stop_id IN (SELECT station_id FROM stop_station JOIN visited USING(stop_id))").fetchall()})
    corrections, told, trips = [], collections.Counter(), 0
    for kind in ("weekday", "friday", "saturday", "sunday"):            # one after the other, to save memory
        rows = connection.execute(f"""
            WITH events AS (SELECT d.trip_id, d.route_type, st.stop_sequence, ss.station_id, st.arrival_seconds, st.departure_seconds, p.latitude, p.longitude, own.name, st.can_board, st.can_alight
                            FROM stop_times st JOIN service_day_trips d USING(trip_id) JOIN stop_station ss USING(stop_id) JOIN places p ON p.stop_id = ss.station_id JOIN places own ON own.stop_id = st.stop_id
                            WHERE d.kind = '{kind}'),
            pairs AS (SELECT trip_id, route_type, departure_seconds, latitude, longitude, lead(arrival_seconds) OVER o AS arrives, lead(latitude) OVER o AS latitude_2, lead(longitude) OVER o AS longitude_2
                      FROM events WINDOW o AS (PARTITION BY trip_id ORDER BY stop_sequence)),
            minutes AS (SELECT DISTINCT trip_id FROM events, (VALUES (0), (1)) two(later) GROUP BY trip_id, arrival_seconds // 60 + later     -- any two minutes in a row
                        HAVING 111.195 * sqrt(pow(max(latitude) - min(latitude), 2) + pow((max(longitude) - min(longitude)) * cos(radians(min(latitude))), 2)) > {JUMP_KM}),
            hasty AS (SELECT trip_id FROM pairs WHERE route_type <> {RAIL} GROUP BY trip_id     -- the other two forms of rule 4; listed() looks closely
                      HAVING count(arrives) >= {EVEN_RIDES} AND count(*) FILTER (WHERE arrives - departure_seconds IN (60, 120)) >= {EVEN_SHARE} * count(arrives)
                         AND sum(111.195 * sqrt(pow(latitude - latitude_2, 2) + pow((longitude - longitude_2) * cos(radians(latitude)), 2))) * 3600 > sum(arrives - departure_seconds) * {LISTED_KMH}
                      UNION SELECT DISTINCT trip_id FROM (SELECT trip_id FROM events WHERE route_type <> {RAIL} GROUP BY trip_id, arrival_seconds HAVING count(*) >= {CROWD})),
            jumps AS (SELECT trip_id FROM minutes UNION SELECT trip_id FROM hasty UNION SELECT trip_id FROM (SELECT *, 111.195 * sqrt(pow(latitude - latitude_2, 2) + pow((longitude - longitude_2) * cos(radians(latitude)), 2)) AS km FROM pairs)
                      WHERE km > {JUMP_KM} AND km * 3600 > (arrives - departure_seconds + {SPARE_SECONDS}) * CASE WHEN route_type = {RAIL} THEN {FASTEST_TRAIN_KMH} ELSE {FASTEST_KMH} END)
            SELECT trip_id, route_type, stop_sequence, station_id, arrival_seconds, departure_seconds, name, can_board, can_alight FROM events JOIN jumps USING(trip_id) ORDER BY trip_id, stop_sequence""").fetchall()
        may = collections.defaultdict(dict)
        found, train, close, jumped = collections.defaultdict(list), {}, set(), collections.defaultdict(lambda: (set(), set()))
        for trip, route_type, *visit, can_board, can_alight in rows:
            may[trip][visit[SEQUENCE]] = (bool(can_board), bool(can_alight))
            found[trip].append([*visit, 0])
            train[trip] = route_type == RAIL
        for trip, visits in found.items():
            is_list = not train[trip] and listed(places, visits)
            limit = FASTEST_TRAIN_KMH if train[trip] else FASTEST_KMH
            for a, b in zip(visits, visits[1:]):
                km = places.distance(a[STATION], b[STATION])
                if km > JUMP_KM and km * 3600 > (b[ARRIVES] - a[LEAVES] + SPARE_SECONDS) * limit:
                    close.add((a[STATION], b[STATION], limit, km))
                    if not is_list:                                     # a list says nothing about the places
                        jumped[a[STATION], b[STATION]][0].add((trip, a[SEQUENCE]))
                        jumped[a[STATION], b[STATION]][1].add((trip, b[SEQUENCE]))
        places.usual_seconds, places.doubtful = {}, set()
        if close:
            all_visits = dict(connection.execute(f"""SELECT ss.station_id, count(*) FROM stop_times JOIN service_day_trips d USING(trip_id) JOIN stop_station ss USING(stop_id)
                WHERE d.kind = '{kind}' AND ss.station_id IN (SELECT unnest(?::VARCHAR[])) GROUP BY 1""", [list({station for pair in jumped for station in pair})]).fetchall())
            places.doubtful = blamed(jumped, all_visits)
            connection.execute("CREATE OR REPLACE TEMP TABLE too_close AS SELECT unnest(?) AS a, unnest(?) AS b, unnest(?) AS fastest, unnest(?) AS km", [list(column) for column in zip(*sorted(close))])
            places.usual_seconds = {(a, b): math.ceil(seconds / 60) * 60 for a, b, seconds in connection.execute(f"""
                WITH hops AS (SELECT ss.station_id AS a, lead(ss.station_id) OVER o AS b, lead(st.arrival_seconds) OVER o - st.departure_seconds AS seconds
                              FROM stop_times st JOIN service_day_trips d USING(trip_id) JOIN stop_station ss USING(stop_id) WHERE d.kind = '{kind}'
                              WINDOW o AS (PARTITION BY trip_id ORDER BY stop_sequence))
                SELECT a, b, median(seconds) FROM hops JOIN too_close USING(a, b) WHERE km * 3600 <= (seconds + {SPARE_SECONDS}) * fastest AND seconds > 0 GROUP BY a, b""").fetchall()}
        for trip, visits in found.items():
            before = {visit[SEQUENCE]: tuple(visit) for visit in visits}
            after, done = correct_trip(places, visits, train[trip], may[trip])
            now_at = collections.defaultdict(list)                      # a stop where a listed trip is split has two visits
            for visit in after:
                now_at[visit[SEQUENCE]].append(tuple(visit))
            for sequence, visit in before.items():
                for now in now_at[sequence] if now_at[sequence] != [visit] and now_at[sequence] else [None] if not now_at[sequence] else []:
                    corrections.append((kind, trip, sequence, now[STATION] if now else None, (now or visit)[ARRIVES], (now or visit)[LEAVES], f"{trip}#{now[PIECE] + 1}" if now and now[PIECE] else None, *(now[MAY] if now and len(now) > MAY else (None, None))))
            trips += [tuple(visit) for visit in after] != list(before.values())
            for what, visit, other in done:
                told[what, visit[STATION], visit[NAME], other[STATION] if what == "time" or what.startswith("listed") else other, 0 if what != "time" else other[ARRIVES] - visit[LEAVES]] += 1
    connection.execute("CREATE OR REPLACE TABLE visit_corrections (kind VARCHAR, trip_id VARCHAR, stop_sequence INTEGER, station_id VARCHAR, arrival_seconds INTEGER, departure_seconds INTEGER, new_trip_id VARCHAR, can_board BOOLEAN, can_alight BOOLEAN)")
    if corrections:
        connection.execute("INSERT INTO visit_corrections SELECT unnest(?), unnest(?), unnest(?), unnest(?::VARCHAR[]), unnest(?), unnest(?), unnest(?::VARCHAR[]), unnest(?::BOOLEAN[]), unnest(?::BOOLEAN[])", [list(column) for column in zip(*corrections)])
    connection.execute("DELETE FROM trips WHERE contains(trip_id, '#') AND trip_id NOT IN (SELECT trip_id FROM stop_times)")      # of an earlier run
    connection.execute("INSERT INTO trips SELECT t.* REPLACE (n.new_trip_id AS trip_id) FROM trips t JOIN (SELECT DISTINCT trip_id, new_trip_id FROM visit_corrections WHERE new_trip_id IS NOT NULL) n USING(trip_id)")
    connection.execute("""INSERT INTO service_day_trips SELECT d.* REPLACE (n.new_trip_id AS trip_id) FROM service_day_trips d
                          JOIN (SELECT DISTINCT kind, trip_id, new_trip_id FROM visit_corrections WHERE new_trip_id IS NOT NULL) n USING(kind, trip_id)""")
    for (what, station, stop, other, ride), count in sorted(told.items(), key=lambda item: (item[0][0], -item[1], str(item[0]))):
        name, latitude, longitude = places.stations[station]
        if what == "time":
            print(f"wrong time: {places.distance(station, other):.1f} km in {ride} s, {name} ({station}) > {places.stations[other][0]} ({other}): {count} trips")
        elif what.startswith("listed"):
            print(f"{what}: {name} ({station}) > {places.stations[other][0]} ({other}): {count} trips")
        else:
            print(f"wrong place: {stop} (station {name}, {station}) at {latitude:.4f}, {longitude:.4f}: {count} visits " + (f"moved to {places.stations[other][0]} ({other})" if other else "left out"))
    count = lambda kind: sum(number for key, number in told.items() if key[0] == kind)
    print(f"wrong parents {len(far)} | visits moved {count('moved')}, left out {count('left out')} | rides with a wrong time {count('time')} | trips corrected {trips}")
    for what, count in sorted(collections.Counter(what for what, number in told.items() for what in [what[0]] * number if what.startswith("listed")).items()):
        print(f"trips on demand, {what}: {count}")
