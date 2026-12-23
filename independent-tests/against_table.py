"""Looks up connections printed by connections.mjs in the text of an official line timetable (pdftotext -layout).

    python3 -I independent-tests/against_table.py <timetable.txt> "<station row, departures>" "<station row, arrivals>" < output of connections.mjs

Only connections without a change count. "Same column" means that both times stand one above the other on one page, so
they belong to the same train; "in the rows" only that both times stand somewhere in the two rows. With --other as the
fourth argument the trains of the table that our output lacks are listed too (they may run on other days).
"""
import re, sys
first, second = sys.argv[2], sys.argv[3]
pages, current = [], []
for line in open(sys.argv[1], encoding="utf-8").read().replace("\f", "\n\f").split("\n"):
    if line.startswith("\f"): pages.append(current); current = []
    current.append(line.lstrip("\f"))
pages.append(current)
def rows(page, station):
    for number, line in enumerate(page):
        if re.match(r"[\s\d.,kmx]*(?:fr |t )?\s*" + re.escape(station) + r"(?![\w])", line):
            start = line.index(station) + len(station)
            yield number, [("%02d:%s" % (int(m[1]) % 24, m[2]), start + m.start()) for m in re.finditer(r"(?<![\d:.])(\d{1,2})[:. ](\d{2})(?![\d:.])", line[start:])]
departures, arrivals, pairs = set(), set(), set()
for page in pages:
    leaving, coming = list(rows(page, first)), list(rows(page, second))
    departures |= {time for _, row in leaving for time, _ in row}; arrivals |= {time for _, row in coming for time, _ in row}
    for number, row in leaving:
        below = [r for r in coming if r[0] > number]
        for time, place in row:
            for _, other in below[:2]:
                for end, column in other:
                    if abs(column - place) <= 3: pairs.add((time, end))
good, rowsonly, bad, ours = 0, 0, [], set()
for line in sys.stdin:
    match = re.match(r"\s+(\d\d):(\d\d)\S*-(\d\d):(\d\d)\S* \(.*?\): (.*)", line)
    if not match or ";" in match[5]: continue
    leaves, arrives = "%s:%s" % match.group(1, 2), "%02d:%s" % (int(match[3]) % 24, match[4]); ours.add((leaves, arrives))
    if (leaves, arrives) in pairs: good += 1
    elif leaves in departures and arrives in arrivals: rowsonly += 1
    else: bad.append(leaves + "-" + arrives + (" (departure missing)" if leaves not in departures else " (arrival missing)"))
print("%s -> %s: same column %d, only in the rows %d, not in the table: %s" % (first, second, good, rowsonly, ", ".join(bad) or "none"))
if "--other" in sys.argv: print("   only in the table: " + ", ".join(a + "-" + b for a, b in sorted(pairs - ours)))
