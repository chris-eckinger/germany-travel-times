# Lines on demand: times that can be driven, long lists split

`drivable_split.py` takes the place of `prep/drivable_lines.py`. Lists: the sure group of `ideas/astro-physics/drivable/` (24 December): impossible to drive, or on demand. The lines only
suspected stay as they are.

    python3 -I trials/drivable-lines/drivable_split.py <country> trials/drivable-lines/<country>-drivable.json country-data/<country>/built

After the cut trains, before the package. It writes the new names into the links and stops before writing if a link holds such a trip.

**New: a list of villages above 90 minutes is split** at the minutes of the timetable, by rule 4 of `prep/wrong_places.py`, already in use for new builds. The part before still drives to the first
stop of the next part. Later parts stand at the end of the day, so numbers in links stay valid.

| Trips on the four days | Changed | Of these split in two | Longest part, minutes |
|---|---|---|---|
| Germany | 11,608 | 3,287 | 111 (before: 164) |
| France | 124 | 0 | 99 |
| Norway 4, Finland 3, Great Britain 3 | 10 | 0 | 45 |

- **No stop loses a departure or an arrival.** Residents within 40 km of Schwerin, Parchim, Ludwigslust, Hagenow, Neunburg, Salzwedel and Korbach: nobody loses a connection to or from there, in no hour from 6 to 21,
  weekday and Saturday. The same for Hamburg and Berlin from the area around Parchim.
- Now 10 minutes or more slower, and rightly so, on a weekday, to and from: Hagenow 17 and 18 % of the residents, Parchim 15 and 16 %, Ludwigslust 15 and 13 %, Schwerin 6 and 7 %. The other three: about 1 %.
- A few connections get quicker, because a bus now leaves a village later than written.
- A part may take a little over 90 minutes, because it drives on to the first stop of the next.

**Ten new lines picked at random** (seed 24) and looked at: T12 Bentheim (middle trip 81 km/h in a straight line), 9839 Rhein-Neckar (80), 529.1 Franken (94), 494 RufBus Trier (66), 5505 Mecklenburg (75),
8139 AST Kiel, AST4 Ostwestfalen, AST Remscheid (some trips; on demand by name): rightly named. Marburg line 6 and Celle line 5 have no such trip on a weekday, so nothing changes there. No express or motorway bus among them.

Not tested: the page with these files.
