"""Puts newer or officially obtained timetable files in the place of the ones a country is built from, after checking them.

  python3 -I prep/replace_sources.py <country> <folder with the new zip files> [--licence <text> --licence-url <address> --cleared]
                                     [--from <address>] [--as <file name>=<source name>]... [--write]

Without --write it only reports. For each new file:
  - which source of countries/<country>-sources.json it is: the one with which it shares most stops (same place within about 100 m), or the one
    named with --as. A file that fits none, or two files that fit one source, stop the run. A file that holds several sources is said so;
  - whether it is a complete timetable, and how many trips it has on the four days beside the present file;
  - which dates to use: the country's own where the file has at least NORMAL of its usual trips for that kind of day on them, otherwise the
    nearest such date (school holidays are not known here: look at the dates it proposes).
With --write the present files move to data/<country>/raw/timetables-before-<date of today>/, the new ones take their place, and the source list gets the dates, the
licence if one is given, and "cleared" only with --cleared. Say --cleared only when a person has read that the licence allows publishing.
A source without a new file stays as it is and is listed at the end.
"""
import collections
import csv
import datetime
import io
import json
import os
import shutil
import statistics
import sys
import zipfile

SAME_FILE, PART_OF = 0.4, 0.6       # share of stops in common (of all / of the smaller one)
NORMAL = 0.95      # Prešov has 89 % of its trips on 8 January, a school holiday
KINDS = {"weekday": (0, 1, 2, 3), "friday": (4,), "saturday": (5,), "sunday": (6,)}
DAYS = "monday tuesday wednesday thursday friday saturday sunday".split()

arguments, options, named = sys.argv[1:], {}, {}
write, cleared = "--write" in arguments, "--cleared" in arguments
arguments = [word for word in arguments if word not in ("--write", "--cleared")]
while any(word.startswith("--") for word in arguments):
    place = next(number for number, word in enumerate(arguments) if word.startswith("--"))
    option, value = arguments[place], arguments[place + 1]
    del arguments[place:place + 2]
    if option == "--as":
        named.update([value.rsplit("=", 1)])
    elif option in ("--licence", "--licence-url", "--from"):
        options[option[2:]] = value
    else:
        sys.exit(f"unknown option {option}")
country, folder = arguments
if cleared and not options.get("licence"):
    sys.exit("--cleared needs --licence: say which licence or terms allow it")


def rows(archive, name):
    inside = next((entry for entry in archive.namelist() if entry.rsplit("/", 1)[-1] == name), None)
    if inside:
        with archive.open(inside) as handle:
            for row in csv.DictReader(io.TextIOWrapper(handle, "utf-8-sig")):
                yield {(key or "").strip(): (value or "").strip() if isinstance(value, str) else "" for key, value in row.items()}


def look(path, agencies=None):
    """Stops, operators and trips per date of a file; with agencies only the trips of these operators."""
    if not zipfile.is_zipfile(path):
        return {"error": "not a zip file, or damaged"}
    with zipfile.ZipFile(path) as archive:
        present = {entry.rsplit("/", 1)[-1] for entry in archive.namelist()}
        missing = {"stops.txt", "routes.txt", "trips.txt", "stop_times.txt"} - present
        if missing or not present & {"calendar.txt", "calendar_dates.txt"}:
            return {"error": f"not a complete timetable, missing: {', '.join(sorted(missing)) or 'calendar'}"}
        stops = set()
        for row in rows(archive, "stops.txt"):
            try:
                stops.add((round(float(row["stop_lat"]) * 1000), round(float(row["stop_lon"]) * 1000)))
            except ValueError:
                pass
        operators = {row.get("agency_id", ""): row.get("agency_name", "") for row in rows(archive, "agency.txt")}
        if agencies and not set(agencies) <= set(operators):
            return {"error": f"the operators {agencies} (only_agencies) are not in it; it has {operators}"}
        routes = {row["route_id"] for row in rows(archive, "routes.txt") if not agencies or row.get("agency_id") in agencies}
        trips = collections.Counter(row["service_id"] for row in rows(archive, "trips.txt") if row["route_id"] in routes)
        per_date = collections.Counter()
        for row in rows(archive, "calendar.txt"):
            day, last = (datetime.datetime.strptime(row[name], "%Y%m%d").date() for name in ("start_date", "end_date"))
            last = min(last, day + datetime.timedelta(days=800))
            while day <= last:
                if row[DAYS[day.weekday()]] == "1":
                    per_date[day] += trips[row["service_id"]]
                day += datetime.timedelta(days=1)
        for row in rows(archive, "calendar_dates.txt"):
            per_date[datetime.datetime.strptime(row["date"], "%Y%m%d").date()] += trips[row["service_id"]] * (1 if row["exception_type"] == "1" else -1)
        return {"stops": stops, "operators": sorted(set(operators.values())), "per_date": {day: count for day, count in per_date.items() if count > 0}}


def near(stops):
    return {(north + a, east + b) for north, east in stops for a in (-1, 0, 1) for b in (-1, 0, 1)}


def choose(per_date, wanted):
    """The date of one kind of day to use, and the usual number of trips on such days."""
    wanted = datetime.datetime.strptime(wanted, "%Y%m%d").date()
    alike = {day: count for day, count in per_date.items() if day.weekday() in next(days for days in KINDS.values() if wanted.weekday() in days)}
    if not alike:
        return None, 0
    usual = statistics.median(alike.values())
    good = [day for day, count in alike.items() if count >= NORMAL * usual]
    return min(good, key=lambda day: (abs((day - wanted).days), day)), usual


