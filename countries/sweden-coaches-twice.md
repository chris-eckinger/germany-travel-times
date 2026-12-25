# Coaches between Germany and Sweden that stand in both files

Looked at on 24 December 2026, for the next data step. Nothing in the data was changed. All of them are FlixBus. Times past 24:00 are the next day.

**Result:** the "10 on a Saturday" in `norway.md` are no mistake in the timetables. The link keeps them on purpose, and both copies have the same times (up to 5 minutes apart). Next to them there are seven coaches at the weekend whose times really differ: each file is right, but for another date.

**The dates of the two files:**

| | Germany | Sweden, buses |
|---|---|---|
| Monday to Thursday | Wednesday 13 January | Thursday 14 January |
| Friday | 15 January | 15 January |
| Saturday, Sunday | 16 and 17 January | **2 and 3 January, still the Christmas timetable** |

The referee was FlixBus' own public timetable (`gtfs_generic_eu.zip`, state of 20 December 2026; its times are in UTC, so one hour is added). It was only read for comparison; nothing of it is in this repository.

## 1. Same coach, same times, kept twice on purpose

`prep/link_countries.py` (`bring_back`) opens the Swedish copy again when a ride would be lost otherwise. The usual reason: a stop is one place in one file and another in the other (Malmö's coach stop and Malmö C, 176 m apart; Copenhagen Airport, 474 m apart; Nykøbing Falster). A stop in Denmark counts as one at home.

| Day | Kept twice | Lines (each once in both directions, if not said otherwise) |
|---|---|---|
| Monday to Thursday | 5 | N613, N1376; 602 only one way |
| Friday | 14 | 173, N613, 602, 032, 1340, N1376, N132 |
| Saturday | 10 | N770, 602, 032, 1340, N1376 |
| Sunday | 10 | N770, 602, 032, 1340, N1376 |

Travel times stay right, because the second copy leaves and arrives like the first. Only something that counts departures would count these twice.

## 2. Same coach, other times: Saturday and Sunday

Trip numbers are those of Saturday, in the state 7d1b544a (Germany) and 084d3815 (Sweden). Sunday has the same seven.

| Coach | Germany's file, right on 16 January | Sweden's file, right on 2 January |
|---|---|---|
| 173 Hannover – Göteborg | 410175: 7:40 to 20:35, by Flensburg and Kolding | 3: 7:40 to 20:50, by Lübeck and Rødby |
| 173 Göteborg – Hannover | 522438: 8:55 to 22:10, by Kolding and Flensburg | 21109: 8:50 to 21:45, by Rødby and Lübeck |
| N132 Prague – Oslo | 379789: 7:00 to 29:10 | 8982: 7:00 to 30:05, two stops more |
| N132 from Oslo | 522436: 21:20 to 42:45, to Prague | 29329: 23:00 to 40:30, only to Berlin |
| N32 (032) from Arlanda | 522972: 11:15 to 35:55, to Prague | 60217: 11:45 to 31:05, only to Berlin |
| N613 Hamburg – Oslo | 440736: 18:00 to 32:50 | 4: 18:00 to 32:55 |
| N613 Oslo – Hamburg | 522437: 22:50 to 37:15 | 29333: 21:40 to 36:05 |

So the map offers two coaches on such a Saturday where only one runs, and both can be used. For N613 the links with Norway already close some of the copies.

**On an ordinary January weekend Germany's file is the right one.** The 173 of 8:50 runs for the last time on 3 January, the one of 8:55 from 4 January.

## 3. Coaches that do not run on the file's date

- **N770 Paris – Malmö and back:** last on 3 January from Paris and on 4 January from Malmö. Germany's file has it on Friday (54, 856349), Saturday (56, 522433) and Sunday (54, 381941), Sweden's on Saturday and Sunday.
- **173 Göteborg 8:50, Friday, Sweden's file (37835):** last on 3 January. The right one of 8:55 (37823) is there too.
- **Monday to Thursday, Germany's file:** seven coaches do not run on Wednesday 13 January, but on other days of the week: 1340 Warsaw – Helsingborg and back (847886, 847001), 1340 Lund – Warsaw (847004), 032 Malmö – Berlin (847002), 173 Göteborg – Hannover (847007), N132 Oslo – Prague (847006), N32 Arlanda – Prague (847923).

## What to do in the next data step

1. **Sweden's weekend buses from 16 and 17 January** instead of 2 and 3 January. That settles all of part 2 and N770 in Sweden's file. To be checked before: whether Sweden's source is complete on these days, and that no other line is lost.
2. Leave out N770 in Germany's file and 173 at 8:50 in Sweden's Friday.
3. Decide on the seven of Monday to Thursday: they run on some weekdays, but not on this one.
4. Part 1 can stay. Whoever wants it gone has to make the stops one place or teach `bring_back` that a stop close by is enough.

Each step changes a country's days, so all links of that country have to be made again.

## Not checked

- How much any of this changes on the map: no travel time was calculated.
- Other operators than FlixBus, and Flix coaches between other pairs of countries. Germany's file has more of them that reach Copenhagen or the Baltic states; they were not held against the operator's timetable.
- N73 Zagreb – Lund stands only in Sweden's file: from Zagreb last on 2 January, back only on 2 and 3 January.
