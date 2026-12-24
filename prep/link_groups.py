"""Trains (and buses) that run through three countries or more: one whole trip instead of the halves the links between pairs leave.

Usage: python3 -I prep/link_groups.py <output folder> <country> <country> <country> [...]          (all countries that are built, e.g. data/groups germany netherlands belgium)

Run after link_countries.py for every pair. A link knows two countries only. With three in use, each of its links would close and
keep other versions of the same train, so that it runs twice, ends at a border or disappears. The links write down which trips are
the same train (link-relations-<kind>.json). Here all trips of one train are put together, for every set of three or more of the
countries in which it is one train: <output>/<a>-<b>-<c>/group.json and group-<kind>.bin. The page loads the file of a set when all its
countries are on. It closes every version that the countries, their links and the smaller sets hold of these trains, and adds the
whole trip. Format: TECHNICAL-NOTES.md 14.3; "sources" may also name a smaller set. group-report.txt lists every train and has to be read.

Putting together: as in link_countries.py. A trip all of whose stops another one has adds no stops, only its times inside its own country. The timetable of a
country counts inside it, and across a border the one with more stops. A version with a ride that the whole trip does not have stays open beside it. Where times do not fit or trips run apart, nothing is joined: the
versions then stay side by side and the report says so.
"""
import collections
import gzip
import hashlib
import itertools
import json
import os
import re
import shutil
import sys
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np

from container import content_hash, read_container, write_container
from country_outlines import mark_countries
from country_settings import country_settings
from country_ticket import covered_where_it_runs

KINDS = ["weekday", "friday", "saturday", "sunday"]
LARGEST_DIFFERENCE = 120                                    # as SAME_EVENT_SECONDS in link_countries.py
THIRD_COUNTRY_SECONDS = 300                                 # as in link_countries.py: more is not a difference between two files but another ride
SAME_END_SECONDS, SAME_END_METRES = 300, 5000      # see same_end()
output, *countries = sys.argv[1:]
order = ["germany"] + list(json.load(open("countries.json"))["neighbours"])
countries = sorted(countries, key=order.index)
data = os.environ.get("COUNTRY_DATA", "data")
built = {country: f"{data}/built/native" if country == "germany" else f"{data}/{country}/built" for country in countries}
land = {country: f"{data}/walking/work/germany_land.geojson" if country == "germany" else f"{data}/{country}/work/land.geojson" for country in countries}
link_folder = lambda pair: f"{data}/{pair[1]}/link-{pair[0]}"
links = [pair for pair in itertools.combinations(countries, 2) if os.path.exists(f"{link_folder(pair)}/link-relations-weekday.json")]
rule_of = {country: country_settings(country)["ticket_rule"] for country in countries if country != "germany"}
clock = lambda seconds: f"{seconds // 3600}:{seconds % 3600 // 60:02d}"
border_point = re.compile(r"\((Gr|fr|Grenze)\)$")

names, where, points = {}, {}, {}
for country in countries:
    header, streams = read_container(f"{built[country]}/stations.raw.bin")
    text_of, offsets = streams["names_utf8"].tobytes(), streams["name_offsets"]
    names[country] = [text_of[offsets[index]:offsets[index + 1]].decode() for index in range(header["station_count"])]
    points[country] = np.array([streams["latitude_e7"], streams["longitude_e7"]]) / 1e7
    where[country] = mark_countries(",".join(f"{name}={path}" for name, path in land.items()), streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7)


class Trip:
    """hops: (from station, to station, departure, arrival, who may get on and off, ticket)"""

    def __init__(self, country, number, hops, facts, covered, hop_covered, mode):
        self.key, self.country, self.mode = (country, number), country, mode
        self.line, self.operator, self.route_type = facts
        described = {"line": self.line, "operator": self.operator, "route_type": self.route_type, "touches_germany": True}
        self.hops = []
        for row, counts in zip(hops.tolist(), hop_covered.tolist()):
            if country == "germany":                        # its file marks whole trips
                ends = [{"name": names[country][station], "country": where[country][station]} for station in row[:2]]
                counts = covered and covered_where_it_runs("nowhere", rule_of, described, *ends)
            self.hops.append((row[0], row[1], row[2], row[3], row[5], bool(counts)))
        self.stations = [self.hops[0][0]] + [hop[1] for hop in self.hops]


