"""Puts the trips of "line_days" (line_days.py) into a country's finished files, where a full build would give every trip another number.

  python3 -I prep/add_line_days.py <country> <built folder> <database> <output folder>

<database> is a copy of the country's feed.duckdb, with its table "stations", after select_service_days.py ... line_days=<country>. Of the lines named
under "line_days" the trips new there are added behind the last trip; a trip that is replaced gives its number to the new one. No other trip and no
station gets another number, so links need only the new hashes in built-for.json. A station without any trip before stops the script (it needs walks).
Not done here: the check-in of ships (ship_check_in.py) and the country's repairs; a line with a rule there stops the script or has to be looked at.
With raw files or hops wanted, run prep/unpack_built.py on the output.
"""
import gzip
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import duckdb
import numpy as np

from change_scheme import mode_sql
from container import read_container, write_container

KINDS = ["weekday", "friday", "saturday", "sunday"]
country, built, database, output = sys.argv[1:5]
assert os.path.realpath(built) != os.path.realpath(output), "the output needs a folder of its own"
settings = json.load(open("countries.json", encoding="utf-8"))["neighbours"][country]
assert settings["ticket_rule"] == "nowhere", "the Deutschlandticket is not worked out here"
check_in = f"{built}/ship-check-in.json"
ships = {rule["operator"] for rule in json.load(open(check_in, encoding="utf-8"))["rules"]} if os.path.exists(check_in) else set()
connection = duckdb.connect(database, read_only=True)
header, stations = read_container(f"{built}/stations.bin")
rows = connection.execute("SELECT station_id, latitude, longitude FROM stations ORDER BY station_index").fetchall()
place = np.array([row[1:] for row in rows])
assert len(rows) == header["station_count"] and np.abs(place * 1e7 - np.c_[stations["latitude_e7"], stations["longitude_e7"]]).max() < 2, "the stations of the database are others"
number = {row[0]: index for index, row in enumerate(rows)}
served = stations["served_days"].copy()

os.makedirs(output, exist_ok=True)
for name in os.listdir(built):
    if not name.endswith(".raw.bin") and not name.startswith(("hops-", "trip-ids-")):
        shutil.copyfile(f"{built}/{name}", f"{output}/{name}")
