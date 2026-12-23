"""Join two countries' timetables at their common border.

Usage: python3 -I prep/link_countries.py <first> <second> <built_first> <built_second> <database_first> <database_second> <outlines> <output_folder>

  <built_*>     folders with stations.raw.bin, hops-<kind>.bin and trip-ids-<kind>.txt (build_stations.py, build_service_day.py)
  <database_*>  the DuckDB files of the feeds, for line names and operators; - where the folder holds trip-facts-<kind>.tsv.gz
  <outlines>    germany=<geojson>,luxembourg=<geojson>, and further countries the trips may touch
Any two countries can be joined; the first is the one that stands earlier in countries.json, Germany before all.

Neither country's own files are changed. Writes into <output_folder>:
  link-stations.bin     which stations of the second country are stations of the first
  link-<kind>.bin       per kind of day: trips of either country that the link replaces, the joined trips that take their
                        place, and hops of the first country's trips abroad that the Deutschlandticket does not cover
  link-relations-<kind>.json   which trips are the same train, stop by stop, and which follow each other; for link_groups.py, not published
  link-report.txt       counts per border section before and after, and the doubtful cases
A station number in a link: 0 and up = the first country's number; below 0 = -(the second country's number) - 1.
The rules are in prep/README.md, "Joining at the border". False connections are worse than missing ones: what is not clear stays apart.
"""
import collections
import difflib
import gzip
import hashlib
import json
import math
import os
import re
import sys
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb
import numpy as np

from apart_walks import add_apart_walks, estimated_seconds
from container import content_hash, read_container, write_container
from country_outlines import mark_countries
from country_settings import country_settings
from country_ticket import covered_hop

KINDS = ["weekday", "friday", "saturday", "sunday"]
RAIL = 2
SAME_STATION_METRES = 150           # with similar names
SAME_TRAIN_STATION_METRES = 400     # both train stations, with similar names; without similar names SAME_STATION_METRES
SAME_EVENT_METRES = 500             # two stations this close may be the same stop of the same trip
SAME_EVENT_SECONDS = 120            # so may two times this close
DRIFT_SECONDS = 360                                         # the same train in both feeds, of one line or to the minute at one end of the shared part
SEAM_SECONDS = 119                  # longest stand at a border station where one feed ends a trip and the other goes on; from 120 s on
                                    # the engine lets people change anyway, so nothing is lost by leaving longer ones apart
SAME_NAME_METRES = 1500             # two train stations with exactly the same words in their names: one feed may have a poor position (Hergenrath)
LAST_STOP_SECONDS = 600             # the first or last stop of the same train or bus line may differ this much (one feed rounds the last leg up)
ROUNDING_SECONDS = 0                # how much a trip may be off in the country its file is from; 60 would allow for files that round differently
THIRD_COUNTRY_SECONDS = 300         # the same for a ride that begins or ends in a third country, where neither file is the one that counts
LONG_TRAIN_STOPS, LONG_TRAIN_SECONDS = 8, 1800      # see end_on_the_way()
MISPLACED_METRES = 3000             # see misplaced_end()
BORDER_POINT = re.compile(r"(\((Gr|fr|Grenze)\)|\[Grenze\])$")
ACROSS_METRES, ACROSS_SECONDS, ACROSS_SPEED = 40_000, 2700, 45      # see across_the_border(); metres per second
CONFIRMING_TRIPS = 4                # this many repeated trips make two stops SAME_EVENT_METRES apart the same station

first, second, built_first, built_second, database_first, database_second, outlines, output_folder = sys.argv[1:9]
os.makedirs(output_folder, exist_ok=True)
# trains the operator's own timetable runs through under one number, though each feed ends or renames them at the border; every entry names its source
through_trains = [entry for entry in country_settings(second).get("through_trains", []) if entry["with"] == first]
# neighbours whose file and this one both end a train at their own last station before the border, under one number, so that they share no station
numbers_across = first in country_settings(second).get("same_number_across", [])
# lines the first country's file has with another timetable than the operator, whose own file is the second country's: they count there alone
operators_file_counts = [entry for entry in country_settings(second).get("operators_file_counts", []) if entry["with"] == first]
# trains inside the second country that its own feed is known to leave out, though the first one's has them; every entry says why
known_gaps = [entry for entry in country_settings(second).get("known_gaps", []) if entry["with"] == first]
rule = country_settings(second)["ticket_rule"]         # only used next to Germany, whose feed marks whole trips; the others mark every hop
report_lines = []


def report(*parts):
    text = " ".join(str(part) for part in parts)
    report_lines.append(text)
    print(text, flush=True)