def load(country, kind, numbers):
    hops = np.memmap(f"{built[country]}/hops-{kind}.bin", dtype="<i4", mode="r", offset=32).reshape(-1, 6)
    streams = read_container(f"{built[country]}/service-day-{kind}.raw.bin")[1]
    trip_of_hop = np.ascontiguousarray(hops[:, 4])
    path, facts = f"{built[country]}/trip-facts-{kind}.tsv.gz", {}
    if os.path.exists(path):
        with gzip.open(path, "rt", encoding="utf-8") as lines:
            next(lines)
            for number, line_text in enumerate(lines):
                if number in numbers:
                    _, line, _, operator, route_type, _ = line_text.rstrip("\n").split("\t")
                    facts[number] = (line, operator, int(route_type))
    else:
        import duckdb
        identifiers = {}
        with open(f"{built[country]}/trip-ids-{kind}.txt", encoding="utf-8") as lines:
            next(lines)
            for number, line_text in enumerate(lines):
                if number in numbers:
                    identifiers[line_text.rstrip("\n").rsplit(",", 3)[0]] = number
        connection = duckdb.connect(f"{data}/work/feed.duckdb" if country == "germany" else f"{data}/{country}/work/feed.duckdb", read_only=True)
        connection.execute("PRAGMA threads=1")
        for identifier, *values in connection.execute("""SELECT trip_id, coalesce(route_short_name, ''), coalesce(agency_name, ''), route_type::INTEGER FROM trips JOIN routes USING(route_id)
                LEFT JOIN agency USING(agency_id) WHERE trip_id IN (SELECT unnest(?))""", [list(identifiers)]).fetchall():
            facts[identifiers[identifier]] = tuple(values)
    found = {}
    for number in sorted(numbers):
        here = slice(np.searchsorted(trip_of_hop, number), np.searchsorted(trip_of_hop, number, "right"))
        covered = bool(streams["trip_deutschlandticket"][number])
        flags = streams["hop_deutschlandticket"][here] if "hop_deutschlandticket" in streams else np.full(here.stop - here.start, covered)
        found[country, number] = Trip(country, number, np.asarray(hops[here]), facts[number], covered, flags, int(streams["trip_mode"][number]))
    return found


class Whole:
    """A trip under construction. pieces: (trip, hop); classes: per stop the name of the place shared with other versions, or None."""

    def __init__(self, trip, class_of):
        self.pieces = [(trip, hop) for hop in trip.hops]
        self.classes = [class_of(trip.key, index) for index in range(len(trip.stations))]

    def station(self, index):
        owner, hop = self.pieces[min(index, len(self.pieces) - 1)]
        if hop[0] is None and index < len(self.pieces):     # the way between two halves, see add_across()
            owner, hop = self.pieces[index - 1]
            return owner.country, hop[1]
        return owner.country, hop[0] if index < len(self.pieces) else hop[1]

    def stops(self, start, end):
        return sum(not is_border_point(*self.station(index)) for index in range(start, end))


def is_border_point(country, station):
    return bool(border_point.search(names[country][station]))


