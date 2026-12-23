# Lines without a way back

A check of the source timetables, taken from genetics ("strand bias": what shows up in only one reading direction is usually an artefact). Program: `one_way.py`, needs the database written by the import in `prep/`. Under two minutes per kind of day, only reads.

It lists lines with five or more trips on the chosen day that all go the same way. Round trips and lines under 3 km are left out.

Germany, tables of 23 December 2026:

| | Mon-Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Lines looked at | 16,947 | 16,980 | 10,133 | 8,413 |
| Way back is in the source, but not on this day | 8 | 7 | 22 | 32 |
| No way back at all, and no other line does it | 6 | 6 | 14 | 13 |

So the list is short enough to read by hand.

**A certain fault in the source: district of Landsberg (Lech), lines 8120, 8140 and 8170.** Trips there are marked valid from 19 December to 18 January, all 47 trips of one calendar back only from 25 December to 8 January. Our days are 13, 15, 16 and 17 January, so on 8120 (Landsberg-Apfeldorfhausen) and 8170 (Landsberg-Heinrichshofen) nobody gets back by that line. The program names 8120 and 8170; 8140 still has a few trips back.

**Worth a look on the operator's page:** 125X Karlsruhe-Waghäusel (14 there, none back), 682 near Heilbronn (16), 965 Bad Grönenbach-Memmingen (9), 163 Kempten-Wertach, 5510 Bad Bevensen-Wriedel, 5516 Suhlendorf-Bienenbüttel, 449 Kalchsreuth-Neukirchen, 1 Salzwedel-Hoyersburg on Saturdays (48).

**Harmless ones** are easy to see from the last number, trips of any line the other way: Strasbourg-Offenburg RS4 is entered under the French railway one way and under the German operator the other way; 409 and 419 between Überherrn and Saarlouis are one line with two numbers.

## All countries, on the finished files

`one_way_built.py` reads the finished files of every country, all four kinds of day, about a minute for all 21. Finished files have no line names, so it looks at connections (first to last stop of a trip): five or more trips there, none back on this kind of day, but five or more back on another. Then it follows the trip and measures on how many kilometres nothing at all runs back. That removes trips that are only cut in two. State of 23 December 2026 (`common-rebuild`):

| Country | Connections | Way back only on another kind of day | of these nothing back on half the way or more |
|---|---|---|---|
| Germany | 27,386 | 62 | 11 |
| Great Britain | 10,751 | 12 | 1 |
| France | 7,467 | 4 | 3 (one town) |
| Czechia | 5,703 | 2 | 0 |
| Sweden | 3,418 | 4 | 1 |
| Netherlands | 3,148 | 6 | 0 |
| Belgium | 2,046 | 1 | 0 |
| Spain | 1,922 | 2 | 0 |
| Norway | 1,696 | 1 | 0 |
| Slovenia | 576 | 1 | 1 |
| Ireland | 1,074 | 1 | 0 |
| Latvia | 396 | 1 | 0 |
| Cyprus | 211 | 5 | 0 |
| Luxembourg, Denmark, Slovakia, Finland, Estonia, Lithuania, Iceland, South Tyrol-Trentino | 5,220 | 0 | 0 |

There/back by kind of day (Mon-Thu, Fri, Sat, Sun):

- **Great Britain, X7 Market Harborough-Northampton: 1/17, 1/17, 15/15, 10/0.** The clearest fault. The source has trips south on Saturdays and Sundays only, and none north on Sundays. The line is registered as running in both directions all week.
- **France, République-Trangé and two more ends: 0/7, 12/7, 12/2, 8/0.** From Monday to Thursday nothing goes out there, on Friday twelve trips do.
- **Slovenia, Novo mesto-Kočevje:** Saturday 7/0, nothing back on 23 of 39 km. **Sweden, Vikingstad-Malmslätt:** Saturday 5/0.
- **Germany:** Herbern-Ottmarsbocholt Sat 8/0; Dinkelsbühl-Ellwangen Sun 7/0; Gedern-Glauburg-Stockheim Sat 8/0, Sun 6/0; Bad Grönenbach-Memmingen Mon-Thu 9/0; St. Peter-Ording Böhler Straße-Brösum Mon-Thu and Fri 8/0; Kemnath-Albenreuth Sat, Sun 10/0; Neckarwestheim-Heilbronn Sun 14/0; Kempten-Schrattenbach Sun 5/0; Wrestedt-Lüder Sun 11/0; Holzgerlingen-Herrenberg Sun 6/0; Grevesmühlen-Wilkenhagen Sun 6/0.

Only the X7 was compared with anything outside the data (its registration, by a search result). The others are questions, not faults: some lines run in a ring at weekends.

**The same check on the source files** (`one_way_gtfs.py`, reads GTFS files directly and names the lines) gave false alarms where a last stop moved in the new timetable, for example three lines in Cyprus. The check on the finished files is the better one. The Landsberg lines are found by the source check only, because their way back is missing on all our kinds of day.

## Limits

A line that lost some but not all trips back is not found. Some lines really run one way (school buses, extra trips in the rush hour). None of the lines above was compared with the operator's page.