for kind, lines in settings["line_days"].items():
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        facts = handle.read().rstrip("\n").split("\n")
    here = {row.split("\t")[0]: index for index, row in enumerate(facts[1:])}
    day_header, day = read_container(f"{built}/service-day-{kind}.bin")
    assert len(here) == len(facts) - 1 == day_header["trip_count"]
    hops_of = day["trip_hops"].astype(np.int64)
    starts = np.r_[0, np.cumsum(hops_of)]
    assert str(day_header["service_date"]) == str(connection.execute("SELECT service_date FROM service_day_choice WHERE kind = ?", [kind]).fetchone()[0])
    original = "r.route_type_original" if "route_type_original" in {row[0] for row in connection.execute("DESCRIBE routes").fetchall()} else "r.route_type"
    new, last = {}, day_header["trip_count"]                # position -> the trip's streams and facts
    for route in sorted(lines):
        wanted = connection.execute(f"""SELECT n.trip_id, coalesce(r.route_short_name, ''), coalesce(a.agency_name, ''), r.route_type, {original}, {mode_sql(country)}
            FROM service_day_trips n JOIN trips t USING(trip_id) JOIN routes r USING(route_id) LEFT JOIN agency a ON a.agency_id = r.agency_id
            WHERE n.kind = ? AND t.route_id = ? ORDER BY n.trip_id""", [kind, route]).fetchall()
        every = {row[0] for row in connection.execute("SELECT trip_id FROM trips WHERE route_id = ?", [route]).fetchall()}
        gone = sorted(here[trip] for trip in every & here.keys() - {row[0] for row in wanted})
        added = [row for row in wanted if row[0] not in here]
        assert len(gone) <= len(added), f"{route}: more trips replaced than added"
        for trip, line, operator, basic, basic_original, mode in added:
            assert operator not in ships, f"{line}: {operator} has a check-in, not done here"
            hops = connection.execute("SELECT departure_station_id, arrival_station_id, departure_seconds, arrival_seconds, flags FROM service_day_hops WHERE kind = ? AND trip_id = ? ORDER BY stop_sequence", [kind, trip]).fetchall()
            leaves, arrives = [hop[2] for hop in hops], [hop[3] for hop in hops]
            ride, dwell = [b - a for a, b in zip(leaves, arrives)], [0, *(b - a for a, b in zip(arrives, leaves[1:]))]
            assert hops and all(a[1] == b[0] for a, b in zip(hops, hops[1:])) and min(ride + dwell) >= 0 and max(ride + dwell) < 65535, f"{trip}: a gap or an impossible time"
            calls = [number[hops[0][0]], *(number[hop[1]] for hop in hops)]
            assert served[calls].all(), f"{trip}: a station without any trip before needs walks first"
            position = gone.pop(0) if gone else last
            last += position == last
            new[position] = {"trip_first_station": calls[:1], "trip_start_time": leaves[:1], "trip_hops": [len(hops)], "trip_mode": [mode], "trip_deutschlandticket": [0],
                             "hop_arrival_station": calls[1:], "hop_ride": ride, "hop_dwell": dwell, "hop_flags": [hop[4] for hop in hops], "hop_deutschlandticket": [0] * len(hops),
                             "facts": "\t".join(" ".join(str(value).split()) for value in (trip, line, "", operator, basic, basic_original))}
        print(f"{kind}: {route}: {len(added)} trips added, {len(wanted)} in all")
    taken = np.array([position for position in new if position < day_header["trip_count"]], dtype=np.int64)
    odd = np.unique(np.searchsorted(starts, np.r_[day["mismatch_hop"], day["long_ride_hop"], day["long_dwell_hop"]], side="right") - 1)
    assert not np.isin(taken, odd).any()
    grown = {}
    for name, values in day.items():
        if name.startswith("trip_"):
            grown[name] = np.r_[values, np.zeros(last - len(values), dtype=values.dtype)]
            for position, trip in new.items():
                grown[name][position] = trip[name][0]
        elif name in ("hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags", "hop_deutschlandticket"):
            pieces, before = [], 0
            for position in sorted(taken):
                pieces += [values[before:starts[position]], new[position][name]]
                before = starts[position + 1]
            grown[name] = np.concatenate([*pieces, values[before:], *(new[position][name] for position in sorted(new) if position >= day_header["trip_count"])]).astype(values.dtype)
        else:
            grown[name] = values.copy()
    for name in ("mismatch_hop", "long_ride_hop", "long_dwell_hop"):        # their hops move with the trips replaced before them
        for position in taken:
            grown[name][day[name] >= starts[position + 1]] += new[position]["trip_hops"][0] - hops_of[position]
    hop_count = int(grown["trip_hops"].sum(dtype=np.int64))
    assert {len(values) for name, values in grown.items() if name.startswith("trip_")} == {last} and len(grown["hop_ride"]) == len(grown["hop_flags"]) == hop_count
    facts += [""] * (last - day_header["trip_count"])
    for position, trip in new.items():
        facts[position + 1] = trip["facts"]
    write_container(f"{output}/service-day-{kind}.bin", "service-day", grown, True, **{name: day_header[name] for name in ("service_date", "fill_date", "train_date", "station_count")}, trip_count=last, hop_count=hop_count)
    with open(f"{output}/trip-facts-{kind}.tsv.gz", "wb") as target, gzip.GzipFile(fileobj=target, mode="wb", mtime=0, filename="") as handle:
        handle.write(("\n".join(facts) + "\n").encode())
    bit = 1 << KINDS.index(kind)
    served = served & ~np.uint8(bit)
    served[np.r_[grown["trip_first_station"], grown["hop_arrival_station"]]] |= bit
    print(f"{kind}: {day_header['trip_count']:,} trips became {last:,}, {len(taken)} of them replaced; {day_header['hop_count']:,} hops became {hop_count:,}")
lost = np.flatnonzero((stations["served_days"] & ~served) > 0)
write_container(f"{output}/stations.bin", "stations", {**stations, "served_days": served}, True, station_count=header["station_count"])
print(f"stations served on a day they were not before: {(served & ~stations['served_days'] > 0).sum()}; no longer: {len(lost)}")