def same_end(whole, trip, pairs):
    """The files can disagree by some minutes, or by some kilometres, about the outer stops of one train, so that the links did not name them one stop each
    (Praha - København: 6:28 in the Danish file, 6:31 in the Czech and German ones; the Danish one has Praha 2.5 km off). From the shared stops outwards the
    next stop of the one and of the other are the same as long as their names begin with the same word and they lie near each other in time and space."""
    first_word = lambda name: re.split(r"[^a-z]+", unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower())[0]

    def moments(pieces, index):         # arrival and departure
        return ([pieces[index - 1][1][3]] if index else []) + ([pieces[index][1][2]] if index < len(pieces) else [])

    def same(mine, theirs):
        (country, station), other = whole.station(mine), trip.stations[theirs]
        (latitude, longitude), (their_latitude, their_longitude) = (points[country][:, station], points[trip.country][:, other])
        metres = 111195 * np.hypot(latitude - their_latitude, (longitude - their_longitude) * np.cos(np.radians(latitude)))
        seconds = min(abs(one - two) for one in moments(whole.pieces, mine) for two in moments([(trip, hop) for hop in trip.hops], theirs))
        return metres <= SAME_END_METRES and seconds <= SAME_END_SECONDS and first_word(names[country][station]) == first_word(names[trip.country][other])

    pairs = list(pairs)
    while min(pairs[0]) > 0 and same(pairs[0][0] - 1, pairs[0][1] - 1):
        pairs.insert(0, (pairs[0][0] - 1, pairs[0][1] - 1))
    while pairs[-1][0] < len(whole.pieces) and pairs[-1][1] < len(trip.hops) and same(pairs[-1][0] + 1, pairs[-1][1] + 1):
        pairs.append((pairs[-1][0] + 1, pairs[-1][1] + 1))
    return pairs


def add(whole, trip, class_of):
    """None, or why the trip cannot be put together with what there is."""
    position = {name: index for index, name in reversed(list(enumerate(whole.classes))) if name is not None}
    pairs, last = [], -1
    for index in range(len(trip.stations)):
        at = position.get(class_of(trip.key, index), -1)
        if at > last:
            pairs.append((at, index))
            last = at
    if not pairs:
        return "no common stop"
    pairs = same_end(whole, trip, pairs)
    own_stops = [index for index in range(len(trip.stations)) if not is_border_point(trip.country, trip.stations[index])]
    matched = {index for _, index in pairs}
    adds_nothing = matched.issuperset(own_stops)            # then only its times count, and only inside its own country
    (a_start, b_start), (a_end, b_end) = pairs[0], pairs[-1]
    a_before, b_before = whole.stops(0, a_start), sum(index < b_start for index in own_stops)
    a_after, b_after = whole.stops(a_end + 1, len(whole.classes)), sum(index > b_end for index in own_stops)
    if a_before and b_before or a_after and b_after:
        return "run apart"
    theirs, their_classes = [(trip, hop) for hop in trip.hops], [class_of(trip.key, index) for index in range(len(trip.stations))]
    pieces = theirs[:b_start] if b_before else whole.pieces[:a_start]
    classes = their_classes[:b_start] if b_before else whole.classes[:a_start]
    for (i, k), (next_i, next_k) in zip(pairs, pairs[1:]):
        places = {where[country][station] for country, station in (whole.station(i), whole.station(next_i))}
        inside = places.pop() if len(places) == 1 else ""
        owners = {owner.country for owner, _ in whole.pieces[i:next_i]}
        if adds_nothing:
            keep = inside != trip.country or inside in owners or next_i - i > next_k - k
        elif inside in owners or inside == trip.country:
            keep = inside in owners
        else:
            keep = next_i - i >= next_k - k
        pieces = pieces + (whole.pieces[i:next_i] if keep else theirs[k:next_k])
        classes = classes + (whole.classes[i:next_i] if keep else their_classes[k:next_k])
    pieces = pieces + (theirs[b_end:] if b_after else whole.pieces[a_end:])
    classes = classes + (their_classes[b_end:] if b_after else whole.classes[a_end:])
    result = pieces[:1]
    for owner, hop in pieces[1:]:
        before = result[-1][1]
        if hop[2] < before[3]:
            if before[3] - hop[2] > LARGEST_DIFFERENCE or before[3] > hop[3]:
                return None if adds_nothing else "times do not fit"
            hop = (hop[0], hop[1], before[3], *hop[3:])
        result.append((owner, hop))
    whole.pieces, whole.classes = result, classes
    return None


