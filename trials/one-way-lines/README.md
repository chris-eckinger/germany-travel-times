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

**Limits.** Only Germany was tried. A line that lost some but not all trips back is not found. Some lines really run one way (school buses, extra trips in the rush hour). None of the lines above was compared with the operator's page.