def dates_of(source):
    """The four dates a source is read for. "<date>/<train date>": the second one for sources marked "trains"."""
    return {**{kind: day.split("/")[-1 if source.get("trains") else 0] for kind, day in listed["days"].items()}, **source.get("days", {})}


path = f"countries/{country}-sources.json"
listed = json.load(open(path, encoding="utf-8"))
sources = {source["name"]: source for source in listed["sources"]}
raw = f"data/{country}/raw/timetables"
old = {name: look(f"{raw}/{name}.zip", source.get("only_agencies")) for name, source in sources.items() if os.path.exists(f"{raw}/{name}.zip")}
problems, taken = [], {}
for file in sorted(name for name in os.listdir(folder) if name.lower().endswith(".zip")):
    new = look(f"{folder}/{file}")
    if "error" in new:
        problems.append(f"{file}: {new['error']}")
        continue
    around = near(new["stops"])
    shares = {}
    for name, present in old.items():
        if "error" not in present and present["stops"]:
            common = len(present["stops"] & around)
            shares[name] = (common / max(len(new["stops"]), len(present["stops"])), common / len(present["stops"]))
    print(f"\n{file}: {', '.join(new['operators'][:4])}{' and more' if len(new['operators']) > 4 else ''}; {len(new['stops']):,} stops")
    name = named.get(file)
    if name is None:
        name = max(shares, key=lambda entry: shares[entry][0], default=None)
        if name is None or shares[name][0] < SAME_FILE:
            problems.append(f"{file}: fits none of the sources (best: {name}, {shares[name][0]:.0%} of the stops)" if name else f"{file}: nothing to compare it with; name it with --as")
            continue
    elif name not in sources:
        problems.append(f"{file}: no source is called {name}")
        continue
    others = [other for other, (_, inside) in shares.items() if other != name and inside >= PART_OF]
    if others:
        print(f"  NOTE: it also has most stops of {', '.join(others)}. Trips held twice are left out by the build; if it replaces these files, take them out of the list.")
    if name in taken:
        problems.append(f"{file} and {taken[name]['file']} both fit {name}; choose with --as")
        continue
    source = sources[name]
    if source.get("only_agencies"):
        new = look(f"{folder}/{file}", source["only_agencies"])
        if "error" in new:
            problems.append(f"{file}: {new['error']}")
            continue
    share = f"{shares[name][0]:.0%} of the stops in common" if name in shares else "not compared"
    print(f"  is the source {name} ({share}); valid {min(new['per_date'])} to {max(new['per_date'])}")
    days = {}
    standard = dates_of({key: value for key, value in source.items() if key != "days"})
    for kind, wanted in standard.items():
        day, usual = choose(new["per_date"], wanted)
        if day is None:
            print(f"  {kind}: NO SERVICE of this kind in the file")
            days[kind] = wanted
            continue
        days[kind] = day.strftime("%Y%m%d")
        before = datetime.datetime.strptime(dates_of(source)[kind], "%Y%m%d").date()
        present = old.get(name, {}).get("per_date", {}).get(before, 0)
        print(f"  {kind}: {day}, {new['per_date'][day]:,} trips (usual {usual:,.0f}; present file on {before}: {present:,})" + ("" if days[kind] == wanted else "   <- NOT the country's date"))
        if present and new["per_date"][day] < 0.7 * present:
            print("     WARNING: far fewer trips than the present file")
    taken[name] = {"file": file, "days": days if days != standard else None}
print("\nsources without a new file:", ", ".join(name for name in sources if name not in taken) or "none")
if problems:
    sys.exit("STOPPED, nothing changed:\n  " + "\n  ".join(problems))
if not write:
    sys.exit(0)
today = datetime.date.today().isoformat()
aside = f"data/{country}/raw/timetables-before-{today}"
os.makedirs(aside, exist_ok=True)
os.makedirs(raw, exist_ok=True)
if not os.path.exists(f"{aside}/{country}-sources.json"):
    shutil.copyfile(path, f"{aside}/{country}-sources.json")
for name, found in taken.items():
    source = sources[name]
    if os.path.exists(f"{raw}/{name}.zip") and not os.path.exists(f"{aside}/{name}.zip"):
        os.rename(f"{raw}/{name}.zip", f"{aside}/{name}.zip")
    elif os.path.exists(f"{raw}/{name}.zip"):
        os.remove(f"{raw}/{name}.zip")
    shutil.copyfile(f"{folder}/{found['file']}", f"{raw}/{name}.zip")
    for gone in ("days", "why_days", "line_days"):
        source.pop(gone, None)
    if found["days"]:
        source["days"], source["why_days"] = found["days"], "The file has no normal service on the country's dates; the nearest normal days were taken."
    source["file_of"] = today
    if options.get("from"):
        source["read_from"] = options["from"]
    if options.get("licence"):
        source.update({"licence": options["licence"], "licence_url": options.get("licence-url"), "cleared": cleared})
        source.pop("note", None)
json.dump(listed, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"\nreplaced {len(taken)} files; the former ones and the former list are in {aside}")