def add_across(whole, trip, class_of, across):
    """For halves of a train that share no station (link_countries.py: across_the_border): puts trip before or after the one it belongs to. True if done."""
    theirs, their_classes = [(trip, hop) for hop in trip.hops], [class_of(trip.key, index) for index in range(len(trip.stations))]
    for before, after in across:
        if trip.key not in (before, after):
            continue
        other, at_end = (before, True) if trip.key == after else (after, False)
        partner = trips.get(other)
        if partner is None:
            continue
        stop = len(partner.stations) - 1 if at_end else 0
        place, name = (partner.country, partner.stations[stop]), class_of(other, stop)
        found = [index for index in range(len(whole.classes)) if whole.station(index) == place or name is not None and whole.classes[index] == name]
        if not found:
            continue
        if at_end and not whole.stops(found[-1] + 1, len(whole.classes)):
            index = found[-1]
            arrival, departure = whole.pieces[index - 1][1][3], trip.hops[0][2]
            if arrival <= departure:
                whole.pieces = whole.pieces[:index] + [(trip, (None, trip.stations[0], arrival, departure, 3, False))] + theirs
                whole.classes = whole.classes[:index + 1] + their_classes
                return True
        if not at_end and not whole.stops(0, found[0]):
            index = found[0]
            arrival, departure = trip.hops[-1][3], whole.pieces[index][1][2]
            if arrival <= departure:
                country, station = whole.station(index)
                owner = whole.pieces[index][0]
                whole.pieces = theirs + [(owner, (None, station, arrival, departure, 3, False))] + whole.pieces[index:]
                whole.classes = their_classes + whole.classes[index:]
                return country == owner.country
    return False


def told(pieces):
    (first, start), (last, end) = pieces[0], pieces[-1]
    parts = [f"{owner.country} {owner.line or '?'}" for owner, _ in itertools.groupby(pieces, key=lambda piece: piece[0])]
    return f"{names[first.country][start[0]]} {clock(start[2])} > {names[last.country][end[1]]} {clock(end[3])}, {len(pieces) + 1} stops, from: {' + '.join(parts)}"


def root(item, parent):
    parent.setdefault(item, item)
    while parent[item] != item:
        parent[item] = item = parent[parent[item]]
    return item


def shared_stations(chosen):
    """Two functions over the stations that the links between these countries take for one: the name of the place, the same for all its numbers;
    and whether it counts: the country it lies in has it in its own file, or is none of these."""
    parent = {}
    for pair in links:
        if set(pair) <= set(chosen):
            table = read_container(f"{link_folder(pair)}/link-stations.bin")[1]
            for one, other in zip(table["same_first"].tolist(), table["same_second"].tolist()):
                parent[root((pair[1], other), parent)] = root((pair[0], one), parent)
    same = lambda place: root(place, parent) if place in parent else place
    at_home = lambda place: where[place[0]][place[1]] == place[0] or where[place[0]][place[1]] not in chosen
    known = {same(place) for place in list(parent) if at_home(place)}
    return same, lambda place: at_home(place) or same(place) in known


def joined_by_link(pair, kind):
    """The trips a link adds: number -> hops as ((country, station), (country, station), departure, arrival, who may get on and off)."""
    table = read_container(f"{link_folder(pair)}/link-{kind}.bin")[1]
    place = lambda code: (pair[0], code) if code >= 0 else (pair[1], -code - 1)
    changes, at, result = dict(zip(table["mismatch_hop"].tolist(), table["mismatch_station"].tolist())), 0, {}
    arrivals, ride, dwell, flags = (table[name].tolist() for name in ("hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"))
    for number, (station, moment, count) in enumerate(zip(table["trip_first_station"].tolist(), table["trip_start_time"].tolist(), table["trip_hops"].tolist())):
        hops = []
        for index in range(at, at + count):
            departure = moment + dwell[index]
            moment = departure + ride[index]
            hops.append((place(changes.get(index, station)), place(arrivals[index]), departure, moment, flags[index]))
            station = arrivals[index]
        at += count
        result[number] = hops
    return result


