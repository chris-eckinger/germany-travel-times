"""Lines that run many times in one direction and never back (from genetics: "strand bias").

An observation that shows up in one reading direction only is usually an artefact there. A bus line that runs
one way all day is usually half a line: the way back is missing in the data, has other days, or another name.

    python3 one_way.py <database written by prep's import> [weekday|friday|saturday|sunday]

First list: both directions are in the source, but one of them has no trip at all on the chosen day.
Second list: one direction only, and no other line joins the two ends the other way either.
"""
import sys
import duckdb

db = duckdb.connect(sys.argv[1], read_only=True)
kind = sys.argv[2] if len(sys.argv) > 2 else "weekday"
db.execute("set memory_limit='5GB'")
LEAST = 5      # trips a day in the direction that is there
KM = 3         # lines shorter than this between their ends are left out

db.execute(f"""
create temp table trip as
with ends as (
  select trip_id, arg_min(stop_id, stop_sequence) a, arg_max(stop_id, stop_sequence) b
  from stop_times group by 1)
select e.trip_id, t.route_id, r.route_short_name line, g.agency_name agency, r.route_type,
       s.stop_name a_name, u.stop_name b_name, s.stop_lat::double a_lat, s.stop_lon::double a_lon, u.stop_lat::double b_lat, u.stop_lon::double b_lon,
       (b_lat - a_lat) * 111.2 dy, (b_lon - a_lon) * 111.3 * cos(radians(a_lat)) dx, d.trip_id is not null runs
from ends e join trips t using (trip_id) join routes r using (route_id) join agency g using (agency_id)
join stops s on s.stop_id = e.a join stops u on u.stop_id = e.b
left join (select distinct trip_id from service_day_trips where kind = '{kind}') d on d.trip_id = e.trip_id""")
# direction: the side of the line's longest trip
db.execute("""
create temp table way as
with longest as (select agency, line, route_id, arg_max(dx, abs(dx) + abs(dy)) mx, arg_max(dy, abs(dx) + abs(dy)) my from trip group by all)
select trip.*, case when dx * mx + dy * my > 0 then 1 when dx * mx + dy * my < 0 then -1 else 0 end side, sqrt(mx * mx + my * my) km
from trip join longest using (agency, line, route_id)""")
rows = db.execute(f"""
select agency, line, route_id, route_type, any_value(km) km,
       count(*) filter (side = 1 and runs) there, count(*) filter (side = -1 and runs) back,
       count(*) filter (side = 1) there_all, count(*) filter (side = -1) back_all
from way group by all having km > {KM} and there + back >= {LEAST}""").fetchall()
one = sorted((r for r in rows if min(r[5], r[6]) == 0), key=lambda r: -max(r[5], r[6]))
print(f"{len(rows)} lines with {LEAST} or more trips on this {kind}, {len(one)} of them run one way only")

db.execute(f"""create temp table call as
select trip_id, departure_station_id station, stop_sequence n from service_day_hops where kind = '{kind}'
union all select trip_id, arrival_station_id, stop_sequence + 1 from service_day_hops where kind = '{kind}'""")


def around(lat, lon):
    return [r[0] for r in db.execute("select stop_id from stops where abs(stop_lat::double - ?) < 0.009 and abs(stop_lon::double - ?) < 0.014", [lat, lon]).fetchall()]


first, second, rings = [], [], 0
for agency, line, route, mode, km, there, back, there_all, back_all in one:
    side = 1 if there else -1
    end = db.execute("""select a_name, b_name, a_lat, a_lon, b_lat, b_lon from way where agency = ? and line = ? and route_id = ? and side = ? and runs
                        group by all order by count(*) desc, a_name limit 1""", [agency, line, route, side]).fetchone()
    if abs(end[4] - end[2]) < 0.009 and abs(end[5] - end[3]) < 0.014:
        rings += 1      # round trips: the way back is part of the trip
        continue
    other = db.execute("""select count(distinct u.trip_id) from call u join call v on u.trip_id = v.trip_id and u.n < v.n
                          where list_contains(?::varchar[], u.station) and list_contains(?::varchar[], v.station)""",
                       [around(end[4], end[5]), around(end[2], end[3])]).fetchone()[0]
    text = f"{max(there, back):4} trips  {agency[:34]:34} {line:8} {end[0]} -> {end[1]}, {km:.0f} km; trips of any line the other way: {other}"
    in_source = back_all if there else there_all
    if in_source >= LEAST:
        first.append(f"{text}; in the source, on other days: {in_source}")
    elif other == 0:
        second.append(text)
print(f"round trips left out: {rings}")
print(f"\nThe other direction is in the source but does not run this {kind}: {len(first)}", *first, sep="\n")
print(f"\nOne direction only, and nothing else goes back: {len(second)}", *second, sep="\n")
