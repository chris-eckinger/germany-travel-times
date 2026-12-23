"""The D-Ticket with any public transport abroad: puts the marking into a finished site.

Usage: python3 prep/ticket_abroad.py <site folder> <country-data folder>        (needs numpy and shapely)

A section (from one stop to the next) counts for "D-Ticket only" when
  1. it counted before (inside Germany nothing changes), or
  2. both stops lie outside Germany, whatever the vehicle, or
  3. it crosses Germany's border on a vehicle that is not a long-distance train or coach. Ferries count.
A trip that counts, then does not, then counts again (an ICE Amsterdam - Cologne - Basel) must not carry anyone through: what follows the
first gap becomes a trip of its own at the end of its file, a copy that starts there, and the original keeps only the first stretch for the
ticket. For "All connections" the copy changes nothing: the same vehicle runs in the original.

The site folder is changed in place: service days, links, groups and additional sets get new files and names, countries.json and manifest.json name them, the
further walks of tiles abroad (ticket-coarse, ticket-fine) go, as every stop abroad is served now, and countries.json says "ticket_abroad": "all".
Run it before the files of the regions and of the map are made. The four kinds of day are done side by side (DAYS_AT_ONCE=1 to 4). The kind of vehicle comes from trip-facts-<kind>.tsv.gz and link-relations-<kind>.json
in <country-data folder>, which must be the one the site was packaged from: the numbers of trips are compared.
Writes <site folder>/../ticket-copies.json: for every file the sections that were copied, for moving marks made before (prototype/always-on/carry_marks.py).
"""
import gzip, hashlib, json, multiprocessing, os, sys

import numpy as np
import shapely, shapely.geometry

from container import content_hash, read_container, write_container
from country_ticket import is_long_distance

KINDS = ["weekday", "friday", "saturday", "sunday"]
NEAR_GERMANY = 0.003                    # degrees, about 300 m: piers and stops on the border beyond the land outline
COACHES = ("flixbus", "blablacar", "eurolines", "regiojet", "flibco", "sindbad", "ecolines", "lux express")
LONG_DISTANCE_TYPES = {"101", "102", "103", "105", "200", "201", "202"}          # extended kinds of route: long-distance and night trains, coaches


def is_long(line, operator, route_type, detailed_type):
    if route_type == 4:
        return False
    name = operator.lower()
    return (is_long_distance({"line": line, "operator": operator, "route_type": route_type}) or name.startswith(COACHES + ("snälltåget", "eurostar", "european sleeper"))
            or detailed_type in LONG_DISTANCE_TYPES)


def pieces_of(folder, country):
    """The polygons of the country's land; none without a file."""
    for name in ("land.geojson.gz", "land.geojson", "built/land.geojson"):
        path = f"{folder}/{country}/{name}"
        if os.path.exists(path):
            content = json.load((gzip.open if path.endswith("gz") else open)(path, "rt"))
            shapes = [feature["geometry"] for feature in content["features"]] if content["type"] == "FeatureCollection" else [content.get("geometry", content)]
            return shapely.get_parts(np.array([shapely.geometry.shape(shape) for shape in shapes], dtype=object))
    return np.zeros(0, object)


def lies_in(pieces, longitude, latitude):
    """Whether each point lies in one of the polygons."""
    result = np.zeros(len(longitude), bool)
    west, south, east, north = shapely.bounds(pieces).T if len(pieces) else np.zeros((4, 0))
    for at in range(len(pieces)):
        here = np.flatnonzero((longitude >= west[at]) & (longitude <= east[at]) & (latitude >= south[at]) & (latitude <= north[at]))
        if len(here):
            shapely.prepare(pieces[at])
            result[here] |= shapely.contains_xy(pieces[at], longitude[here], latitude[here])
    return result


