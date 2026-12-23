"""Joins trips that a feed cuts in two at a point where nobody gets on or off. Used by select_service_days.py, for every country.

Some feeds end a train at the border point and start it again there as another trip (RS4 Strasbourg - Offenburg at "Kehl(Gr)", U28 at "Schöna(Gr)").
As nobody may get off or on there, a passenger could not cross. Two trips of one kind of day are one vehicle when
  - the first ends at a station where nobody may get off, the second starts at the same station where nobody may get on,
  - the second leaves 0 to LONGEST_STOP seconds after the first arrives, and no other trip fits better,
  - both have the same line name, up to its first space ("EC 62" goes on as "EC EC"), and the same kind of vehicle,
  - the second does not turn back: it calls at no station of the first again.

join(connection) needs stop_times, stop_station and service_day_trips; it creates joined_trips(kind, trip_id, into_trip_id, later): the visits of
trip_id follow those of into_trip_id, with `later` added to their stop_sequence.
"""
import collections

LONGEST_STOP, LATER = 15 * 60, 100000


def join(connection):
    rows = connection.execute("""
        WITH ends AS (SELECT trip_id, min(stop_sequence) AS first, max(stop_sequence) AS last FROM stop_times JOIN (SELECT DISTINCT trip_id FROM service_day_trips) USING(trip_id) GROUP BY trip_id),
        closed AS (SELECT DISTINCT trip_id FROM ends JOIN stop_times st USING(trip_id)
                   WHERE (st.stop_sequence = ends.last AND NOT st.can_alight) OR (st.stop_sequence = ends.first AND NOT st.can_board))
        SELECT d.kind, trip_id, coalesce(r.route_short_name, ''), d.route_type, ss.station_id, st.arrival_seconds, st.departure_seconds, st.can_board, st.can_alight
        FROM closed JOIN service_day_trips d USING(trip_id) JOIN trips t USING(trip_id) JOIN routes r USING(route_id) JOIN stop_times st USING(trip_id) JOIN stop_station ss USING(stop_id)
        ORDER BY d.kind, trip_id, st.stop_sequence""").fetchall()
    visits = collections.defaultdict(list)
    for kind, trip, line, route_type, *visit in rows:
        visits[kind, trip, line, route_type].append(visit)
    starts = collections.defaultdict(list)
    for key, stops in visits.items():
        if len(stops) > 1 and not stops[0][3]:
            starts[key[0], key[2].split(" ")[0], key[3], stops[0][0]].append((stops[0][2], key))
    fitting = []
    for key, stops in visits.items():
        if len(stops) > 1 and not stops[-1][4]:
            own = {stop[0] for stop in stops[:-1]}
            fitting += [(leaves - stops[-1][1], key, other) for leaves, other in starts[key[0], key[2].split(" ")[0], key[3], stops[-1][0]]
                        if other != key and 0 <= leaves - stops[-1][1] <= LONGEST_STOP and not own & {stop[0] for stop in visits[other][1:]}]
    follows, taken = {}, set()
    for _, first, second in sorted(fitting):
        if first not in follows and second not in taken:
            follows[first] = second
            taken.add(second)
    joined, told = [], collections.Counter()
    for first in follows:
        if first in taken:
            continue                                                    # not the beginning of its chain
        second, later = follows[first], LATER
        while second:
            joined.append((second[0], second[1], first[1], later))
            told[second[0], second[2], visits[second][0][0]] += 1
            second, later = follows.get(second), later + LATER
    connection.execute("CREATE OR REPLACE TABLE joined_trips (kind VARCHAR, trip_id VARCHAR, into_trip_id VARCHAR, later INTEGER)")
    if joined:
        connection.execute("INSERT INTO joined_trips SELECT unnest(?), unnest(?), unnest(?), unnest(?)", [list(column) for column in zip(*joined)])
    names = dict(connection.execute("SELECT stop_id, stop_name FROM stops WHERE stop_id IN (SELECT unnest(?::VARCHAR[]))", [list({key[2] for key in told})]).fetchall())
    for (kind, line, station), count in sorted(told.items()):
        print(f"cut trips joined, {kind}: {count} of line {line} at {names[station]}")
    print(f"cut trips joined: {len(joined)}")
