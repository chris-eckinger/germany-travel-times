# Reviewer's test, step 1: hops of the four kinds of day straight from the raw feed tables in data/work/feed.duckdb
# (stop_times, trips, active, stops). It does not read prep's service_day_hops table or any file prep built, except the
# station numbering (table stations), which is needed to talk about the same stations as the walking tables.
# Rules re-stated here from prep/README.md: station = parent station or the stop itself; hop = two consecutive stops;
# hops inside one station and hops arriving before they leave are dropped; a kind of day is its date plus, for routes with no
# trip on that date, the trips of the fill date.
# Writes OUT/hops-<kind>.i32: per hop 6 numbers (trip, departure station, arrival station, departure s, arrival s, flags),
# ordered by trip and stop sequence.
# Usage: python3 -I checks/review/export_hops.py data/work/feed.duckdb checks/build/review
import sys, duckdb, numpy
database, out = sys.argv[1], sys.argv[2]
DATES = {"weekday": ("20270113", "20261222"), "friday": ("20270115", "20261222"), "saturday": ("20261219", "20270116"), "sunday": ("20261220", "20270117")}
c = duckdb.connect(database, read_only=True)
c.execute("set memory_limit='5GB'; set threads=2")
c.execute(f"set temp_directory='{out}/tmp'")
for kind, (date, fill) in DATES.items():
    rows = c.execute("""
        with main_trips as (select t.trip_id, t.route_id from trips t join active a on a.service_id = t.service_id and a.date = ?),
        fill_trips as (select t.trip_id from trips t join active a on a.service_id = t.service_id and a.date = ?
                       where t.route_id not in (select route_id from main_trips) and t.trip_id not in (select trip_id from main_trips)),
        chosen as (select trip_id from main_trips union all select trip_id from fill_trips),
        numbered as (select trip_id, row_number() over (order by trip_id) - 1 as trip from chosen),
        stoplist as (select n.trip, s.stop_sequence, coalesce(nullif(p.parent_station, ''), p.stop_id) as station_id,
                            s.arrival_seconds, s.departure_seconds, s.can_board, s.can_alight
                     from stop_times s join numbered n using (trip_id) join stops p using (stop_id)),
        pairs as (select trip, stop_sequence, station_id as from_id, departure_seconds as leaves, can_board,
                         lead(station_id) over w as to_id, lead(arrival_seconds) over w as arrives, lead(can_alight) over w as can_alight
                  from stoplist window w as (partition by trip order by stop_sequence))
        select trip, a.station_index, b.station_index, leaves, arrives, can_board::int + 2 * can_alight::int
        from pairs join stations a on a.station_id = from_id join stations b on b.station_id = to_id
        where to_id is not null and from_id <> to_id and arrives >= leaves
        order by trip, stop_sequence""", [date, fill]).fetchnumpy()
    table = numpy.stack([numpy.asarray(column, dtype=numpy.int32) for column in rows.values()], axis=1)
    table.tofile(f"{out}/hops-{kind}.i32")
    print(kind, date, "+", fill, len(table), "hops,", int(table[:, 0].max()) + 1, "trips", flush=True)