class Day:
    """One file of trips: a country's service day, a link or a group."""

    def __init__(self, path, in_germany_of):
        self.path, (self.header, self.streams) = path, read_container(path)
        s = self.streams
        self.hop_counts = s["trip_hops"].astype(np.int64)
        self.first_hops = np.r_[0, np.cumsum(self.hop_counts)].astype(np.int64)
        self.trip_of_hop = np.repeat(np.arange(len(self.hop_counts)), self.hop_counts)
        arrival, country = s["hop_arrival_station"].astype(np.int64), s.get("hop_arrival_country")
        some = self.hop_counts > 0
        self.departure, self.departure_country = np.empty(len(arrival), np.int64), None
        self.departure[1:] = arrival[:-1]
        self.departure[self.first_hops[:-1][some]] = s["trip_first_station"][some]
        self.departure[s["mismatch_hop"]] = s["mismatch_station"]
        if country is not None:
            self.departure_country = np.empty(len(arrival), np.int64)
            self.departure_country[1:] = country[:-1]
            self.departure_country[self.first_hops[:-1][some]] = s["trip_first_country"][some]
            self.departure_country[s["mismatch_hop"]] = s["mismatch_country"]
        self.old = (s["hop_deutschlandticket"] if "hop_deutschlandticket" in s else s["trip_deutschlandticket"][self.trip_of_hop]) > 0
        starts, ends = in_germany_of(self.departure, self.departure_country), in_germany_of(arrival, country)
        self.abroad, self.crossing, self.inside = ~starts & ~ends, starts != ends, starts & ends

    def crossing_trips(self):
        return np.unique(self.trip_of_hop[self.crossing])

    def mark(self, local_trips):
        """local_trips: the trips across the border that are neither long-distance trains nor coaches. Returns the numbers of the copied trips' originals."""
        local = np.zeros(len(self.hop_counts), bool)
        local[local_trips] = True
        counts = self.old | self.abroad | (self.crossing & local[self.trip_of_hop])
        # Stretches that count: where one begins, and those that are not the first of their trip.
        begins = counts & np.r_[True, ~counts[:-1] | (self.trip_of_hop[1:] != self.trip_of_hop[:-1])]
        stretch = np.cumsum(begins) - 1
        first_of_stretch = np.flatnonzero(begins)
        trip_of_stretch = self.trip_of_hop[first_of_stretch]
        later = np.r_[False, trip_of_stretch[1:] == trip_of_stretch[:-1]] if len(trip_of_stretch) else np.zeros(0, bool)
        in_later = counts & later[np.maximum(stretch, 0)] if len(later) else np.zeros(len(counts), bool)
        copied = np.flatnonzero(in_later)
        self.tails = trip_of_stretch[later]
        self.copied, self.before = copied, len(counts)
        s, count, trips = dict(self.streams), len(counts), len(self.hop_counts)
        keeps = counts & ~in_later
        starts_here = first_of_stretch[later]
        time = self.start_times()
        add = {"trip_first_station": self.departure[starts_here], "trip_start_time": time[starts_here], "trip_hops": np.bincount(stretch[copied], minlength=len(later))[later],
               "hop_arrival_station": s["hop_arrival_station"][copied], "hop_ride": s["hop_ride"][copied], "hop_flags": s["hop_flags"][copied]}
        dwell = s["hop_dwell"][copied].copy()
        dwell[begins[copied]] = 0
        add["hop_dwell"] = dwell
        for name in ("trip_mode", "trip_deutschlandticket"):
            if name in s:
                add[name] = s[name][self.tails]
        if self.departure_country is not None:
            add["trip_first_country"], add["hop_arrival_country"] = self.departure_country[starts_here], s["hop_arrival_country"][copied]
        for name, values in add.items():
            s[name] = np.r_[s[name], values.astype(s[name].dtype)]
        for name, others in (("mismatch_hop", ("mismatch_station", "mismatch_country")), ("long_ride_hop", ("long_ride_seconds",)), ("long_dwell_hop", ("long_dwell_seconds",))):
            if name not in s or not len(s[name]):
                continue
            at = np.searchsorted(copied, s[name])
            kept = (at < len(copied)) & (copied[np.minimum(at, len(copied) - 1)] == s[name]) if len(copied) else np.zeros(len(s[name]), bool)
            if name != "long_ride_hop":                      # the first section of a copy has neither a stay before it nor another stop
                kept &= ~begins[s[name]]
            for other in others:
                if other in s:
                    s[other] = np.r_[s[other], s[other][kept]]
            s[name] = np.r_[s[name], (count + at[kept]).astype(s[name].dtype)]
        s["hop_deutschlandticket"] = np.r_[keeps, np.ones(len(copied), bool)].astype("<u1")
        if "uncovered_first_trip" in s:                      # the first country's own file says it now
            s["uncovered_first_trip"], s["uncovered_first_hop"] = s["uncovered_first_trip"][:0], s["uncovered_first_hop"][:0]
        self.new, self.counts, self.trips = s, counts, trips
        return self.tails

    def start_times(self):
        s, ride, dwell = self.streams, self.streams["hop_ride"].astype(np.int64), self.streams["hop_dwell"].astype(np.int64)
        ride, dwell = ride.copy(), dwell.copy()
        for name, values, into in (("long_ride_hop", "long_ride_seconds", ride), ("long_dwell_hop", "long_dwell_seconds", dwell)):
            if name in s:
                into[s[name]] = s[values]
        first = self.first_hops[:-1][self.hop_counts > 0]
        dwell[first] = 0
        passed = np.r_[0, np.cumsum(ride + dwell)]
        begin = np.empty(len(ride), np.int64)
        begin[:] = np.repeat(s["trip_start_time"].astype(np.int64) - passed[self.first_hops[:-1]], self.hop_counts)
        return begin + passed[:-1] + dwell

    def close(self, names, numbers):
        """Further trips that are replaced. names: the stream, or (stream of the source, source, stream of the numbers)."""
        if isinstance(names, str):
            self.new[names] = np.sort(np.r_[self.new[names], numbers]).astype("<i4")
            return
        source_name, source, trip_name = names
        sources, trips = np.r_[self.new[source_name], np.full(len(numbers), source)], np.r_[self.new[trip_name], numbers]
        order = np.lexsort((trips, sources))
        self.new[source_name], self.new[trip_name] = sources[order].astype("<u1"), trips[order].astype("<i4")

    def tails_of(self, replaced):
        """The new numbers of the copies whose originals are among these trips."""
        return self.trips + np.flatnonzero(np.isin(self.tails, replaced))

    def write(self):
        h, folder, name = self.header, os.path.dirname(self.path), os.path.basename(self.path).split(".")
        size = write_container(self.path + ".new", h["content"], self.new, h["compression"] == 1, h["service_date"], h["fill_date"], h["train_date"], h["station_count"],
                               len(self.new["trip_hops"]), len(self.new["hop_ride"]))
        name[1] = content_hash(self.path + ".new")
        os.replace(self.path + ".new", f"{folder}/{'.'.join(name)}")
        if os.path.basename(self.path) != ".".join(name):
            os.remove(self.path)
        return ".".join(name), size