def hops_of_whole(whole):
    """The hops as ((country, station), (country, station), departure, arrival, who may get on and off); the way between two halves begins where the first one ends."""
    return [((owner.country, hop[0]) if hop[0] is not None else (whole.pieces[index - 1][0].country, whole.pieces[index - 1][1][1]), (owner.country, hop[1]), *hop[2:5])
            for index, (owner, hop) in enumerate(whole.pieces)]


def lost_ride(hops, left, same, counts):
    """The first ride of a trip between two stations that count and that none of the trips left offers, up to THIRD_COUNTRY_SECONDS earlier or later. Or None."""
    for place, (start, _, departure, _, flags) in enumerate(hops):
        if not flags & 1 or not counts(start):
            continue
        boarded = [(other, at) for other in left for at, hop in enumerate(other) if hop[4] & 1 and hop[2] >= departure - THIRD_COUNTRY_SECONDS and same(hop[0]) == same(start)]
        for _, end, _, arrival, leaving in hops[place:]:
            if leaving & 2 and counts(end) and same(end) != same(start) and not any(hop[4] & 2 and hop[3] <= arrival + THIRD_COUNTRY_SECONDS and same(hop[1]) == same(end) for other, at in boarded for hop in other[at:]):
                return f"{names[start[0]][start[1]]} {clock(departure)} > {names[end[0]][end[1]]} {clock(arrival)}"
    return None


