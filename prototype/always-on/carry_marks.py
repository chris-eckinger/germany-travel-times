"""Marks for "All connections" that were made before prep/ticket_abroad.py changed the site, moved to the new order of the rides.

Usage: python3 carry_marks.py <ticket-copies.json> <new countries.json> <folder with the old marks-<kind> files> <result folder> <kind> ...

The step only adds copies of rides at the end of each file, so a copy gets the mark of its original. The files follow each other as in
openJoinedTimetable (web/countries.js): Germany, the countries, the links, the groups.
"""
import json, os, sys
import numpy as np

copies, index, old, new = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4]
order = ["germany", *index["countries"], *("-".join(link["countries"]) for link in index["links"]), *("group " + "-".join(group["countries"]) for group in index["groups"])]
for kind in sys.argv[5:]:
    marks, parts, at = np.fromfile(f"{old}/marks-{kind}", "u1"), [], 0
    if set(order) != set(copies[kind]) or len(marks) != sum(one["sections"] for one in copies[kind].values()):
        sys.exit(f"{kind}: {len(marks)} marks do not belong to these timetables")
    for name in order:
        here = marks[at:at + copies[kind][name]["sections"]]
        at += len(here)
        parts += [here, here[np.array(copies[kind][name]["copied"], dtype=np.int64)]]
    result = np.concatenate(parts)
    result.tofile(f"{new}/marks-{kind}")
    print(f"{kind}: {len(marks):,} rides, now {len(result):,}")