class Side:
    """One country's stations and trips."""

    def __init__(self, country, built, database):
        self.country, self.built = country, built
        header, streams = read_container(f"{built}/stations.raw.bin")
        self.count = header["station_count"]
        self.latitude, self.longitude = streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7
        names, offsets = streams["names_utf8"].tobytes(), streams["name_offsets"]
        self.names = [names[offsets[index]:offsets[index + 1]].decode() for index in range(self.count)]
        self.train = streams["train_station"].astype(bool)
        self.where = mark_countries(outlines, self.latitude, self.longitude)
        self.train_numbers = {}
        self.connection = None if database == "-" else duckdb.connect(database, read_only=True)
        if self.connection:
            self.connection.execute("PRAGMA threads=1")

    def facts_of(self, kind, numbers, identifiers):
        """Trip number -> (line, operator, route type); train numbers go to self.train_numbers, where the folder names them."""
        path = f"{self.built}/trip-facts-{kind}.tsv.gz"
        if os.path.exists(path):
            wanted, found = set(numbers), {}
            with gzip.open(path, "rt", encoding="utf-8") as lines:
                next(lines)
                for number, text in enumerate(lines):
                    if number in wanted:
                        _, line, train_number, operator, route_type, _ = text.rstrip("\n").split("\t")
                        self.train_numbers[kind, number] = train_number
                        found[number] = (line, operator, int(route_type))
            return found
        found = {row[0]: row[1:] for row in self.connection.execute(
            """SELECT trip_id, coalesce(route_short_name, ''), coalesce(agency_name, ''), route_type::INTEGER FROM trips JOIN routes USING(route_id)
               LEFT JOIN agency USING(agency_id) WHERE trip_id IN (SELECT unnest(?))""", [[identifiers[number] for number in numbers]]).fetchall()}
        return {number: found[identifiers[number]] for number in numbers}

    def train_ends(self, kind):
        """Train number -> [(trip, first station, departure, last station, arrival)]."""
        hops = np.memmap(f"{self.built}/hops-{kind}.bin", dtype="<i4", mode="r", offset=32).reshape(-1, 6)
        starts = np.flatnonzero(np.r_[True, np.diff(np.asarray(hops[:, 4])) != 0])
        lasts = np.r_[starts[1:], len(hops)] - 1
        found = collections.defaultdict(list)
        with gzip.open(f"{self.built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as lines:
            next(lines)
            for trip, text in enumerate(lines):
                _, line, train_number, _, route_type, _ = text.rstrip("\n").split("\t")
                number = re.fullmatch(r"\D*0*(\d+)", train_number or line)
                if number and int(route_type) == RAIL:
                    found[number[1]].append((trip, int(hops[starts[trip], 0]), int(hops[starts[trip], 2]), int(hops[lasts[trip], 1]), int(hops[lasts[trip], 3])))
        return found

    def load_day(self, kind, near, more=()):
        """Reads the trips that touch one of the stations marked in near (a boolean per station), and those numbered in more."""
        hops = np.memmap(f"{self.built}/hops-{kind}.bin", dtype="<i4", mode="r", offset=32).reshape(-1, 6)
        pieces, step = [], 2_000_000
        for start in range(0, len(hops), step):
            # a trip may lie across two pieces, so whole trips are marked first
            piece = np.asarray(hops[start:start + step])
            pieces.append(np.unique(piece[near[piece[:, 0]] | near[piece[:, 1]], 4]))
        wanted = np.zeros(int(hops[-1, 4]) + 1, dtype=bool)
        wanted[np.concatenate(pieces)] = True
        wanted[list(more)] = True
        kept, places = [], []
        for start in range(0, len(hops), step):
            piece = np.asarray(hops[start:start + step])
            chosen = np.flatnonzero(wanted[piece[:, 4]])
            kept.append(piece[chosen])
            places.append(chosen + start)
        kept, places = np.concatenate(kept), np.concatenate(places)
        identifiers = [] if os.path.exists(f"{self.built}/trip-facts-{kind}.tsv.gz") else [
            line.rsplit(",", 3)[0] for line in open(f"{self.built}/trip-ids-{kind}.txt", encoding="utf-8").read().splitlines()[1:]]
        streams = read_container(f"{self.built}/service-day-{kind}.raw.bin")[1]
        covered, modes = streams["trip_deutschlandticket"] > 0, streams["trip_mode"]
        # a neighbour's feed says of every hop whether the ticket counts, Germany's of whole trips
        hop_covered = streams["hop_deutschlandticket"][places] if "hop_deutschlandticket" in streams else covered[kept[:, 4]]
        numbers = np.unique(kept[:, 4]).tolist()
        facts = self.facts_of(kind, numbers, identifiers)
        starts = np.r_[np.flatnonzero(np.r_[True, kept[1:, 4] != kept[:-1, 4]]), len(kept)]
        trips = {}
        for position, number in enumerate(numbers):
            line, operator, route_type = facts[number]
            here = slice(starts[position], starts[position + 1])
            trips[number] = Trip(self, number, kept[here], line, operator, route_type, bool(covered[number]), int(modes[number]), hop_covered[here], self.train_numbers.get((kind, number), ""))
        return trips


class Trip:
    def __init__(self, side, number, hops, line, operator, route_type, covered, mode, hop_covered, train_number=""):
        self.train_number = train_number
        self.mode = mode                                    # kind of vehicle, for the change times
        self.side, self.number, self.line, self.operator, self.route_type, self.covered = side, number, line, operator, route_type, covered
        code = (lambda station: int(station)) if side is FIRST else (lambda station: -int(station) - 1)
        self.hops = [(code(row[0]), code(row[1]), int(row[2]), int(row[3]), int(row[5]), bool(counts)) for row, counts in zip(hops, hop_covered)]
        # a hop: from, to, departure, arrival, who may get on and off, whether the ticket counts there
        # events: station, arrival (None at the start), departure (None at the end)
        self.events = [(self.hops[0][0], None, self.hops[0][2])] + \
            [(hop[1], hop[3], following[2]) for hop, following in zip(self.hops, self.hops[1:])] + [(self.hops[-1][1], self.hops[-1][3], None)]

    def text(self):
        clock = lambda seconds: f"{seconds // 3600}:{seconds % 3600 // 60:02d}"
        return (f"{self.side.country} {self.line or '?'} ({self.operator}) {name_of(self.events[0][0])} {clock(self.events[0][2])}"
                f" > {name_of(self.events[-1][0])} {clock(self.events[-1][1])}")


FIRST = Side(first, built_first, database_first)
SECOND = Side(second, built_second, database_second)
side_of = lambda code: (FIRST, code) if code >= 0 else (SECOND, -code - 1)


def name_of(code):
    side, station = side_of(code)
    return side.names[station]


def where_is(code):
    side, station = side_of(code)
    return side.where[station]


def metres_between(a, b):
    (side_a, station_a), (side_b, station_b) = side_of(a), side_of(b)
    latitude = side_a.latitude[station_a]
    return math.hypot((latitude - side_b.latitude[station_b]) * 111195,
                      (side_a.longitude[station_a] - side_b.longitude[station_b]) * 111195 * math.cos(math.radians(latitude)))


# Bulgarian and Greek letters as Latin ones; without this a name in another script has no words at all, and Ruse is not Русе
LETTERS = str.maketrans(dict(pair.split(":") for pair in (
    "а:a б:b в:v г:g д:d е:e ж:zh з:z и:i й:y к:k л:l м:m н:n о:o п:p р:r с:s т:t у:u ф:f х:h ц:ts ч:ch ш:sh щ:sht ъ:a ы:y ь: э:e ю:yu я:ya ё:e і:i ї:yi є:ye ґ:g "
    "α:a ά:a β:v γ:g δ:d ε:e έ:e ζ:z η:i ή:i θ:th ι:i ί:i ϊ:i ΐ:i κ:k λ:l μ:m ν:n ξ:x ο:o ό:o π:p ρ:r σ:s ς:s τ:t υ:y ύ:y ϋ:y φ:f χ:ch ψ:ps ω:o ώ:o").split(" ")))


def words(name):
    plain = unicodedata.normalize("NFKD", unicodedata.normalize("NFC", name.lower().replace("ß", "ss")).translate(LETTERS)).encode("ascii", "ignore").decode()
    plain = re.sub(r"strasse\b|str\b", "str", re.sub(r"[^a-z0-9]+", " ", plain))
    return [word for word in plain.split() if word not in ("bahnhof", "bf", "hbf", "hauptbahnhof", "gare", "station", "stasjon", "bus", "zob", "st", "lux", "luxembourg", "luxemburg", "nl", "dk", "f", "be")]


def bus_words(name):
    """The words of a bus stop's name without those for a bus station."""
    return sorted(word for word in words(name) if word not in ("busstation", "bussterminal", "busstasjon", "bussstasjon"))


def contained(a, b):
    """The same words in both names, or all words of the shorter one (at least two) in the longer one."""
    a, b = set(words(a)), set(words(b))
    return a == b or len(a & b) >= 2 and (a <= b or b <= a)


def similar(a, b):
    a, b = words(a), words(b)
    if not a or not b:
        return a == b
    shared = sum(1 for word in a if difflib.get_close_matches(word, b, 1, 0.8))
    # one name inside the other ("Orscholz, Cloef" and "Cloef, Orscholz Mettlach") counts from two words on: a bare place name says too little
    return shared >= max(len(a), len(b)) or shared >= 2 and shared >= min(len(a), len(b)) or difflib.SequenceMatcher(None, " ".join(a), " ".join(b)).ratio() >= 0.8


# ---- stations: all pairs within SAME_EVENT_METRES ----
cell = 0.01
grid = collections.defaultdict(list)
for station in range(SECOND.count):
    grid[int(SECOND.latitude[station] // cell), int(SECOND.longitude[station] // cell)].append(station)
latitude_cells, longitude_cells = np.floor(FIRST.latitude / cell).astype(int), np.floor(FIRST.longitude / cell).astype(int)
close = collections.defaultdict(list)       # first country's station -> [(metres, code of the second's)]
for station in range(FIRST.count):
    row, column = int(latitude_cells[station]), int(longitude_cells[station])
    for down in (-1, 0, 1):
        for right in (-1, 0, 1):
            for other in grid.get((row + down, column + right), ()):
                metres = metres_between(station, -other - 1)
                if metres <= SAME_EVENT_METRES:
                    close[station].append((metres, -other - 1))
near_first = np.zeros(FIRST.count, bool)
near_first[list(close)] = True
near_second = np.zeros(SECOND.count, bool)
near_second[[-code - 1 for pairs in close.values() for _, code in pairs]] = True
report(f"stations of {first} within {SAME_EVENT_METRES} m of one of {second}: {near_first.sum():,}; of {second}: {near_second.sum():,}")
# train stations with the same name further apart; they only become one station when trips confirm it
trains_named = collections.defaultdict(list)
for station in np.flatnonzero(SECOND.train):
    trains_named[tuple(sorted(words(SECOND.names[station])))].append(int(station))
for station in np.flatnonzero(FIRST.train):
    for other in trains_named.get(tuple(sorted(words(FIRST.names[station]))) or None, ()):
        metres = metres_between(int(station), -other - 1)
        if SAME_EVENT_METRES < metres <= SAME_NAME_METRES:
            close[int(station)].append((metres, -other - 1))
            near_first[station] = near_second[other] = True
            report(f"  {metres:.0f} m apart with the same name, taken for one if trips confirm it: {FIRST.names[station]} | {SECOND.names[other]}")
# "same_stations": pairs whose names and places differ too much for the rules above; they too only become one station when trips confirm it,
# unless the entry says "without_trips" (one file has the station twice); such a pair goes before every other of the second country's station
named_same = {}
for entry in country_settings(second).get("same_stations", []):
    if entry["with"] == first:
        pairs = [(station, other) for station in (number for number, name in enumerate(FIRST.names) if name == entry["first"]) for other in (number for number, name in enumerate(SECOND.names) if name == entry["second"])]
        if len(pairs) != 1:
            sys.exit(f"same_stations: {len(pairs)} pairs for {entry['first']} | {entry['second']}, expected one")
        (station, other), metres = pairs[0], metres_between(pairs[0][0], -pairs[0][1] - 1)
        if (metres, -other - 1) not in close[station]:
            close[station].append((metres, -other - 1))
        near_first[station] = near_second[other] = True
        if entry.get("without_trips"):
            named_same[-other - 1] = (station, metres)
        report(f"  {metres:.0f} m apart, named in countries.json, taken for one{'' if entry.get('without_trips') else ' if trips confirm it'}: {entry['first']} | {entry['second']}")
close_pairs = {(station, code) for station, pairs in close.items() for _, code in pairs}

candidates = []
for station, pairs in close.items():
    for metres, code in pairs:
        both_trains = FIRST.train[station] and SECOND.train[-code - 1]
        alike = similar(FIRST.names[station], SECOND.names[-code - 1])
        if not FIRST.train[station] and not SECOND.train[-code - 1] and bus_words(FIRST.names[station]) == bus_words(SECOND.names[-code - 1]):
            alike = True                                    # Narvik busstation and Narvik bussterminal
        if FIRST.train[station] != SECOND.train[-code - 1] and sorted(words(FIRST.names[station])) != sorted(words(SECOND.names[-code - 1])):
            alike = False                                   # a railway station and a bus stop in the same street
        if metres <= SAME_STATION_METRES and (alike or both_trains) or metres <= SAME_TRAIN_STATION_METRES and alike and both_trains:
            candidates.append((not both_trains, metres, station, code, "name and place"))


# ---- trips ----
def shared_events(a, b, most=SAME_EVENT_SECONDS):
    """Index pairs of events that are the same stop at the same time, both ascending."""
    pairs, start = [], 0
    for index, (station, arrival, departure) in enumerate(a.events):
        for other in range(start, len(b.events)):
            code, other_arrival, other_departure = b.events[other]
            if (station, code) not in close_pairs:
                continue
            times = [abs(x - y) for x, y in ((departure, other_departure), (arrival, other_arrival)) if x is not None and y is not None]
            if not times:                                    # one trip ends where the other begins: a seam, not a shared event
                times = [abs((arrival or departure) - (other_departure or other_arrival))]
            if min(times) <= most:
                pairs.append((index, other))
                start = other + 1
                break
    return pairs


def border_point(code):
    """Points on the border in the German feed where nobody gets on or off ("Aachen Süd(Gr)", "Vise(fr)"); no other feed has them."""
    return bool(BORDER_POINT.search(name_of(code)))


def stops_of(trip):
    return [index for index, event in enumerate(trip.events) if not border_point(event[0])]


def with_ends(pairs, a, b):
    """Adds the first and the last stop where both trips have it and only the times differ a little more."""
    for index, moment in ((0, 2), (-1, 1)):
        i, j = stops_of(a)[index], stops_of(b)[index]
        beyond = (i, j) < pairs[0] and i < pairs[0][0] and j < pairs[0][1] if index == 0 else i > pairs[-1][0] and j > pairs[-1][1]
        times = [trip.events[at][moment] or trip.events[at][3 - moment] for trip, at in ((a, i), (b, j))]
        if beyond and (a.events[i][0], b.events[j][0]) in close_pairs and abs(times[0] - times[1]) <= LAST_STOP_SECONDS:
            pairs = [(i, j)] + pairs if index == 0 else pairs + [(i, j)]
    return pairs


def end_on_the_way(pairs, a, b):
    """A night train that takes on coaches: one feed lets it begin in Nürnberg at 2:01, in the other it comes from Kufstein and leaves Nürnberg
    at 1:38; all stops after that agree. Adds that stop for two trains with many shared stops, if one begins (ends) there."""
    if len(pairs) < LONG_TRAIN_STOPS:
        return pairs
    for index, moment in ((0, 2), (-1, 1)):
        a_stops, b_stops = stops_of(a), stops_of(b)
        for i, j in [(a_stops[index], j) for j in b_stops] + [(i, b_stops[index]) for i in a_stops]:
            beyond = i < pairs[0][0] and j < pairs[0][1] if index == 0 else i > pairs[-1][0] and j > pairs[-1][1]
            times = [trip.events[at][moment] or trip.events[at][3 - moment] for trip, at in ((a, i), (b, j))]
            if beyond and (a.events[i][0], b.events[j][0]) in close_pairs and abs(times[0] - times[1]) <= LONG_TRAIN_SECONDS:
                pairs = [(i, j)] + pairs if index == 0 else pairs + [(i, j)]
                break
    return pairs


def misplaced_end(pairs, a, b):
    """One feed has a poor position for the station where a train begins or ends (Kalmar, 2.6 km off in the Danish one): for two trains with many shared
    stops, if beyond them each has just one more, in the same minute, and both names begin with the same word."""
    if len(pairs) < LONG_TRAIN_STOPS:
        return pairs
    for index, moment in ((0, 2), (-1, 1)):
        left = [[at for at in stops_of(trip) if (at < pairs[0][side] if index == 0 else at > pairs[-1][side])] for side, trip in enumerate((a, b))]
        if len(left[0]) != 1 or len(left[1]) != 1:
            continue
        mine, theirs = a.events[left[0][0]], b.events[left[1][0]]
        if mine[moment] == theirs[moment] and metres_between(mine[0], theirs[0]) <= MISPLACED_METRES and words(name_of(mine[0]))[:1] == words(name_of(theirs[0]))[:1]:
            pairs = [(left[0][0], left[1][0])] + pairs if index == 0 else pairs + [(left[0][0], left[1][0])]
    return pairs


def other_times_at_home(trip, side, home, other, pairs):
    """Whether the two trips differ by more than a minute at a stop inside the country the first one's file is from."""
    for pair in pairs:
        mine, theirs = trip.events[pair[side]], other.events[pair[1 - side]]
        if where_is(mine[0]) == home and any(abs(x - y) > ROUNDING_SECONDS for x, y in zip(mine[1:], theirs[1:]) if x is not None and y is not None):
            return True
    return False


def at_the_border(theirs, leaves, enters):
    """A stretch between two shared stops that crosses the border, with stops of its own in each file: the hops of the country it leaves up to that file's
    last stop there, those of the other from its first stop there on, and one ride between the two. None if a stop in a third country would be lost, a
    stop lets fewer people on or off than the other file does, or the times do not fit."""
    if len(leaves) != 1 or len(enters) != 1 or max(map(len, theirs)) == 1:
        return None
    side, other = min(leaves), min(enters)
    homes = (first, second)
    out, back = theirs[side], theirs[other]
    left = [where_is(hop[1]) == homes[side] for _, hop in out[:-1]]
    entered = [where_is(hop[0]) == homes[other] for _, hop in back[1:]]
    until, since = sum(left), len(back) - 1 - sum(entered)
    if left != sorted(left, reverse=True) or entered != sorted(entered) or any(
            where_is(station) not in homes for part in theirs for _, hop in part for station in hop[:2]):
        return None
    leaving, entering = out[until][1], back[since][1]
    if not 0 <= entering[3] - leaving[2] or any(hop[4] & 3 != 3 for _, hop in out[:until] + back[since + 1:]) or leaving[4] & 1 == 0 or entering[4] & 2 == 0:
        return None
    ride = (leaving[0], entering[1], leaving[2], entering[3], leaving[4] & 1 | entering[4] & 2, *leaving[5:])
    return out[:until] + [(out[until][0], ride)] + back[since + 1:]


def by_country(a, b, pairs):
    """One trip out of two: each file's hops inside its own country, None if the times do not fit. On the way across the border the file with more
    stops counts, but it leaves by the file of the country it leaves and arrives by the file of the one it enters. A station on the border that each
    file has in its own country belongs to both."""
    (a_start, b_start), (a_end, b_end) = pairs[0], pairs[-1]
    a_before, a_after = any(at < a_start for at in stops_of(a)), any(at > a_end for at in stops_of(a))
    pieces = [(a, hop) for hop in a.hops[:a_start]] if a_before else [(b, hop) for hop in b.hops[:b_start]]
    owners = [{side for side, (event, home) in enumerate(((a.events[i], first), (b.events[k], second))) if where_is(event[0]) == home} for i, k in pairs]
    for (i, k), (next_i, next_k), leaves, enters in zip(pairs, pairs[1:], owners, owners[1:]):
        theirs = [(a, hop) for hop in a.hops[i:next_i]], [(b, hop) for hop in b.hops[k:next_k]]
        inside = leaves & enters
        piece = theirs[inside.pop()] if len(inside) == 1 else theirs[0 if len(theirs[0]) >= len(theirs[1]) else 1]
        if not leaves & enters:                             # across the border, or to a third country, where the fuller file counts
            departs = theirs[min(leaves)][0][1] if leaves else piece[0][1]
            arrives = theirs[min(enters)][-1][1] if enters else piece[-1][1]
            split = at_the_border(theirs, leaves, enters)
            if split:
                pieces += split
                continue
            changed = list(piece)
            hop = changed[0][1]
            changed[0] = (changed[0][0], (departs[0], hop[1], departs[2], hop[3], hop[4] & 2 | departs[4] & 1, *hop[5:]))
            hop = changed[-1][1]
            changed[-1] = (changed[-1][0], (hop[0], arrives[1], hop[2], arrives[3], hop[4] & 1 | arrives[4] & 2, *hop[5:]))
            if all(hop[2] <= hop[3] for _, hop in changed):
                piece = changed
        pieces += piece
    pieces += [(a, hop) for hop in a.hops[a_end:]] if a_after else [(b, hop) for hop in b.hops[b_end:]]
    return in_order(pieces)


def wholly_in(trip, country):
    return all(where_is(station) == country for station, _, _ in trip.events)


def drifting_train(a, b, pairs):
    """The shared events of two trains of one line, or that agree to the minute at one end of the shared part, which drift some minutes apart on the way,
    if the shorter one has nearly all its stops in the other. Two different trains do not leave one platform in the same minute for the same stops."""
    loose = shared_events(a, b, DRIFT_SECONDS)
    if len(loose) <= len(pairs) or len(loose) < 0.9 * min(len(stops_of(a)), len(stops_of(b))):
        return pairs
    differences = lambda i, j: [abs(x - y) for x, y in zip(a.events[i][1:], b.events[j][1:]) if x is not None and y is not None] or [DRIFT_SECONDS]
    apart = [min(differences(*pair)) for pair in (loose[0], loose[-1])]
    same_number = rail(a) and rail(b) and a.train_number and a.train_number == b.train_number        # IR 1095 is only called МБВ in Bulgaria
    return loose if min(apart) < 60 or same_number or a.line.replace(" ", "").upper() == b.line.replace(" ", "").upper() else pairs


def from_end_to_end(pairs, trip, side):
    """Whether the first and the last stop of the trip are both among the shared ones."""
    stops = stops_of(trip)
    return pairs[0][side] <= stops[0] and pairs[-1][side] >= stops[-1]


def rail(trip):
    return trip.route_type == RAIL


def number_of(line):
    return re.sub("[^0-9]", "", line) or line.strip().upper()


def category(trip):
    return "".join(re.findall("^[A-Za-z]+", trip.line)).upper()


def other_regional_line(a, b):
    """Two regional trains that both carry a number, and not the same one: RE4 ends in Aachen where RE18 begins."""
    numbers = [re.sub("[^0-9]", "", trip.line) for trip in (a, b)]
    return category(a) in ("RE", "RB", "S") and all(numbers) and numbers[0] != numbers[1]


def flags_joined(parts):
    return [hop for part in parts for hop in part]


class Joined:
    """A trip put together from pieces of trips of both countries: hops with the trip each one is from."""

    def __init__(self, pieces, originals):
        self.pieces, self.originals = pieces, originals     # pieces: [(trip, hop)]
        self.events = [(pieces[0][1][0], None, pieces[0][1][2])] + [(hop[1], hop[3], None) for _, hop in pieces]
        self.line, self.route_type, self.operator, self.side = originals[0].line, originals[0].route_type, originals[0].operator, originals[0].side
        self.mode = max(original.mode for original in originals)
    text = Trip.text


def extended(item, trip):
    """A trip put together, made longer by one more piece of the same train (one feed may cut a train into three): the new trip, or None, and
    why not. As for two trips: at least two shared stops, and beyond them only one of the two may go on."""
    hops = [hop for _, hop in item.pieces]
    events = [(hops[0][0], None, hops[0][2])] + [(hop[1], hop[3], following[2]) for hop, following in zip(hops, hops[1:])] + [(hops[-1][1], hops[-1][3], None)]
    pairs, start = [], 0
    for index, (station, arrival, departure) in enumerate(trip.events):
        for other in range(start, len(events)):
            code, other_arrival, other_departure = events[other]
            if station != code and (max(station, code), min(station, code)) not in close_pairs:
                continue
            times = [abs(x - y) for x, y in ((departure, other_departure), (arrival, other_arrival)) if x is not None and y is not None]
            if times and min(times) <= SAME_EVENT_SECONDS:
                pairs.append((other, index))
                start = other + 1
                break
    if len(pairs) < 2:
        return None, "one shared stop only"
    (i, k), (i_end, k_end) = pairs[0], pairs[-1]
    if len(pairs) < 0.6 * (min(i_end - i, k_end - k) + 1):
        return None, "few shared stops"
    stops = stops_of(trip)
    before, after = any(at < k for at in stops), any(at > k_end for at in stops)
    known = [index for index, event in enumerate(events) if not border_point(event[0])]
    if before and any(at < i for at in known) or after and any(at > i_end for at in known):
        return None, "run apart beyond the shared part"
    pieces = [(trip, hop) for hop in trip.hops[:k]] + item.pieces[i:] if before else item.pieces
    cut = i_end + len(pieces) - len(item.pieces)
    pieces = pieces[:cut] + [(trip, hop) for hop in trip.hops[k_end:]] if after else pieces
    pieces = in_order(pieces)
    return (Joined(pieces, item.originals + [trip]), "") if pieces else (None, "times do not fit together")


def named_through(item, following):
    """Whether countries.json names these two as one train that goes on at this station."""
    if not (rail(item) and rail(following)):
        return None
    german, other = (item, following) if item.side is FIRST else (following, item)
    here = pieces_of(item)[-1][0].side is FIRST and pieces_of(following)[0][0].side is FIRST       # the first country's feed cuts the train itself
    return next((entry for entry in through_trains if entry.get("cut_by_first", False) == here and (here or item.side is not following.side) and
                 re.search(entry["station"], name_of(item.events[-1][0])) and re.search(entry["line"], german.line) and re.search(entry["line_there"], other.line)), None)


def pieces_of(item):
    return item.pieces if isinstance(item, Joined) else [(item, hop) for hop in item.hops]


def fills_gap(trip):
    """Whether countries.json names this train of the first country as missing in the second country's own files."""
    return trip.side is FIRST and rail(trip) and any(re.search(entry["line"], trip.line) and re.search(entry["operator"], trip.operator) for entry in known_gaps)


given_up = collections.defaultdict(set)  # per kind of day: the first country's trips that countries.json gives up (operators_file_counts)


def join_kind(kind):
    across = across_the_border(kind) if numbers_across else []
    cut_at = np.array([any(entry.get("cut_by_first") and re.search(entry["station"], name) for entry in through_trains) for name in FIRST.names])
    trips = [FIRST.load_day(kind, near_first | cut_at, {entry[2 + entry[1]] for entry in across}), SECOND.load_day(kind, near_second, {entry[3 - entry[1]] for entry in across})]
    report(f"\n== {kind}: trips touching the common stations: {first} {len(trips[0]):,}, {second} {len(trips[1]):,}")
    dropped, joined, doubtful = [set(), set()], [], []
    for entry in operators_file_counts:
        theirs = {number for number, trip in trips[0].items() if re.search(entry["line"], trip.line) and re.search(entry["operator"], trip.operator)}
        assert not theirs or any(re.search(entry["line"], trip.line) and re.search(entry["operator_there"], trip.operator) for trip in trips[1].values()), entry
        dropped[0] |= theirs
        given_up[kind] |= theirs
        report(f"  {entry['line']} ({entry['operator']}): only the operator's own file counts, {len(theirs):,} trips of {first}'s feed dropped")
    handled = collections.Counter()
    evidence = collections.Counter()

    def note_pair(what, a, b, pairs):
        gaps = [abs(x - y) for i, j in pairs for x, y in ((a.events[i][2], b.events[j][2]), (a.events[i][1], b.events[j][1])) if x is not None and y is not None]
        matched_lines[what, "rail" if rail(a) else "bus", a.line, b.line].append((len(pairs), min(len(a.events), len(b.events)), max(gaps, default=0)))
    matched_lines = collections.defaultdict(list)
    relations_across = []               # [number of the first country's trip, number of the second's, which of the two comes first]: see across_the_border()
    relations = []                      # [number of the first country's trip, number of the second's, pairs of stops that are the same]

    # 1. the same trip in both feeds
    events_of_second = collections.defaultdict(list)
    for number, trip in trips[1].items():
        for station, arrival, departure in trip.events:
            if near_second[-station - 1]:
                for bucket in {moment // 300 for moment in (arrival, departure) if moment is not None}:      # both: a train may stand for a while
                    events_of_second[station, bucket].append(number)
    matches = []
    for number, trip in trips[0].items():
        if number in dropped[0]:
            continue
        votes = collections.Counter()
        for station, arrival, departure in trip.events:
            buckets = {moment // 300 + step for moment in (arrival, departure) if moment is not None for step in (-1, 0, 1)}
            for _, code in close.get(station, ()):
                votes.update({number for bucket in buckets for number in events_of_second.get((code, bucket), ())})
        for other, count in votes.most_common(40):
            partner = trips[1][other]
            shuttle = rail(trip) and len(stops_of(trip)) == len(stops_of(partner)) == 2       # the same two stations: one shared time and the other close is enough
            if rail(partner) != rail(trip) or count < 2 and not shuttle:
                continue
            pairs = shared_events(trip, partner)
            if shuttle and len(pairs) == 1:
                pairs = with_ends(pairs, trip, partner)
            if rail(trip):
                pairs = drifting_train(trip, partner, pairs)
            if len(pairs) >= 2:
                same_line = trip.line.replace(" ", "").upper() == partner.line.replace(" ", "").upper()
                if rail(trip) or same_line:
                    pairs = with_ends(pairs, trip, partner)
                if rail(trip):
                    pairs = end_on_the_way(pairs, trip, partner)
                    pairs = misplaced_end(pairs, trip, partner)
                matches.append((len(pairs), same_line, number, other, pairs))
    matches.sort(key=lambda match: (-match[0], not match[1], match[2], match[3]))
    taken = [set(), set()]                  # put together or dropped
    kept = [set(), set()]                   # stays whole and has made a trip of the other feed superfluous; may still be joined with the next piece
    joined_with = {}                        # id of a trip -> what it was put together to
    starts_here, ends_here = set(), set()   # trips both feeds let begin (end) at the same stop: nothing can be joined on there
    for count, same_line, number, other, pairs in matches:
        a, b = trips[0][number], trips[1][other]
        if number in taken[0] and other in taken[1]:
            continue
        if number in taken[0] or other in taken[1] or number in kept[0] or other in kept[1]:
            # one of the two already has its partner; the other is dropped if it only repeats a part of it (one feed cuts trips that the other runs through)
            repeated, side, name, key = (b, 1, second, other) if number in taken[0] or number in kept[0] and other not in taken[1] else (a, 0, first, number)
            # a train with both ends in common is the same one, even where a stop between them is missing or timed differently
            both_ends = rail(a) and from_end_to_end(pairs, repeated, side) and (len(pairs) >= 3 or len(stops_of(repeated)) <= 4)
            # a train cut in two at the border, whose other half has found its train already: the times inside the piece's own country still count (ECE 75
            # Hamburg - Padborg - København), so it is put together below instead of dropped
            own_times = rail(a) and number not in taken[0] and other not in taken[1] and other_times_at_home(repeated, side, name, (b, a)[side], pairs)
            if not own_times and (rail(a) or same_line) and len(pairs) >= (0 if both_ends and len(stops_of(repeated)) <= 4 else 0.6 if both_ends else 0.8 if same_line else 0.9) * len(stops_of(repeated)):
                note_pair("repeats a part, dropped", a, b, pairs)
                dropped[side].add(key)
                taken[side].add(key)
                relations.append([number, other, pairs])
                handled[f"repeats a part of a trip already matched, {name}'s dropped"] += 1
                evidence.update((a.events[i][0], b.events[j][0]) for i, j in pairs)
                continue
            partner = joined_with.get(id(a if side else b))
            if partner and (rail(a) or same_line):          # the next piece of a train that is already put together
                if wholly_in(repeated, (first, second)[1 - side]):
                    doubtful.append(("a piece inside the other country would make its train longer, not added", repeated, partner))
                    continue
                longer, why = extended(partner, repeated)
                if longer is None:
                    doubtful.append((f"{why}, not added to a trip put together", repeated, partner))
                    continue
                if id(partner) in ends_here and partner.events[-1][0] != longer.events[-1][0] or id(partner) in starts_here and partner.events[0][0] != longer.events[0][0]:
                    doubtful.append(("begins or ends here in both feeds, not made longer", repeated, partner))
                    continue
                note_pair("one more piece", a, b, pairs)
                joined[joined.index(partner)] = longer
                joined_with.update({id(original): longer for original in longer.originals})
                (old_start, old_end), (new_start, new_end) = [(item.events[0][0], item.events[-1][0]) for item in (partner, longer)]
                starts_here.update((id(longer),) if id(partner) in starts_here and old_start == new_start else ())
                ends_here.update((id(longer),) if id(partner) in ends_here and old_end == new_end else ())
                dropped[side].add(key)
                taken[side].add(key)
                relations.append([number, other, pairs])
                handled["one more piece of a train put together"] += 1
                evidence.update((a.events[i][0], b.events[j][0]) for i, j in pairs)
                continue
            if number in taken[0] or other in taken[1]:
                continue
        (a_start, b_start), (a_end, b_end) = pairs[0], pairs[-1]
        a_stops, b_stops = stops_of(a), stops_of(b)
        a_before, b_before = sum(at < a_start for at in a_stops), sum(at < b_start for at in b_stops)
        a_after, b_after = sum(at > a_end for at in a_stops), sum(at > b_end for at in b_stops)
        # the same line from the first to the last stop; or a train the other feed has from its first to its last stop, with other times on the way
        whole = same_line and not (a_before or b_before or a_after or b_after) or rail(a) and len(pairs) >= 3 and (from_end_to_end(pairs, a, 0) or from_end_to_end(pairs, b, 1))
        inside_a, inside_b = a_end - a_start, b_end - b_start
        # buses with different numbers are different buses that follow each other on one road, unless one is all of the other to the minute
        if not rail(a) and number_of(a.line) != number_of(b.line):
            gaps = [abs(x - y) for i, j in pairs for x, y in ((a.events[i][2], b.events[j][2]), (a.events[i][1], b.events[j][1])) if x is not None and y is not None]
            if len(pairs) < min(len(a.events), len(b.events)) or max(gaps, default=0) > 60:
                doubtful.append(("other bus number, kept apart", a, b))
                continue
        # buses: two shared stops alone may be two lines in the same street; the shared part must be most of the common stretch
        if not whole and len(pairs) < 0.6 * (min(inside_a, inside_b) + 1) or (not rail(a) and len(pairs) < 3 and not same_line and (a_before or a_after) and (b_before or b_after)):
            if same_line or rail(a):
                doubtful.append(("few shared stops, kept apart", a, b))
            continue
        if a_before and b_before or a_after and b_after:
            if same_line or rail(a):
                doubtful.append(("run apart beyond the shared part, kept apart", a, b))
            continue
        if not rail(a) and not same_line and len(pairs) < 4:
            continue                                        # two bus lines that share a few stops
        # inside a country its own feed counts alone: a piece from the other one that never leaves it makes none of its trains longer
        # and takes the place of none of them
        if wholly_in(a, second) and (a_before or a_after) or wholly_in(b, first) and (b_before or b_after):
            doubtful.append(("a piece inside the other country would make its train longer or take its place, not used", a, b))
            continue
        # both feeds already let one of the two begin (end) here: the other is another train that shares the last stops with it, as an S-Bahn
        # through Brussels leaves in the same minute as the EuroCity that ends there
        # (a trip that is all inside the other adds nothing to it and is dropped below)
        if (b_after and a_before and id(a) in ends_here or a_after and b_before and id(b) in ends_here
                or b_before and a_after and id(a) in starts_here or a_before and b_after and id(b) in starts_here):
            doubtful.append(("one of them begins or ends here in both feeds, kept apart", a, b))
            continue
        evidence.update((a.events[i][0], b.events[j][0]) for i, j in pairs)
        starts_here.update((id(a), id(b)) if not a_before and not b_before else ())
        ends_here.update((id(a), id(b)) if not a_after and not b_after else ())
        note_pair("put together" if (b_before or b_after) and (a_before or a_after) else "one kept", a, b, pairs)
        inside_b_only = not b_before and not b_after and len(pairs) == len(b_stops) and not (wholly_in(a, second) and len(pairs) == len(a_stops))
        inside_a_only = not inside_b_only and not a_before and not a_after and len(pairs) == len(a_stops)
        # the one to be dropped has other times in its own country: both are put together, each country with its own
        if inside_b_only and other_times_at_home(b, 1, second, a, pairs) or inside_a_only and other_times_at_home(a, 0, first, b, pairs):
            pieces = by_country(a, b, pairs)
            if pieces:
                inside_a_only = inside_b_only = False
        if inside_b_only:
            dropped[1].add(other)
            taken[1].add(other)
            kept[0].add(number)
            relations.append([number, other, pairs])
            handled[f"in both feeds, {first}'s kept"] += 1
        elif inside_a_only:
            dropped[0].add(number)
            taken[0].add(number)
            kept[1].add(other)
            relations.append([number, other, pairs])
            handled[f"in both feeds, {second}'s kept"] += 1
        else:
            taken[0].add(number)
            taken[1].add(other)
            # Each feed counts inside its own country: the other one often leaves out stops there or gives other times.
            # They change over at shared stops; on the way across the border the one with more stops counts.
            pieces = by_country(a, b, pairs)
            if pieces is None and whole:                    # one trip with other times on the way: the fuller of the two stays
                side, key = (1, other) if len(a_stops) >= len(b_stops) else (0, number)
                dropped[side].add(key)
                relations.append([number, other, pairs])
                handled[f"in both feeds with other times on the way, {(first, second)[1 - side]}'s kept"] += 1
                continue
            if pieces is None:
                doubtful.append(("times do not fit together, kept apart", a, b))
                continue
            joined.append(Joined(pieces, [a, b]))
            joined_with.update({id(a): joined[-1], id(b): joined[-1]})
            starts_here.update((id(joined[-1]),) if id(a) in starts_here else ())
            ends_here.update((id(joined[-1]),) if id(a) in ends_here else ())
            relations.append([number, other, pairs])
            dropped[0].add(number)
            dropped[1].add(other)
            handled["overlapping, put together"] += 1

    report(f"  matched trips by line ({first}, {second}): trips, fewest shared stops, most stops of the shorter trip not shared, largest difference in seconds")
    for (what, mode, line, other_line), found in sorted(matched_lines.items()):
        differs = "" if line.replace(" ", "").upper() == other_line.replace(" ", "").upper() else "  *"
        report(f"    {what}, {mode} {line or '?'} = {other_line or '?'}: {len(found)}, {min(row[0] for row in found)}, {max(row[1] - row[0] for row in found)}, {max(row[2] for row in found)}{differs}")

    # 2. seams: one feed ends its trip at a station where the other's trip goes on
    def candidates_for_seams():
        in_joined = {id(original) for item in joined for original in item.originals}
        for side in (0, 1):
            for number, trip in trips[side].items():
                if number not in dropped[side] and id(trip) not in in_joined and (fills_gap(trip) or not all(where_is(station) == (second, first)[side] for station, _, _ in trip.events)):
                    yield side, trip                        # trips wholly inside the other country are left to step 3
        for item in joined:
            yield 2, item
    items = list(candidates_for_seams())
    beginning = collections.defaultdict(list)
    for side, item in items:
        if id(item) not in starts_here or through_trains:
            beginning[item.events[0][0]].append((side, item))
    ends = []
    for side, item in items:
        if id(item) in ends_here and not through_trains:
            continue
        station, arrival, _ = item.events[-1]
        others = [code for _, code in close.get(station, ())] if station >= 0 else [code for code in range(0)]
        if station < 0:
            others = near_of_second.get(station, ())
        if station >= 0 and through_trains:
            others = [station] + list(others)
        for other_station in others:
            for other_side, following in beginning.get(other_station, ()):
                wait = following.events[0][2] - arrival
                named = named_through(item, following)
                if not named and (id(item) in ends_here or id(following) in starts_here):
                    continue
                if SEAM_SECONDS < wait <= 660 and not named and rail(item) and rail(following) and (station >= 0) != (other_station >= 0):
                    doubtful.append((f"{wait} s between, longer than a seam", item, following))
                if rail(item) != rail(following) or not 0 <= wait <= (named.get("seconds", 300) if named else SEAM_SECONDS):
                    continue
                if (station >= 0) == (other_station >= 0) and not (named and named.get("cut_by_first")):
                    continue
                if not rail(item) and item.line.replace(" ", "") != following.line.replace(" ", ""):
                    continue
                away, home = metres_between(item.events[0][0], item.events[-1][0]), metres_between(item.events[0][0], following.events[-1][0])
                turns_back = metres_between(item.events[-2][0], following.events[1][0]) < 1000 or home < away / 2
                ends.append((wait, category(item) != category(following) and not named, id(item), id(following), item, following, turns_back))
    ends.sort(key=lambda end: end[:2])
    used_end, used_beginning, next_of, previous_of, seams = set(), set(), {}, {}, []
    for wait, other_category, _, _, item, following, turns_back in ends:
        if id(item) in used_end or id(following) in used_beginning:
            continue
        if turns_back:
            doubtful.append(("would turn back at the border, not joined", item, following))
            continue
        if other_category:
            doubtful.append((f"other kind of train, {wait} s between, not joined", item, following))
            continue
        if rail(item) and other_regional_line(item, following) and not named_through(item, following):
            doubtful.append((f"other regional line, {wait} s between, not joined", item, following))
            continue
        used_end.add(id(item))
        used_beginning.add(id(following))
        next_of[id(item)], previous_of[id(following)] = following, item
        if (item.events[-1][0] >= 0) != (following.events[0][0] >= 0):
            evidence[(item.events[-1][0], following.events[0][0]) if item.events[-1][0] >= 0 else (following.events[0][0], item.events[-1][0])] += CONFIRMING_TRIPS
        handled["seam at the border station, put together"] += 1
        ending, starting = pieces_of(item)[-1][0], pieces_of(following)[0][0]
        if ending.side is FIRST and starting.side is SECOND:
            relations.append([ending.number, starting.number, [[len(ending.events) - 1, 0]]])
        elif ending.side is SECOND and starting.side is FIRST:
            relations.append([starting.number, ending.number, [[0, len(ending.events) - 1]]])
        seams.append(f"{wait:3} s: {item.text()} | {following.text()}")
        waits[wait] += 1
    # the same train number on both sides, without a common station: the way between the two is one ride, from the arrival here to the departure there
    halves, bridges = {}, {}
    for side, item in items:
        for original in (item.originals if isinstance(item, Joined) else [item]):
            halves[0 if original.side is FIRST else 1, original.number] = item
    for seconds, side, number, other in across:
        item, following = halves.get((side, number)), halves.get((1 - side, other))
        if item is None or following is None or id(item) in used_end or id(following) in used_beginning:
            continue
        ending, starting = trips[side][number], trips[1 - side][other]
        if item.events[-1] != ending.events[-1] or following.events[0] != starting.events[0]:
            continue
        used_end.add(id(item))
        used_beginning.add(id(following))
        next_of[id(item)], previous_of[id(following)] = following, item
        bridges[id(item)] = (ending, (ending.events[-1][0], starting.events[0][0], ending.events[-1][1], starting.events[0][2], 3, False))
        relations_across.append([number, other, 0] if side == 0 else [other, number, 1])
        handled["one number, no common station, put together"] += 1
        seams.append(f"{seconds:3} s, {metres_between(ending.events[-1][0], starting.events[0][0]) / 1000:.0f} km between: {item.text()} | {following.text()}")
    report(f"  seams put together: {len(seams)}")
    for text in sorted(seams, key=lambda text: text[4:]):
        report(f"    {text}")
    for side, item in items:
        if id(item) in next_of and id(item) not in previous_of:
            chain, here = [item], item
            while id(here) in next_of:
                here = next_of[id(here)]
                chain.append(here)
            originals = [original for part in chain for original in (part.originals if isinstance(part, Joined) else [part])]
            for part in chain:
                if part in joined:
                    joined.remove(part)
            joined.append(Joined([piece for part in chain for piece in pieces_of(part) + ([bridges[id(part)]] if id(part) in bridges else [])], originals))
            for original in originals:
                dropped[0 if original.side is FIRST else 1].add(original.number)

    # 3. what one feed says about trips that stay inside the other country counts only when that country's own feed says it too
    in_joined = {id(original) for item in joined for original in item.originals}
    abroad_only, parts_abroad, filled = collections.Counter(), collections.Counter(), collections.Counter()
    for side, own, other in ((0, first, second), (1, second, first)):
        for number, trip in trips[side].items():
            if number in dropped[side] or id(trip) in in_joined or number in taken[side] or number in kept[side]:
                continue
            places = [where_is(station) for station, _, _ in trip.events]
            if fills_gap(trip) and all(place == other for place in places):
                filled[f"{trip.line} ({trip.operator})"] += 1
                continue
            if all(place == other for place in places):
                dropped[side].add(number)
                abroad_only[f"{own}'s feed, inside {other}: {'rail' if rail(trip) else 'bus'} {trip.line} ({trip.operator})"] += 1
            elif sum(place == other for place in places) >= 2:
                parts_abroad[f"{own}'s feed, partly inside {other}: {'rail' if rail(trip) else 'bus'} {trip.line} ({trip.operator})"] += 1
    handled["inside the other country and unknown to its own feed, dropped"] = sum(abroad_only.values())
    for text, count in sorted(handled.items()):
        report(f"  {text}: {count:,}")
    for text, count in sorted(filled.items()):
        report(f"  inside {second} and a known gap of its own feed, {first}'s kept: {count:,} {text}")
    for title, lines in (("dropped, because the country's own feed does not know them", abroad_only), ("kept, though the other feed does not know them (the trip crosses the border)", parts_abroad)):
        report(f"  {title}: {sum(lines.values()):,}")
        for text, count in sorted(lines.items(), key=lambda line: -line[1])[:40]:
            report(f"    {count:4}  {text}")
    return trips, dropped, joined, doubtful, evidence, (relations, relations_across)


def across_the_border(kind):
    """Trains that both files let end at their own last station before the border: [(seconds, side of the first half, its trip, the other half's)].
    It is one train if the number is the same, one half ends in its file's country and the other begins in the other one, near enough and with time
    enough for the way. The number alone does not do: local trains far apart may share one. Only for neighbours named in "same_number_across"."""
    ends, found = [side.train_ends(kind) for side in (FIRST, SECOND)], []
    for number in set(ends[0]) & set(ends[1]):
        for side in (0, 1):
            for trip, _, _, station, arrival in ends[side][number]:
                for following, beginning, departure, _, _ in ends[1 - side][number]:
                    code, other = (station, -beginning - 1) if side == 0 else (-station - 1, beginning)
                    metres, seconds = metres_between(code, other), departure - arrival
                    if (where_is(code), where_is(other)) == ((first, second) if side == 0 else (second, first)) and SAME_NAME_METRES < metres <= min(ACROSS_METRES, seconds * ACROSS_SPEED) and 0 < seconds <= ACROSS_SECONDS:
                        found.append((seconds, side, trip, following))
    return sorted(found)


def in_order(pieces):
    """Small differences between the feeds at the place of joining are evened out (at most SAME_EVENT_SECONDS)."""
    result = [pieces[0]]
    for trip, hop in pieces[1:]:
        before = result[-1][1]
        if hop[2] < before[3]:
            if before[3] - hop[2] > SAME_EVENT_SECONDS or before[3] > hop[3]:
                return None
            hop = (hop[0], hop[1], before[3], *hop[3:])
        result.append((trip, hop))
    return result


def hop_covered(trip, hop):
    if first != "germany":
        return hop[5]
    facts = {"line": trip.line, "operator": trip.operator, "route_type": trip.route_type, "touches_germany": True}      # only trips across the border are asked about
    departure, arrival = ({"name": name_of(code), "country": where_is(code)} for code in hop[:2])
    # what the first country's feed runs outside the second country counts as it does without it (Zittau to Liberec has nothing to do with Denmark)
    if trip.side is FIRST and first == "germany" and second not in (departure["country"], arrival["country"]):
        return trip.covered
    if trip.side is FIRST and not trip.covered:
        return False
    return covered_hop(rule, facts, departure, arrival)


def border_section(departure, arrival):
    return " - ".join(sorted((name_of(departure), name_of(arrival))))


near_of_second = collections.defaultdict(list)
for station, code in close_pairs:
    near_of_second[code].append(station)
waits, evidence_of_all_days, results = collections.Counter(), collections.Counter(), {}
for kind in KINDS:
    results[kind] = join_kind(kind)
    evidence_of_all_days.update(results[kind][4])
report("\nseconds between the two halves at a seam: " + ", ".join(f"{wait}: {count}" for wait, count in sorted(waits.items())))

# ---- the same stations: by name and place, or because the same trips stop there ----
for (station, code), count in evidence_of_all_days.items():
    if count >= CONFIRMING_TRIPS:
        both_trains = FIRST.train[station] and SECOND.train[-code - 1]
        metres = metres_between(station, code)
        if metres <= SAME_STATION_METRES or both_trains or contained(FIRST.names[station], SECOND.names[-code - 1]):
            candidates.append((not both_trains, metres, station, code, f"{count} trips in common"))
        else:                               # two stops one after the other, served within SAME_EVENT_SECONDS; the footpath between them stays
            report(f"  {metres:.0f} m apart with other names, kept as two stations: {FIRST.names[station]} | {SECOND.names[-code - 1]} ({count} trips in common)")


def kept_apart_there():
    """Pairs of a bus stop and a train station in a third country that must not become one: the first country's link with that country has them a walk
    apart. Through the second country's number they would be one after all: the coach stops beside Malmö C and Helsingborg C in the German file took the
    long change of the station, and the trains at Copenhagen Airport left from the coach stop 474 m away.
    Known only for third countries whose links with both are there already. Returns the pairs with the seconds of the walk between them: with the third
    country switched off nothing else would hold that walk, and a change from the coach to the train would be lost."""
    data, apart = os.path.dirname(os.path.normpath(output_folder)), {}
    data = os.path.dirname(data)
    for third in (entry.partition("=")[0] for entry in outlines.split(",")):
        tables = {}
        for country in (first, second):
            for one, other in ((third, country), (country, third)):
                folder = f"{data}/{other}/link-{one}"
                if third not in (first, second) and all(os.path.exists(f"{folder}/link-{name}.bin") for name in ("stations", "footpaths")):
                    tables[country] = (one == third, read_container(f"{folder}/link-stations.bin")[1], read_container(f"{folder}/link-footpaths.bin")[1])
        if len(tables) < 2:
            continue
        is_first, stations, paths = tables[first]
        trains_there = read_container(f"{data}/built/native/stations.raw.bin" if third == "germany" else f"{data}/{third}/built/stations.raw.bin")[1]["train_station"]
        third_of = lambda table, is_first: zip(table["same_second"].tolist(), table["same_first"].tolist()) if is_first else zip(table["same_first"].tolist(), table["same_second"].tolist())
        one_there = set(third_of(stations, is_first))
        partners, walks = collections.defaultdict(set), collections.defaultdict(dict)
        for own, there in one_there:
            partners[own].add(there)

        def numbers_of(code):
            """The station's number in the first country, or None, and its numbers in the third."""
            of_first_of_link, station = code >= 0, code if code >= 0 else -code - 1
            return (None, {station}) if of_first_of_link == is_first else (station, partners[station])
        for start, end, seconds in zip(paths["source"].tolist(), paths["target"].tolist(), paths["seconds"].tolist()):
            for (own, _), (_, there) in ((numbers_of(start), numbers_of(end)), (numbers_of(end), numbers_of(start))):
                if own is not None:
                    for number in there:
                        walks[own][number] = min(seconds, walks[own].get(number, seconds))
        second_is, second_stations, _ = tables[second]
        numbers_there = collections.defaultdict(set)
        for own, there in third_of(second_stations, second_is):
            numbers_there[own].add(there)
        for _, _, station, code, _ in candidates:
            if not FIRST.train[station] and FIRST.where[station] == SECOND.where[-code - 1] == third:
                found = [walks[station][there] for there in numbers_there[-code - 1] if trains_there[there] and there in walks[station] and (station, there) not in one_there]
                if found:
                    apart[station, code] = min(found)
    return apart


apart = kept_apart_there()
same = {code: station for code, (station, _) in named_same.items()}
reason = {code: (metres, "named in countries.json") for code, (_, metres) in named_same.items()}
# A feed may hold one train station twice (Basel Bad Bf, and a second one 60 m away for FlixTrain alone): the one where the same trains stop
# counts, not the nearest
trains_in_common = {pair: count for pair, count in evidence_of_all_days.items() if count >= CONFIRMING_TRIPS and FIRST.train[pair[0]] and SECOND.train[-pair[1] - 1]
                    and not border_point(pair[0]) and not border_point(pair[1])}
for _, metres, station, code, why in sorted(candidates, key=lambda entry: (entry[0], -trains_in_common.get(entry[2:4], 0), *entry[1:])):
    if (station, code) in apart:
        report(f"  {metres:.0f} m apart, kept as two stations as in the country they lie in: {FIRST.names[station]} | {name_of(code)}")
        continue
    # each station of the second country gets one of the first; two of the second may be one of the first (platforms of one station)
    # But never two train stations that go by different names there and that no trip confirms: Stockholm Centralstation (20 minutes for a change) and the
    # commuter trains' Stockholm City (9) are not one station because the Danish file has a single "Stockholm C" nearby.
    if code not in same:
        others = [other for other, partner in same.items() if partner == station] if why == "name and place" and SECOND.train[-code - 1] else []
        if any(SECOND.train[-other - 1] and set(words(name_of(other))) != set(words(name_of(code))) for other in others):
            report(f"  {metres:.0f} m apart, kept as a station of its own beside {name_of(others[0])}: {FIRST.names[station]} | {name_of(code)}")
            continue
        same[code], reason[code] = station, (metres, why)
report(f"\nthe same station in both countries: {len(same):,}")
for code, station in sorted(same.items(), key=lambda pair: -reason[pair[0]][0]):
    metres, why = reason[code]
    report(f"  {metres:4.0f} m  {FIRST.names[station]}  =  {SECOND.names[-code - 1]}  ({why})")
codes = np.array(sorted(-code - 1 for code in same), dtype="<i4")
near = []                                   # estimated walks for stops inside the other country, see apart_walks.py: (code, code of that country's stop, seconds)
for own, other, country, code_of, code_of_other in ((FIRST, SECOND, second, lambda station: station, lambda station: same.get(-station - 1, -station - 1)),
                                                    (SECOND, FIRST, first, lambda station: -station - 1, lambda station: station),
                                                    # both in a country without a file of its own: nobody else knows a way from Lodz bus station to Lodz Fabryczna
                                                    (FIRST, SECOND, "", lambda station: station, lambda station: same.get(-station - 1, -station - 1))):
    there, at_home = np.flatnonzero(np.asarray(own.where) == country), np.flatnonzero(np.asarray(other.where) == country)
    paired = set(same) | set(same.values())
    for station in there.tolist():
        if code_of(station) not in paired:
            seconds = estimated_seconds(own.latitude[station], own.longitude[station], other.latitude[at_home], other.longitude[at_home])
            if not np.isfinite(seconds).any():
                continue
            # A file may place a stop wrongly: Hamburg Airport stands in Norderstedt in the Swedish one. Where the country has a stop of that name
            # elsewhere and none within SAME_NAME_METRES, the position is not trusted.
            # (A bus stop is trusted when a stop beside it bears the name of the same place: Aalborg's coach station, though the university has a bus terminal too.)
            beside = {word for at in at_home[np.isfinite(seconds)].tolist() for word in words(other.names[at])}
            alike = [] if not own.train[station] and beside & set(words(own.names[station])) else [at for at in at_home.tolist() if contained(own.names[station], other.names[at])]
            if alike:
                metres = 111195 * np.hypot(other.latitude[alike] - own.latitude[station], (other.longitude[alike] - own.longitude[station]) * np.cos(np.radians(own.latitude[station])))
                if metres.min() > SAME_NAME_METRES:
                    report(f"  {metres.min() / 1000:.1f} km from the stop of that name{' in ' + country if country else ''}, no walks estimated: {own.names[station]}")
                    continue
            near += [(code_of(station), code_of_other(int(at_home[at])), int(seconds[at])) for at in np.flatnonzero(np.isfinite(seconds)).tolist()]
report(f"\nstops without a partner, inside the other country or in one without a file, with stops of the other file near them: {len({row[0] for row in near}):,}")
write_container(f"{output_folder}/link-stations.bin", "link-stations", {
    "same_second": codes, "same_first": np.array([same[-int(code) - 1] for code in codes], dtype="<i4"),
    **({"apart_first": np.array([station for station, _ in apart], dtype="<i4"), "apart_second": np.array([same.get(code, code) for _, code in apart], dtype="<i4"),
        "apart_seconds": np.array(list(apart.values()), dtype="<u2")} if apart else {}),
    **({name: np.array([row[at] for row in near], dtype=kind) for at, (name, kind) in enumerate((("near_stop", "<i4"), ("near_other", "<i4"), ("near_seconds", "<u2")))} if near else {})}, True)
add_apart_walks(output_folder)

canonical = lambda code: same.get(code, code)
clock = lambda seconds: f"{seconds // 3600}:{seconds % 3600 // 60:02d}"


def bring_back(kind):
    """A trip is left out only if every ride between two of its stops that are not in the other country is still there on one trip that is left, leaving no
    earlier and arriving no later (up to ROUNDING_SECONDS): the other file's trip may stop at a station that is not taken for the same one. A trip
    that is there twice does no harm, a lost stop does. (checks/countries_lost.py looks at the same without this code.)"""
    trips, dropped, joined, _, _, _ = results[kind]
    brought_back, examples = collections.Counter(), {}
    lists = [(trip.hops, None) for side in (0, 1) for number, trip in trips[side].items() if number not in dropped[side]] + [([hop for _, hop in item.pieces], None) for item in joined]
    boards, leaves = collections.defaultdict(list), []

    def add(hops):
        reached = collections.defaultdict(list)
        for place, hop in enumerate(hops):
            if hop[4] & 1:
                boards[canonical(hop[0])].append((hop[2], len(leaves), place))
            if hop[4] & 2:
                reached[canonical(hop[1])].append((place + 1, hop[3]))
        leaves.append(reached)
    for hops, _ in lists:
        add(hops)
    for side, home, away in ((0, first, second), (1, second, first)):       # a stop in a third country is as good as one at home
        for number in sorted(dropped[side] - (given_up[kind] if side == 0 else set())):
            trip = trips[side][number]
            on = [(place, canonical(hop[0]), hop[2]) for place, hop in enumerate(trip.hops) if hop[4] & 1 and where_is(hop[0]) != away]
            off = [(place + 1, canonical(hop[1]), hop[3]) for place, hop in enumerate(trip.hops) if hop[4] & 2 and where_is(hop[1]) != away]
            for place, station, departure in on:
                options = [(departure - moment, other, at) for moment, other, at in boards[station] if departure - THIRD_COUNTRY_SECONDS <= moment <= departure + 3600]

                def still_there(end, target, arrival):
                    most = ROUNDING_SECONDS if where_is(trip.hops[place][0]) == where_is(trip.hops[end - 1][1]) == home else THIRD_COUNTRY_SECONDS
                    return any(early <= most and stop > at and moment <= arrival + most for early, other, at in options for stop, moment in leaves[other].get(target, ()))
                gone = next((f"{name_of(station)} {clock(departure)} > {name_of(target)} {clock(arrival)}" for end, target, arrival in off
                             if end > place and target != station and not still_there(end, target, arrival)), None)
                if gone:
                    examples.setdefault((home, trip.line), gone)
                    dropped[side].discard(number)
                    add(trip.hops)
                    brought_back[f"{home}'s feed: {'rail' if rail(trip) else 'bus'} {trip.line} ({trip.operator})"] += 1
                    break
    report(f"\n== {kind}: stays although the other file has it too, because a ride inside its own country would be lost: {sum(brought_back.values())}")
    for text, count in brought_back.most_common(40):
        report(f"  {count:4}  {text}")
    for (home, line), gone in examples.items():
        report(f"        for example {line}: {gone}")


for kind in KINDS:
    bring_back(kind)
for kind in KINDS:
    trips, dropped, joined, doubtful, _, (relations, relations_across) = results[kind]
    before, after = [collections.Counter(), collections.Counter()], collections.Counter()

    def count_borders(counter, hops, mode):
        for departure, arrival in ((hop[0], hop[1]) for hop in hops):
            ends = {where_is(departure), where_is(arrival)}
            if ends == {first, second}:
                counter[mode, border_section(canonical(departure), canonical(arrival))] += 1
    for side in (0, 1):
        for number, trip in trips[side].items():
            count_borders(before[side], trip.hops, "rail" if rail(trip) else "bus")
            if number not in dropped[side]:
                count_borders(after, trip.hops, "rail" if rail(trip) else "bus")
    for item in joined:
        count_borders(after, [hop for _, hop in item.pieces], "rail" if rail(item) else "bus")
    report(f"\n== {kind}: trips per border section, both directions ({first}'s feed, {second}'s feed, joined)")
    for key in sorted(set(before[0]) | set(before[1]) | set(after)):
        report(f"  {key[0]:<5} {before[0][key]:>4} {before[1][key]:>4} {after[key]:>5}   {key[1]}")
    report(f"== {kind}: doubtful, {len(doubtful):,}")
    for why, a, b in doubtful[:60]:
        report(f"  {why}: {a.text()} | {b.text()}")

    uncovered = []                      # hops of the first country's kept trips that the ticket does not cover, though its file says so
    for number, trip in trips[0].items():
        if first == "germany" and number not in dropped[0] and trip.covered:       # other feeds say it of every hop themselves
            uncovered += [(number, index) for index, hop in enumerate(trip.hops) if not hop_covered(trip, hop)]
    joined.sort(key=lambda item: ([canonical(hop[0]) for _, hop in item.pieces], item.events[0][2]))
    rows = [(index, position, canonical(hop[0]), canonical(hop[1]), *hop[2:5], hop_covered(trip, hop))
            for index, item in enumerate(joined) for position, (trip, hop) in enumerate(item.pieces)]
    json.dump({"relations": relations, "joined": [[[0 if original.side is FIRST else 1, original.number] for original in item.originals] for item in joined], **({"across": relations_across} if relations_across else {})},
              open(f"{output_folder}/link-relations-{kind}.json", "w"), separators=(",", ":"))
    rows = [row for row in rows if row[2] != row[3]]        # the place of joining: one station under two numbers
    table = np.array(rows, dtype=np.int64).reshape(-1, 8)
    starts = np.flatnonzero(np.r_[True, table[1:, 0] != table[:-1, 0]]) if len(table) else np.zeros(0, int)
    is_first = np.zeros(len(table), bool)
    is_first[starts] = True
    arrival_before = np.r_[0, table[:-1, 5]] if len(table) else np.zeros(0, int)
    station_before = np.r_[0, table[:-1, 3]] if len(table) else np.zeros(0, int)
    dwell = np.where(is_first, 0, table[:, 4] - arrival_before)
    ride = table[:, 5] - table[:, 4]
    assert (dwell >= 0).all() and (ride >= 0).all() and (ride < 65535).all() and (dwell < 65535).all()
    mismatch = np.flatnonzero(~is_first & (table[:, 2] != station_before))
    streams = {
        "replaced_first": np.array(sorted(dropped[0]), dtype="<i4"), "replaced_second": np.array(sorted(dropped[1]), dtype="<i4"),
        "uncovered_first_trip": np.array([pair[0] for pair in uncovered], dtype="<i4"), "uncovered_first_hop": np.array([pair[1] for pair in uncovered], dtype="<u2"),
        "trip_first_station": table[starts, 2].astype("<i4"), "trip_start_time": table[starts, 4].astype("<i4"),
        "trip_hops": np.diff(np.r_[starts, len(table)]).astype("<u2"), "trip_mode": np.array([joined[index].mode for index in table[starts, 0]], dtype="<u1"),
        "hop_arrival_station": table[:, 3].astype("<i4"), "hop_ride": ride.astype("<u2"), "hop_dwell": dwell.astype("<u2"),
        "hop_flags": table[:, 6].astype("<u1"), "hop_deutschlandticket": table[:, 7].astype("<u1"),
        "mismatch_hop": mismatch.astype("<i4"), "mismatch_station": table[mismatch, 2].astype("<i4"),
    }
    size = write_container(f"{output_folder}/link-{kind}.bin", "link", streams, True, trip_count=len(starts), hop_count=len(table))
    report(f"== {kind}: {len(starts):,} joined trips with {len(table):,} hops take the place of {len(dropped[0]):,} trips of {first} and {len(dropped[1]):,} of {second}; "
           f"{len(uncovered):,} hops not covered; places where the joined trip changes station {len(mismatch):,}; {size:,} bytes")
# what the numbers in the link refer to: package_countries.py refuses a link built for other files
if first == "germany":
    built_for = {"stations": hashlib.sha256(open(f"{built_first}/stations.raw.bin", "rb").read()).hexdigest(),
                 "days": {kind: f"data/service-day-{kind}.{content_hash(f'{built_first}/service-day-{kind}.bin')}.bin" for kind in KINDS}}
else:
    built_for = {country: {"stations": hashlib.sha256(open(f"{built}/stations.raw.bin", "rb").read()).hexdigest(),
                           "days": {kind: content_hash(f"{built}/service-day-{kind}.bin") for kind in KINDS}} for country, built in ((first, built_first), (second, built_second))}
json.dump(built_for, open(f"{output_folder}/built-for.json", "w"), indent=1)
open(f"{output_folder}/link-report.txt", "w", encoding="utf-8").write("\n".join(report_lines) + "\n")
