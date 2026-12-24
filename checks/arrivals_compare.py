"""Compares the answers of checks/arrivals_recount.c with what the page said (checks/site/arrivals_check.js ask=<file>). Usage: python3 -I checks/arrivals_compare.py <file> <answers>"""
import collections, json, sys
page = json.load(open(sys.argv[1] + ".page.json")); differ = collections.Counter(); trips = hours = trains = before = none = 0; worst = []
for line in open(sys.argv[2]):
    asked, rest = line.split(" : "); minutes, counts = rest.split(" | "); way, place, tile, walk, *which = asked.split(); own = page[f"{way} {place} {tile}"]["hours"]; trips += 1
    for hour, minute in zip(map(int, which), map(int, minutes.split())):
        hours += 1; none += minute >= 1440; gap = own[hour] - minute; differ[gap] += 1
        if gap: worst.append((abs(gap), way, place, tile, hour, own[hour], minute))
    found, over = map(int, counts.split()); trains += found; before += over
print(f"{trips} trips, {hours} hourly values, {trains} journeys counted, {before} of them begun the day before, {none} hours without a connection"); print("page minus recount, in minutes:", dict(sorted(differ.items())))
for one in sorted(worst, reverse=True)[:25]: print(*one)
print("PASSED" if not worst else "FAILED")