def facts_of(folder, country, kind, trip_count, wanted):
    found, number = {}, -1
    wanted = set(wanted)
    with gzip.open(f"{folder}/{country}/built/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as lines:
        next(lines)
        for number, text in enumerate(lines):
            if number in wanted:
                _, line, _, operator, route_type, detailed = text.rstrip("\n").split("\t")
                found[number] = is_long(line, operator, int(route_type), detailed)
    if number + 1 != trip_count:
        sys.exit(f"{country}, {kind}: the site has {trip_count} trips, trip-facts {number + 1}. Not the same data")
    return found


def run_day(kind):
    return work(kind)


def main(site, folder):
    index, manifest = json.load(open(f"{site}/countries.json")), json.load(open(f"{site}/manifest.json"))
    if index.get("ticket_abroad"):
        sys.exit("This site has the marking already")
    if os.path.exists(f"{site}/regions.json"):
        sys.exit("This site has the files of the regions already: they would no longer fit")
    germany, inside = pieces_of(folder, "germany"), {}
    west, south, east, north = shapely.total_bounds(germany)
    for country in ["germany", *index["countries"]]:
        described = manifest["stations"]["file"] if country == "germany" else index["countries"][country]["stations"]["file"]
        streams = read_container(f"{site}/{described['file']}")[1]
        latitude, longitude = streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7
        near = np.flatnonzero((latitude > south - .1) & (latitude < north + .1) & (longitude > west - .1) & (longitude < east + .1))
        inside[country] = np.zeros(len(latitude), bool)
        inside[country][near] = lies_in(germany, longitude[near], latitude[near])
        if country == "germany":
            doubtful = near[~inside[country][near]]
            points = shapely.points(longitude[doubtful], latitude[doubtful])
            doubtful = doubtful[np.isin(np.arange(len(points)), shapely.STRtree(points).query(germany, predicate="dwithin", distance=NEAR_GERMANY)[1])]
            for other in index["countries"]:
                if len(doubtful):
                    doubtful = doubtful[~lies_in(pieces_of(folder, other), longitude[doubtful], latitude[doubtful])]
            inside[country][doubtful] = True

    def in_link(first, second):
        def answer(codes, _):
            result = np.zeros(len(codes), bool)
            own = codes >= 0
            result[own], result[~own] = inside[first][codes[own]], inside[second][-codes[~own] - 1]
            return result
        return answer

    def in_group(countries):
        def answer(numbers, of):
            result = np.zeros(len(numbers), bool)
            for position, country in enumerate(countries):
                mine = of == position
                result[mine] = inside[country][numbers[mine]]
            return result
        return answer

    def one_day(kind):
        copies, renamed, said = {}, {}, []
        days, long_of = {}, {}                                              # name -> Day; (country, trip) -> whether it is long-distance
        where = {"germany": manifest["days"][kind], **{country: about["days"][kind] for country, about in index["countries"].items()}}
        for country, described in where.items():
            days[country] = Day(f"{site}/{described['file']['file']}", lambda numbers, _, country=country: inside[country][numbers])
        origins, links = {}, {}
        for link in index["links"]:
            first, second = link["countries"]
            path = f"{folder}/{second}/link-{first}"
            relations = json.load(open(f"{path}/link-relations-{kind}.json"))["joined"]
            name = f"{first}-{second}"
            days[name] = Day(f"{site}/{link['days'][kind]['file']}", in_link(first, second))
            if len(relations) != len(days[name].hop_counts):
                sys.exit(f"{name}, {kind}: {len(days[name].hop_counts)} trips in the site, {len(relations)} in link-relations. Not the same data")
            links[name] = link
            origins[name] = {int(trip): [((first, second)[side], number) for side, number in relations[trip]] for trip in days[name].crossing_trips()}
        for country in where:
            wanted = set(days[country].crossing_trips().tolist()) | {number for of in origins.values() for trips in of.values() for owner, number in trips if owner == country}
            for number, is_far in facts_of(folder, country, kind, len(days[country].hop_counts), wanted).items():
                long_of[country, number] = is_far
        # A trip that counts on a section inside Germany is of a kind the ticket covers, whatever its train is called abroad.
        def counts_there(name, trip):
            day = days[name]
            return (day.old & day.inside)[day.first_hops[trip]:day.first_hops[trip + 1]].any()

        local = {country: [trip for trip in days[country].crossing_trips().tolist() if not long_of[country, trip] or counts_there(country, trip)] for country in where}
        for name, trips in origins.items():
            local[name] = [trip for trip, of in trips.items() if not any(long_of[one] for one in of) or counts_there(name, trip)]
        for group in index["groups"]:
            name = "group " + "-".join(group["countries"])
            days[name] = day = Day(f"{site}/{group['days'][kind]['file']}", in_group(group["countries"]))
            local[name] = [trip for trip in day.crossing_trips().tolist() if counts_there(name, trip)]          # which vehicles a whole trip of a group is made of is not written down
            said.append(f"  {kind}, {name}: {len(day.crossing_trips())} trips across Germany's border, {len(local[name])} of them count there")
        for name, day in days.items():
            day.mark(np.array(local[name], dtype=np.int64))
        for name, link in links.items():
            for stream, country in zip(("replaced_first", "replaced_second"), link["countries"]):
                days[name].close(stream, days[country].tails_of(days[name].streams[stream]))
        for group in index["groups"]:
            day = days["group " + "-".join(group["countries"])]
            for position, source in enumerate(group["sources"]):
                other = days[source if isinstance(source, str) else "-".join(source) if len(source) == 2 else "group " + "-".join(source)]
                day.close(("closed_source", position, "closed_trip"), other.tails_of(day.streams["closed_trip"][day.streams["closed_source"] == position]))
        for name, day in days.items():
            old_name = os.path.basename(day.path)
            new_name, size = day.write()
            renamed[old_name] = (new_name, size, len(day.new["trip_hops"]), len(day.new["hop_ride"]))
            copies[name] = {"sections": day.before, "copied": day.copied.tolist()}
            said.append(f"{kind}, {name}: {int(day.old.sum()):,} of {len(day.old):,} sections counted, now {int(day.counts.sum()):,}; across the border {int((day.crossing & day.old).sum()):,} of "
                  f"{int(day.crossing.sum()):,}, now {int((day.crossing & day.counts).sum()):,}; {len(day.tails)} copies with {len(day.copied):,} sections")
            assert not (day.old & ~day.counts).any() and not (day.inside & day.counts & ~day.old).any()
        for one in index.get("sets", []):                                    # lies wholly abroad (asserted below): everything in it counts
            day = Day(f"{site}/{one['days'][kind]['file']['file']}", lambda numbers, _: np.zeros(len(numbers), bool))
            day.mark(np.zeros(0, np.int64))
            new_name, size = day.write()
            renamed[os.path.basename(day.path)] = (new_name, size, len(day.new["trip_hops"]), len(day.new["hop_ride"]))
            said.append(f"{kind}, additional set {one['key']}: {int(day.old.sum()):,} of {len(day.old):,} sections counted, now {int(day.counts.sum()):,}")
        return copies, renamed, said

    for one in index.get("sets", []):
        streams = read_container(f"{site}/{one['stations']['file']['file'] if isinstance(one['stations']['file'], dict) else one['stations']['file']}")[1]
        assert not lies_in(germany, streams["longitude_e7"] / 1e7, streams["latitude_e7"] / 1e7).any(), f"{one['key']} has stops in Germany"
    global work                                              # the four kinds of day side by side; a started process has the function by its name only
    work = one_day
    with multiprocessing.get_context("fork").Pool(int(os.environ.get("DAYS_AT_ONCE", 4))) as pool:
        results = pool.map(run_day, KINDS, chunksize=1)
    copies, renamed = {kind: result[0] for kind, result in zip(KINDS, results)}, {name: value for result in results for name, value in result[1].items()}
    print("\n".join(line for result in results for line in result[2]))

    def rename(value):
        """Puts the new names in, with sizes and counts beside them."""
        if isinstance(value, dict):
            base = os.path.basename(value["file"]) if isinstance(value.get("file"), str) else None
            inner = value.get("file") if isinstance(value.get("file"), dict) else None
            if base in renamed:
                value["file"] = value["file"].replace(base, renamed[base][0])
                value["bytes"] = renamed[base][1]
                if "trips" in value:
                    value["trips"] = renamed[base][2]
            elif inner and os.path.basename(inner["file"]) in renamed and "hops" in value:
                value["trips"], value["hops"] = renamed[os.path.basename(inner["file"])][2:]
            for key, one in value.items():
                value[key] = rename(one)
            return value
        if isinstance(value, list):
            return [rename(one) for one in value]
        base = os.path.basename(value) if isinstance(value, str) else None
        return value.replace(base, renamed[base][0]) if base in renamed else value

    gone = []
    for link in index["links"]:
        ticket = link.pop("ticket", None)
        if ticket:
            gone += [one["file"] for one in ticket.values()]
    manifest_days = manifest["days"]
    rename(index), rename(manifest_days)
    for part in [*index["countries"].values(), *index["links"], *index["groups"], *index.get("sets", [])]:              # results kept in a browser belong to a version
        part["version"] = hashlib.sha256((part["version"] + json.dumps(part["days"], sort_keys=True)).encode()).hexdigest()[:8]
    index["ticket_abroad"] = "all"
    for name in set(gone):
        os.remove(f"{site}/{name}")
    for name, content in (("countries.json", index), ("manifest.json", manifest)):
        was = open(f"{site}/{name}").read()
        text = json.dumps(content, ensure_ascii=False, **({"indent": len(was.split("\n")[1]) - len(was.split("\n")[1].lstrip())} if "\n" in was.strip() else {"separators": (",", ":")}))
        os.remove(f"{site}/{name}")                              # not written into: the folder may share its files with another one
        open(f"{site}/{name}", "w").write(text + ("\n" if was.endswith("\n") else ""))
    json.dump(copies, open(os.path.join(os.path.dirname(os.path.abspath(site)), "ticket-copies.json"), "w"), separators=(",", ":"))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1].rstrip("/"), sys.argv[2].rstrip("/"))
