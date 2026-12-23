"""Lets single lines run on our four days although the timetable file does not have them there. Run after prepare_country.py, before select_service_days.py.

Usage: python3 -I countries/sweden/carry_lines_on.py <country> <database_file> <list.json>

The list (countries/sweden-carried-on.json) names operator, lines and, per kind of day, the date whose trips count. The kinds' own dates come from
countries.json. A line is left alone when the file has it by itself: on the kind's date, or anywhere from "only_if_gone_from" on. So an entry does
no harm once a newer file holds the line again. The trips get a calendar of their own, because lines of other operators share the file's.
"""
import json
import sys

import duckdb

country, database_file, list_file = sys.argv[1:4]
days = json.load(open("countries.json", encoding="utf-8"))["neighbours"][country]["days"]
connection = duckdb.connect(database_file)
runs = "trips t JOIN routes r USING(route_id) JOIN agency g USING(agency_id) JOIN active a USING(service_id) WHERE g.agency_name = ? AND r.route_short_name = ?"
for entry in json.load(open(list_file, encoding="utf-8")):
    for line in entry["lines"]:
        who = [entry["operator"], line]
        count = lambda condition, *more: connection.execute(f"SELECT count(DISTINCT t.trip_id) FROM {runs} AND {condition}", [*who, *more]).fetchone()[0]
        if "only_if_gone_from" in entry and (there := count("a.date >= ?", entry["only_if_gone_from"])):
            print(f"  {entry['operator']} {line}: the file has it again ({there} trips from {entry['only_if_gone_from']} on), nothing carried on")
            continue
        added = {}
        for kind, source in entry["days"].items():
            target = days[kind].partition("/")[0].partition("+")[0]
            if count("a.date = ?", target):
                print(f"  {entry['operator']} {line}, {kind}: the file has trips on {target}, nothing carried on")
                continue
            chosen = connection.execute(f"SELECT DISTINCT t.trip_id, t.service_id FROM {runs} AND a.date = ?", [*who, source]).fetchall()
            added[kind] = len(chosen)
            if not chosen:
                continue
            connection.execute("CREATE OR REPLACE TEMP TABLE chosen AS SELECT unnest(?) AS trip_id, unnest(?) AS service_id", [[row[0] for row in chosen], [row[1] for row in chosen]])
            own = f"|{line}|{target}"          # one calendar per line: the days of the old one and the new day
            connection.execute("INSERT INTO active SELECT DISTINCT date, service_id || ? FROM active JOIN (SELECT DISTINCT service_id FROM chosen) USING(service_id)", [own])
            connection.execute("INSERT INTO active SELECT ?, service_id || ? FROM (SELECT DISTINCT service_id FROM chosen)", [target, own])
            connection.execute("UPDATE trips SET service_id = service_id || ? WHERE trip_id IN (SELECT trip_id FROM chosen)", [own])
        if added:
            print(f"  {entry['operator']} {line}: " + ", ".join(f"{kind} {number} trips of {entry['days'][kind]}" for kind, number in added.items()))
doubled = connection.execute("SELECT count(*) - count(DISTINCT (date, service_id)) FROM active").fetchone()[0]
assert doubled == 0, f"{doubled} calendar days twice"
