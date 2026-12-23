"""Chooses the trips whose December times are shown in January, because the file ends their calendar at New Year and has nothing after it.

  python3 -I countries/finland-baltics/year_end.py <country> <output of calendar_end.py>

Takes the trips calendar_end.py calls missing and decides by year_end.json. Writes year_end/<country>.tsv, one line per trip:
its id, the kinds of day to show it on (Monday to Thursday 1, Friday 2, Saturday 4, Sunday 8, added up) and what it is, for people.
Where an entry gives the operator's departures for January, exactly those are taken: per kind of day the December trip from the
same place at the same time, or at most five minutes away.
"""
import collections
import csv
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
KINDS = {"weekday": 1, "friday": 2, "saturday": 4, "sunday": 8}
country, listed = sys.argv[1:3]
entries = json.load(open(f"{HERE}/year_end.json", encoding="utf-8"))[country]
rows = list(csv.DictReader(open(listed, encoding="utf-8"), delimiter="\t"))
minutes = lambda text: int(text[:2]) * 60 + int(text[3:])
taken, about, count = collections.Counter(), {}, collections.Counter()


def take(row, kind):
    assert not taken[row["trip_id"]] & KINDS[kind]
    taken[row["trip_id"]] += KINDS[kind]
    about[row["trip_id"]] = row
    count[row["operator"], kind] += 1


for row in rows:
    line = f"{row['line']} {row['name']}"
    entry = next((entry for entry in entries if row["operator"].startswith(entry["operator"]) and re.search(entry.get("line", ""), line)), None)
    if entry is None:
        assert row["verdict"] != "missing", f"no entry of year_end.json fits {row['operator']}, {line}"
        continue
    # a trip that runs every day is also taken on the kind of day of which only a holiday was in the file
    daily = row["verdict"] == "holidays" and any(other["trip_id"] == row["trip_id"] and other["verdict"] == "missing" for other in rows)
    if entry["carry_on"] and "departures" not in entry and (row["verdict"] == "missing" or daily or entry.get("holidays_too")):
        take(row, row["kind"])
for entry in entries:
    for kind, places in entry.get("departures", {}).items():
        for place, times in places.items():
            for time in times.split():
                there = [row for row in rows if row["operator"].startswith(entry["operator"]) and row["from"].startswith(place) and abs(minutes(row["leaves"]) - minutes(time)) <= 5
                         and not taken[row["trip_id"]] & KINDS[kind]]
                assert there, f"no trip from {place} at {time}"
                take(min(there, key=lambda row: (abs(minutes(row["leaves"]) - minutes(time)), row["kind"] != kind, row["trip_id"])), kind)
os.makedirs(f"{HERE}/year_end", exist_ok=True)
with open(f"{HERE}/year_end/{country}.tsv", "w", encoding="utf-8", newline="") as handle:
    writer = csv.writer(handle, delimiter="\t", lineterminator="\n")
    writer.writerow(["source", "trip_id", "kinds", "operator", "line", "leaves", "from", "to", "last_day"])
    for trip, row in sorted(about.items(), key=lambda item: (item[1]["source"], item[1]["operator"], item[1]["line"], item[1]["leaves"], item[0])):
        writer.writerow([row["source"], trip, taken[trip], row["operator"], row["line"] or row["name"], row["leaves"], row["from"], row["to"], row["last_day"]])
print(f"{country}: {len(taken):,} trips carried on,", ", ".join(f"{kind} {sum(bool(mask & bit) for mask in taken.values()):,}" for kind, bit in KINDS.items()))
for operator in sorted({operator for operator, _ in count}):
    print("  ", operator, {kind: count[operator, kind] for kind in KINDS if count[operator, kind]})
