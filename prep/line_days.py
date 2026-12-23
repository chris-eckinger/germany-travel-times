"""Single lines that take trips of another date, because a place has no way out on ours. Used by every program that chooses the trips of a day.

"line_days" of a country, {"weekday": {"<route_id>": <what>}}, with <what> one of
  "20270112"                                     a date
  {"date": "20270112", "stops": ["<stop_id>"]}   a date and the stops of the place that is cut off
  a list of these, one after the other
(checks/other_days.py finds and writes them.) What is done with a date:
  1. The line has no trip on our day: it takes all trips of the date.
  2. It has trips: they stay, and only those trips of the date are added that call at the place (without "stops": at a station without any trip on our day).
     An added trip that is the same tour as one of our day (the same times at all stations both call at, two or more) and calls at all its stations
     replaces it, so that nothing runs twice. If the trip of our day has a further station, both stay: that station would lose service.
  3. No station that has a trip on our day may be without one afterwards: checked at the end, and the build stops.
Compared are only trips of the same route_id. Some files give one line several of them, one per variant or day: twins() names the added trips that seem
to be the tour of another route_id. Nothing is changed for them; read the warning and decide by hand.
"""


def entries(what):
    """[(date, stops or None)] of one line."""
    return [(one, None) if isinstance(one, str) else (one["date"], set(one["stops"])) for one in (what if isinstance(what, list) else [what])]


def dates(line_days):
    return {date for lines in line_days.values() for what in lines.values() for date, _ in entries(what)}


def calls_of(rows):
    """{trip: {station: times}} from (trip, station, arrival, departure)."""
    trips = {}
    for trip, station, arrival, departure in rows:
        trips.setdefault(trip, {}).setdefault(station, set()).add((arrival, departure))
    return trips


def same_tour(one, other):
    shared = one.keys() & other.keys()
    # first and last stations often differ in one of the two times only
    agree = lambda a, b: a == b or len(a) == len(b) == 1 and any(x == y for x, y in zip(*a, *b))
    return len(shared) >= 2 and all(agree(one[station], other[station]) for station in shared)


def choose(line, what, own, on_date, elsewhere):
    """The trips of one line. own: {trip: {station: times}} on our day; on_date(date): the same for another date; elsewhere: {station: number of trips of all
    other lines on our day}; stops in <what> are stations here. Returns the ids to take away, those to add, and a sentence about it."""
    now, said = dict(own), []
    for date, place in entries(what):
        there = on_date(date)
        assert there, f"line_days: line {line} has no trip on {date}"
        if not now:
            now = dict(there)
            said.append(f"all {len(there)} trips of {date}, as it has none on our day")
            continue
        served = lambda station: elsewhere.get(station, 0) + sum(station in stations for stations in now.values())
        place = place or {station for stations in there.values() for station in stations if not served(station)}
        assert place, f"line_days: line {line} runs on our day and serves no further station on {date}; name the stops of the place"
        wanted = {trip: stations for trip, stations in there.items() if stations.keys() & place and trip not in now}
        assert wanted or any(stations.keys() & place for stations in now.values()), f"line_days: line {line} has no trip on {date} that calls at the place"
        doubles = {old: [new for new, stations in wanted.items() if same_tour(now[old], stations)] for old in now}
        now.update(wanted)
        gone = kept = 0
        for old, new in doubles.items():
            if not new:
                continue
            if any(now[old].keys() <= wanted[one].keys() for one in new):
                del now[old]
                gone += 1
            else:
                kept += 1
        said.append(f"{len(wanted)} trips of {date} added to the {len(own)} of our day, {gone} of which they replace" + (f"; {kept} stay beside their double, as they have further stations" if kept else ""))
    lost = {station for stations in own.values() for station in stations} - {station for stations in now.values() for station in stations} - {station for station, trips in elsewhere.items() if trips}
    assert not lost, f"line_days: by moving line {line} these stations lose their only service: {sorted(lost)[:10]}"
    return own.keys() - now.keys(), now.keys() - own.keys(), "; ".join(said)


def twins(line, added, others, name=str):
    """Warnings, one per pair: an added trip that is the same tour as a trip of another route_id on our day, with three stations or more in common.
    added and others: {trip: {station: times}}; others without those that run on the added date too, because then both are real."""
    return [f"  WARNING, perhaps twice: line {line}, trip {new}, and {name(old)}, trip {old}: the same times at {len(stations.keys() & theirs.keys())} stations; "
            + ("the added trip calls at all stations of the other" if theirs.keys() <= stations.keys() else f"the other has {len(theirs.keys() - stations.keys())} further ones")
            for new, stations in sorted(added.items()) for old, theirs in sorted(others.items()) if len(stations.keys() & theirs.keys()) >= 3 and same_tour(stations, theirs)]
