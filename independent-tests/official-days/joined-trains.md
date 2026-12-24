# Joined trains against official timetables (version e9584d04, 24 December 2026)

Question: does one really stay seated? Before = e13d9c45. Lists made with `joined.py`, times are those of our file; all are weekday trains.

| # | Train | Joined at | Official source | One train? |
|---|---|---|---|---|
| 1 | Stade 6:16 - Hamburg Elbgaustraße 7:39 | Neugraben 6:50/6:52 | hvv S5 | yes, one column |
| 2 | Elbgaustraße 5:03 - Stade 6:25 | Neugraben 5:50/5:52 | hvv S5 | yes, one column |
| 3 | Zwickau 4:04 - Halle-Trotha 6:11 | Gößnitz 4:36/4:39 | Länderbahn, works notice Werdau | yes, 32850/37552 |
| 4 | Halle-Trotha 4:47 - Zwickau 6:59 | Gößnitz 6:18/6:20 | the same | yes |
| 5 | Zwickau 9:03 - Halle-Trotha 11:11 | Gößnitz 9:34/9:38 | the same | yes |
| 6 | Zwickau Zentrum 0:28 - Reichenbach 0:54 | Zwickau Hbf 0:36/0:37 | Länderbahn RB2 | yes, one column |
| 7 | Zwickau Zentrum 10:29 - Plauen 11:24 | Zwickau Hbf 10:36/10:37 | the same | yes |
| 8 | München Flughafen 9:16 - Nürnberg 11:47 | Regensburg 10:41/10:45 | DB page on airport trains: RE22 Nürnberg - airport every two hours | line yes, no 2027 timetable read |
| 9 | Menzingen 4:36 - Bruchsal Stegwiesen 5:00 | Ubstadt Ort 4:56/4:57 | none for 2027 found | open |
| 10 | Aarhus 6:04 - Struer 8:18 | Herning 7:26/7:27 | DSB table 71 | yes, no "s" |
| 11 | Aarhus 9:01 - Struer 11:18 | Herning 10:19/10:27 | the same | yes, no "s" |
| 12 | Struer 10:33 - Aarhus 12:56 | Herning 11:25/11:35 | the same | yes, no "s" |
| 13 | Esbjerg 7:26 - Nørre Nebel 8:45 | Varde 7:51/7:55 | DSB table 84 | yes, no "s" |
| 14 | Nørre Nebel 6:26 - Esbjerg 7:54 | Varde 7:24/7:34 | the same | yes, no "s" |
| 15 | České Velenice 6:14 - Dívčice 7:43 | České Budějovice 7:03/7:17 | line table 199 | yes, 2146/8056 |
| 16 | Strakonice 8:06 - Borovany 9:29 | České Budějovice 9:07/9:10 | line tables 190, 199 | yes, 8007/2149 or its neighbours |
| 17 | Tábor 5:08 - Lipno nad Vltavou 8:12 | České Budějovice 6:23/6:30 | line table 220 | yes, 8203/18800 |
| 18 | Jindřichův Hradec 17:45 - Horní Dvořiště 20:08 | České Budějovice 18:54/19:04 | the same | yes, 1739/3885 |
| 19 | Lienz 7:33 - Franzensfeste 10:10 | Innichen 8:44/8:50 | südtirolmobil table 400 | yes, one train number |
| 20 | Innsbruck 5:49 - Bozen 7:53 | Brenner 6:27/6:32 | südtirolmobil table 100 | one column 1827, but the table shows connections the same way: not proof |
| 21 | Sevilla 10:30 - Madrid 20:16 | Fuente del Arco 13:00/13:00 | none found | open; 0 minutes between, so no time can change |

- **Nothing wrong found.** 17 trains confirmed one by one, 1 only as a line, 3 without proof.
- Trains that need a change at Herning (47 minutes past the hour from Aarhus, 52 from Struer, marked "s") were not joined.
- České Budějovice, whole weekday: 23 joined trains, the line tables name a pair for each route in the same number.
- `hopdiff.py`: of all rides between two stops in Denmark, South Tyrol, Spain, Czechia and the joined German lines none is gone, new or shifted, on all four days.
- The weekday list of the lead for Spain has 5 trains, `joined.py` shows 3; the number of trips fell by 5 as well, so it is my tool that misses two.
