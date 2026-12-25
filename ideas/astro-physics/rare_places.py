"""Idea 69: reads the output of rare.py. On how many of the days Monday to Friday does anything leave within roughly 1 km? Areas of 500 m by 500 m, Germany and its edge."""
import json, sys, collections
cell = collections.defaultdict(int); names = collections.defaultdict(set); C = lambda a, o: (int(a / .0045), int(o / .007))
for n, a, o, m, lines in json.load(open(sys.argv[1]))["stops"]:
    if 47 < a < 55.1 and 5.8 < o < 15.1: cell[C(a, o)] |= m & 127; names[C(a, o)].add((n, "/".join(lines)))
count = collections.Counter(); few = []
for c in list(cell):
    v = 0
    for i in range(-2, 3):
        for j in range(-2, 3): v |= cell.get((c[0] + i, c[1] + j), 0)
    k = bin(v & 31).count("1"); count[k] += 1
    if 0 < k < 5: few.append((k, format(v, "07b")[::-1], sorted(names[c])[0], [round(c[0] * .0045, 2), round(c[1] * .007, 2)]))
print("areas with a stop, by days Monday to Friday with a departure within about 1 km:", sorted(count.items()), len(cell))
for f in sorted(few): print(*f) if f[0] < 3 else None
print("three or four days:", collections.Counter(f[1] for f in few if f[0] > 2).most_common(8))
