"""Train numbers as a witness for the joining of countries, which does not use them: were two different trains taken for one, or one train left twice?

  python3 -I checks/countries_numbers.py [<kind of day> ...] [--data <folder>]      (from the repository folder; reads country-data/, or a folder of that form)

For every link with train numbers in both files (not Germany's, which has none):
  merged     pairs of trains taken for one: how many carry the same number, how many another. Another number is no fault where trains are renumbered in a
             regular way (the next number for the other direction at the border, other digits in front, the coupled half + 100); all others are listed.
  left twice trains of the same number that share two places at nearly the same time (1.5 km, 45 minutes: a check-in may stand in one file only)
             and are both still there, with the largest difference. Read every line.
Exit code 1 if anything is listed.
"""
import collections
import glob
import gzip
import json
import math
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "prep"))
import numpy as np

from container import read_container

KINDS, RAIL, METRES, SECONDS = ["weekday", "friday", "saturday", "sunday"], "2", 1500, 2700
arguments, data = sys.argv[1:], "country-data"
if "--data" in arguments:
    place = arguments.index("--data")
    data = arguments[place + 1]
    del arguments[place:place + 2]
clock = lambda seconds: f"{seconds // 3600}:{seconds % 3600 // 60:02d}"


class Day:
    """One country's trains with a number."""

    def __init__(self, country, kind):
        built = f"{data}/{country}/built"
        packed = lambda name: next(path for path in (f"{built}/{name}.bin", f"{built}/{name}.raw.bin") if os.path.exists(path))
        _, stations = read_container(packed("stations"))
        text, offsets = stations["names_utf8"].tobytes(), stations["name_offsets"].tolist()
        self.name = lambda station: text[offsets[station]:offsets[station + 1]].decode()
        self.latitude, self.longitude = stations["latitude_e7"] / 1e7, stations["longitude_e7"] / 1e7
        _, self.day = read_container(packed(f"service-day-{kind}"))
        self.starts = np.r_[0, np.cumsum(self.day["trip_hops"].astype(np.int64))]
        self.ride, self.dwell = self.day["hop_ride"].astype(np.int64), self.day["hop_dwell"].astype(np.int64)
        self.ride[self.day["long_ride_hop"]], self.dwell[self.day["long_dwell_hop"]] = self.day["long_ride_seconds"], self.day["long_dwell_seconds"]
        self.numbers = {}
        with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as lines:
            next(lines)
            for trip, line in enumerate(lines):
                _, name, number, _, route_type, _ = line.rstrip("\n").split("\t")
                found = re.findall(r"\d{3,6}", number) or re.findall(r"\d{3,6}", name)
                if route_type == RAIL and found:
                    self.numbers[trip] = int(found[-1])

    def stops(self, trip):
        """(station, departure; at the last one the arrival)"""
        moment, station, result = int(self.day["trip_start_time"][trip]), int(self.day["trip_first_station"][trip]), []
        for hop in range(self.starts[trip], self.starts[trip + 1]):
            moment += int(self.dwell[hop])
            result.append((station, moment))
            moment, station = moment + int(self.ride[hop]), int(self.day["hop_arrival_station"][hop])
        return result + [(station, moment)]

    def text(self, trip):
        stops = self.stops(trip)
        return f"{self.numbers[trip]} {self.name(stops[0][0])} {clock(stops[0][1])} > {self.name(stops[-1][0])} {clock(stops[-1][1])}"


def renumbered(one, other):
    low, high = sorted((one, other))
    return high - low in (1, 100) or high % 100 == low % 100


def shared(a, b, one, other):
    """How many places both trains share at nearly the same time, and the largest difference."""
    differences, there = [], b.stops(other)
    for station, moment in a.stops(one):
        near = [abs(moment - then) for place, then in there if abs(moment - then) <= SECONDS and math.hypot(
            (a.latitude[station] - b.latitude[place]) * 111195, (a.longitude[station] - b.longitude[place]) * 111195 * math.cos(math.radians(a.latitude[station]))) <= METRES]
        differences += [min(near)] if near else []
    return len(differences), max(differences, default=0)


listed = 0
for kind in arguments or KINDS:
    known, total = {}, collections.Counter()
    for path in sorted(glob.glob(f"{data}/*/link-*/link-relations-{kind}.json")):
        second, first = path.split("/")[-3], path.split("/")[-2][len("link-"):]
        if first == "germany":
            continue
        for country in (first, second):
            if country not in known:
                known[country] = Day(country, kind)
        a, b = known[first], known[second]
        relations = json.load(open(path))["relations"]
        _, link = read_container(f"{os.path.dirname(path)}/link-{kind}.bin")
        gone = set(link["replaced_first"].tolist()), set(link["replaced_second"].tolist())
        related = {(one, other) for one, other, _ in relations}
        for one, other in sorted(related):
            if one in a.numbers and other in b.numbers:
                same = a.numbers[one] == b.numbers[other]
                total["merged, same number" if same else "merged, renumbered" if renumbered(a.numbers[one], b.numbers[other]) else "merged, OTHER NUMBER"] += 1
                if not same and not renumbered(a.numbers[one], b.numbers[other]):
                    print(f"  {kind}, merged with another number, {len(next(pairs for x, y, pairs in relations if (x, y) == (one, other)))} common stops: {a.text(one)} | {b.text(other)}")
        by_number = collections.defaultdict(list)
        for one, number in a.numbers.items():
            if one not in gone[0]:
                by_number[number].append(one)
        for other, number in b.numbers.items():
            for one in by_number.get(number, ()) if other not in gone[1] else ():
                if (one, other) in related:
                    continue
                count, most = shared(a, b, one, other)
                if count >= 2:
                    total["LEFT TWICE"] += 1
                    print(f"  {kind}, {first} and {second}, left twice, {count} common stops, up to {most // 60} min apart: {a.text(one)} | {b.text(other)}")
    print(f"{kind}: " + ", ".join(f"{count} {what}" for what, count in sorted(total.items())))
    listed += total["LEFT TWICE"] + total["merged, OTHER NUMBER"]
sys.exit(bool(listed))