shutil.rmtree(output, ignore_errors=True)
files, reports, stays = collections.defaultdict(dict), collections.defaultdict(list), collections.defaultdict(list)      # per set of countries
for kind in KINDS:
    relations = {pair: json.load(open(f"{link_folder(pair)}/link-relations-{kind}.json")) for pair in links}
    edges, parent = [((pair[0], one), (pair[1], other), stops) for pair, found in relations.items() for one, other, stops in found["relations"]], {}
    across = [((pair[0], one), (pair[1], other))[::-1 if order_of else 1] for pair, found in relations.items() for one, other, order_of in found.get("across", [])]
    edges += [(before, after, []) for before, after in across]
    for one, other, _ in edges:
        parent[root(one, parent)] = root(other, parent)
    components = collections.defaultdict(set)
    for item in list(parent):
        components[root(item, parent)].add(item)
    components = [sorted(members) for members in components.values() if len({country for country, _ in members}) >= 3]
    component_of = {item: index for index, members in enumerate(components) for item in members}
    edges_of = collections.defaultdict(list)
    for edge in edges:
        if edge[0] in component_of:
            edges_of[component_of[edge[0]]].append(edge)
    trips = {}
    for country in countries:
        numbers = {number for name, number in component_of if name == country}
        if numbers:
            trips.update(load(country, kind, numbers))
    joined_of = collections.defaultdict(set)                # original -> joined trips of links and smaller sets that hold it: (source, number)
    for pair, found in relations.items():
        for number, originals in enumerate(found["joined"]):
            for side, original in originals:
                joined_of[pair[side], original].add((pair, number))
    linked = {pair: joined_by_link(pair, kind) for pair in links} if components else {}
    replaced = {pair: [set(read_container(f"{link_folder(pair)}/link-{kind}.bin")[1][name].tolist()) for name in ("replaced_first", "replaced_second")] for pair in links} if components else {}

    # Only sets of countries that some train runs through: all sets of 21 countries would be two million.
    through = {tuple(sorted({country for country, _ in members}, key=countries.index)) for members in components}
    wanted = {chosen for all_of_it in through for size in range(3, len(all_of_it) + 1) for chosen in itertools.combinations(all_of_it, size)}
    for size in range(3, len(countries) + 1):
        for chosen in sorted((one for one in wanted if len(one) == size), key=lambda one: [countries.index(country) for country in one]):
            wholes, closed, (same, counts) = [], set(), shared_stations(chosen)
            for index, members in enumerate(components):
                inside = {item for item in members if item[0] in chosen}
                if {country for country, _ in inside} != set(chosen):
                    continue
                trip_parent, stop_parent, stops_joined = {}, {}, set()
                for one, other, stops in edges_of[index]:
                    if one in inside and other in inside:
                        trip_parent[root(one, trip_parent)] = root(other, trip_parent)
                        for i, j in stops:
                            stop_parent[root((one, i), stop_parent)] = root((other, j), stop_parent)
                            stops_joined |= {(one, i), (other, j)}
                parts = collections.defaultdict(list)
                for item in sorted(inside):
                    parts[root(item, trip_parent)].append(item)
                for part in parts.values():
                    if {country for country, _ in part} != set(chosen):
                        continue                            # one train only with fewer countries: a smaller set has it
                    class_of = lambda key, stop: root((key, stop), stop_parent) if (key, stop) in stops_joined else None
                    waiting = sorted((trips[item] for item in part), key=lambda trip: (-len(trip.hops), countries.index(trip.country), trip.key))
                    results, trouble = [], []
                    while waiting:
                        whole = Whole(waiting.pop(0), class_of)
                        progress, refused = True, []
                        while progress and waiting:
                            progress, refused, known = False, [], set(whole.classes) - {None}
                            for trip in sorted(waiting, key=lambda trip: -sum(class_of(trip.key, stop) in known for stop in range(len(trip.stations)))):
                                why = add(whole, trip, class_of)
                                if why == "no common stop" and add_across(whole, trip, class_of, across):
                                    why = None
                                if why is None:
                                    waiting.remove(trip)
                                    progress = True
                                    break
                                refused.append((why, trip))
                        trouble += refused
                        results.append(whole)
                    # A version stays open if it has a ride that the whole trips do not have: one file may name another stop than the other (Lübeck:
                    # the bus station or the street beside it). A trip that is there twice does no harm, a lost stop does.
                    left, kept = [hops_of_whole(whole) for whole in results], []
                    versions = [(source, number) for source, number in set(part).union(*(joined_of[item] for item in part)) if isinstance(source, str) or set(source) < set(chosen)]
                    for source, number in sorted(versions, key=lambda version: (isinstance(version[0], str), -len(version[0]), version[0], version[1])):
                        if isinstance(source, str):
                            if any(source in pair and set(pair) <= set(chosen) and number in replaced[pair][pair.index(source)] for pair in links):
                                closed.add((source, number))        # a link has closed it already
                                continue
                            hops = [((source, hop[0]), (source, hop[1]), *hop[2:5]) for hop in trips[source, number].hops]
                        else:
                            hops = linked[source][number] if len(source) == 2 else hops_of_whole(files[source][kind][0][number][0])
                        gone = lost_ride(hops, left, same, counts)
                        if gone:
                            left.append(hops)
                            kept.append(f"{source if isinstance(source, str) else '+'.join(source)}: {gone}")
                        else:
                            closed.add((source, number))
                    wholes += [(whole, part) for whole in results]
                    stays[chosen] += [(kind, line) for line in kept]
                    reports[chosen].append((kind, [told(whole.pieces) for whole in results], [f"{why}: {told([(trip, hop) for hop in trip.hops])}" for why, trip in trouble],
                                            [told([(trips[item], hop) for hop in trips[item].hops]) for item in part]))
            wholes.sort(key=lambda entry: (entry[0].pieces[0][1][2], str(entry[1]), str(entry[0].classes)))
            files[chosen][kind] = (wholes, closed)
            for number, (_, part) in enumerate(wholes):
                for item in part:
                    joined_of[item].add((chosen, number))

