# Long lists with an additional set (Paris and Lyon): why they take longer, and a trial

Measured on `docs/trial` of 527a2ae: the ready-made list of 49 places, the Berlin area in view, four views one after the other in one page (weekday, Saturday, weekday in the other direction, Friday), laptop size, Chromium, 4 cores, files on the same machine, region map without drawing, one run each.

| Seconds until the view is complete | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Without the set | 15 | 11 | 17 | 15 |
| With the set | 31 | 24 | 37 | 30 |
| With the set, in the run that also timed the steps | 36 | 29 | 50 | 42 |
| The same with `side-by-side.patch` | 32 | 22 | 37 | 28 |

The values in these four views are the same in every tile and hour, with and without the set. That holds for this area only; near France they must differ.

**Why:** with a set, the shared table and the two joined regions take turns, three rounds here for most places, because a way through Paris or Lyon could be better. The table's part, which is spread over all helpers without a set, is done by one helper alone: 2.5 to 5.6 s a round. A joined region also belongs to one helper: 1 to 6 s a round.

**The trial:** `side-by-side.patch` spreads the table's part over all helpers again: 1.3 to 2 s a round. Same values in the four views. The page's process took 1,992 instead of 1,675 MB at its highest, because every helper then holds the shared table at the same time.

Not tested: views near France, the other days and directions, phones, other browsers, the memory limit of a real device.
