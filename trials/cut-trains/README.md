# Trains that the timetable cuts in two (22 countries, one rule)

Some timetables list one train as two trips: Hamburg's S5 from Stade "ends" at Neugraben and "starts" there two minutes later. The map then asks for a change, and where the
wait is shorter than the time a change needs, it even misses the train. `join_trains.py` makes such halves one trip again.

It works on the finished files of the countries, so no timetable has to be fetched or built again. It also renumbers the trips in the links between countries.

    python3 -I trials/cut-trains/join_trains.py country-data <output folder>       (about 2 minutes, one processor)

It needs `prep/built_trips.py` of the branch `claude/common-rebuild`; elsewhere set `PREP=<that branch's prep folder>`.

Put the output over `country-data`, run `prep/drivable_lines.py germany` and `checks/links_fit.py`, then package. Place in a full build: after the links, before the cut into regions.

## The rule, the same for every country

Same company, same station, 0 to 15 minutes between, the second half does not go back, and one of:

1. **Same train number in both halves.** Denmark's operator confirms it: in its timetables for Varde and Herning exactly the trains whose halves share a number run through,
   the others are marked as a change. Great Britain is left out, its numbers repeat during the day.
2. **An official source names the train.** Germany: six lines at five stations (`one-train.json`, wait up to 5 minutes). Czechia: the printed timetable lists every through train by number
   with its days (`czechia-one-train.txt`, made by `czech_list.py`).

Fitting times alone are never enough. At Utrecht, Winschoten, Tønder and Berlin-Mahlsdorf they fit perfectly, and the operators tell passengers to change.

## Joined

| Country | Weekday | Friday | Saturday | Sunday | Where |
|---|---|---|---|---|---|
| Germany | 256 | 257 | 138 | 136 | Hamburg S5 at Neugraben (176 on a weekday), S5 at Gößnitz, RB2 at Zwickau, S31 and S32 at Ubstadt, RE22 at Regensburg |
| Czechia | 45 | 50 | 26 | 28 | S1 and S3 at České Budějovice, single trains elsewhere |
| Denmark | 47 | 47 | 16 | 14 | Varde, Herning |
| South Tyrol and Trentino | 24 | 24 | 24 | 24 | San Candido / Innichen, Brenner |
| Spain | 5 | 5 | 4 | 6 | Fuente del Arco, Valladolid, Baides |
| The other 17 | 0 | 0 | 0 | 0 | nothing confirmed |

In Czechia 11, 12, 16 and 16 more pairs are confirmed but left as they are, because a link to a neighbour country already holds one half (Kraslice, Veselí nad Moravou, Mladá Boleslav, ...).
Joining those means making that link again.

**The Gößnitz entry ends probably on 14 March 2027.** Look through `one-train.json` and the Czech list with every new timetable.

## Left apart on purpose

`one-train.json`, "refused", names them with the source. The larger ones: S79 at Utrecht (18 on a weekday, about 70 on a weekend day), RE6 at Winschoten (14), Tønder (8), Skjern (14),
S5 at Berlin-Mahlsdorf (20), S5X at Gößnitz (2), S6 at Frýdlant nad Ostravicí (16). For Skjern, Venlo and the many single cases the reason is only that nothing confirms them.

## Checks

- Every ride of before is there with the same stations, times and permissions, on all four days. No waiting time is negative. Every trip is used at most once at each end.
- All 83,830 entries of the links still name the same trip as before. `checks/links_fit.py`: passed.
- Exact search over the network of all 22 countries, before and after, 10 places to and from, every 90th inhabited square, every hour, all four days: 175 million travel times, none longer.
  On a weekday, about 370 million more to and from 32 places: none longer.

## Effect on a weekday (mean over the hours 6 to 21, residents with at least 3 minutes less)

Counted inside each country: every square in Denmark and South Tyrol, every 3rd in Czechia, 5th in Spain, 12th in Germany.

| | To the city | From the city |
|---|---|---|
| Hamburg | 350,000 | 766,000 |
| Berlin | 161,000 | 722,000 |
| Munich | 182,000 | 258,000 |
| Cologne | 226,000 | 462,000 |
| Frankfurt | 314,000 | 488,000 |
| Stuttgart | 193,000 | 390,000 |
| Leipzig | 136,000 | 771,000 |
| Copenhagen | 20,000 | 19,000 |
| Aarhus | 17,000 | 14,000 |
| Esbjerg | 18,000 | 19,000 |
| Prague, Brno, České Budějovice | 0 | 0 |
| Ostrava, Olomouc | 0 | 600 |
| Bolzano, Trento, Madrid, Barcelona, Seville | 0 | 0 |

In Spain and South Tyrol no travel time changes at all: the wait was long enough for a change. Only the change itself goes.
Zwickau is a special case: southbound the halves of the S5 are 2 minutes apart, so everybody coming through Leipzig missed the second one. 64 million residents of Germany get there at least 3 minutes sooner.

## Examples to check by hand (minutes, weekday, leaving 6:00, 7:00, ...)

- Leipzig to Zwickau, S5: 140, 141, 140, 141 before; 137, 123, 137, 123 after. Mean 138 to 128. The other direction is unchanged (3 minutes between the halves).
- Hamburg to Buxtehude, S5: 65, 65, 65, 68 before; 61, 61, 61, 65 after. Buxtehude to Hamburg: mean 68 to 64.
- Coast near Nørre Nebel to Esbjerg, one train through Varde: 146, 153, 150, 172 before; 129, 115, 112, 134 after. Mean 172 to 133.
- Strakonice to Borovany through České Budějovice: 137, 154, 137, 157 before; 137, 138, 137, 138 after.

Not tested: the page with joined files, travel with the Deutschlandticket only, and the lines at Ubstadt and Regensburg one by one.

## Found by hand on 24 December: one number, several vehicles

A wait of 0 minutes between two halves with the same number occurs only in Spain, for ten different trains; all ten were looked up in Renfe's file (the check asked for was ten joined at random).
- **Four are one train:** 35402, 35408, 35807 and 35902 stand in the same file a second time from end to end, with the same times.
- **Six were not proven and are apart again:** 18030, 18032, 18033, 18035, 18036 and 18037 between Vilches, Linares-Baeza and Mengíbar. Between Almuradiel and Jaén one number stands there for several road vehicles at the same time.

Since then the rule asks more: where a number stands for other vehicles at the same time, one of them has to be this very train from end to end. Denmark and South Tyrol keep all their pairs. The counts further up for Spain are the new ones; the travel times were compared before (nothing in Spain changed in time).