for chosen, days in files.items():
    if not any(wholes for wholes, _ in days.values()):
        continue
    days = {kind: days.get(kind, ([], [])) for kind in KINDS}            # a train that does not run on a kind of day: a file without trips, as the packing wants all four
    folder = f"{output}/{'-'.join(chosen)}"
    os.makedirs(folder)
    used = {source for _, closed in days.values() for source, _ in closed}
    sources = [country for country in chosen if country in used] + sorted((source for source in used if not isinstance(source, str)), key=lambda source: (len(source), [countries.index(name) for name in source]))
    for kind, (wholes, closed) in days.items():
        rows, starts, mismatches = [], [], []
        for whole, _ in wholes:
            previous = None
            starts.append((chosen.index(whole.pieces[0][0].country), whole.pieces[0][1][0], whole.pieces[0][1][2], len(whole.pieces), max(owner.mode for owner, _ in whole.pieces)))
            for owner, hop in whole.pieces:
                country = chosen.index(owner.country)
                if previous and hop[0] is not None and previous[:2] != (country, hop[0]):
                    mismatches.append((len(rows), country, hop[0]))
                rows.append((country, hop[1], hop[3] - hop[2], hop[2] - previous[2] if previous else 0, hop[4], hop[5]))
                previous = (country, hop[1], hop[3])
        table, start_table, mismatch_table = (np.array(entries, dtype=np.int64).reshape(-1, width) for entries, width in ((rows, 6), (starts, 5), (mismatches, 3)))
        assert (table[:, 2:4] >= 0).all() and (table[:, 2:4] < 65535).all()
        closed = np.array(sorted((sources.index(source), number) for source, number in closed), dtype=np.int64).reshape(-1, 2)
        write_container(f"{folder}/group-{kind}.bin", "group", {
            "closed_source": closed[:, 0].astype("<u1"), "closed_trip": closed[:, 1].astype("<i4"),
            "trip_first_station": start_table[:, 1].astype("<i4"), "trip_first_country": start_table[:, 0].astype("<u1"), "trip_start_time": start_table[:, 2].astype("<i4"),
            "trip_hops": start_table[:, 3].astype("<u2"), "trip_mode": start_table[:, 4].astype("<u1"),
            "hop_arrival_station": table[:, 1].astype("<i4"), "hop_arrival_country": table[:, 0].astype("<u1"), "hop_ride": table[:, 2].astype("<u2"), "hop_dwell": table[:, 3].astype("<u2"),
            "hop_flags": table[:, 4].astype("<u1"), "hop_deutschlandticket": table[:, 5].astype("<u1"),
            "mismatch_hop": mismatch_table[:, 0].astype("<i4"), "mismatch_country": mismatch_table[:, 1].astype("<u1"), "mismatch_station": mismatch_table[:, 2].astype("<i4")},
            True, trip_count=len(wholes), hop_count=len(table))
    built_for = {}
    for country in chosen:
        with open(f"{built[country]}/stations.raw.bin", "rb") as handle:
            stations = hashlib.sha256(handle.read()).hexdigest()
        hashes = {kind: content_hash(f"{built[country]}/service-day-{kind}.bin") for kind in KINDS}
        built_for[country] = {"stations": stations, "days": {kind: f"data/service-day-{kind}.{value}.bin" for kind, value in hashes.items()} if country == "germany" else hashes}
    for source in sources:
        if not isinstance(source, str):
            path = f"{link_folder(source)}/link" if len(source) == 2 else f"{output}/{'-'.join(source)}/group"
            built_for["-".join(source)] = {"days": {kind: content_hash(f"{path}-{kind}.bin") for kind in KINDS}}
    with open(f"{folder}/group.json", "w") as handle:
        json.dump({"countries": list(chosen), "sources": [source if isinstance(source, str) else list(source) for source in sources], "built_for": built_for}, handle, indent=1)
    lines = [f"{', '.join(chosen)}: " + ", ".join(f"{kind} {len(wholes)} trips in place of {len(closed)}" for kind, (wholes, closed) in days.items())]
    for kind, results, trouble, originals in reports[chosen]:
        lines += [f"\n{kind}: " + " | ".join(results)] + [f"    NOT JOINED, {entry}" for entry in trouble] + [f"    {entry}" for entry in originals]
    lines += [f"\nStays open beside the whole trip, because this ride would be lost: {len(stays[chosen])}"] + [f"    {kind}, {line}" for kind, line in stays[chosen]]
    with open(f"{folder}/group-report.txt", "w", encoding="utf-8") as handle:
        handle.write("\n".join(lines) + "\n")
    print(lines[0], "| not joined:", sum(len(entry[2]) for entry in reports[chosen]), "| stay open:", len(stays[chosen]), flush=True)
